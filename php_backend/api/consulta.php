<?php
declare(strict_types=1);

$startedAt = hrtime(true);

require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/gemini.php';
require_once __DIR__ . '/../lib/respuesta.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonError(405, 'method_not_allowed', 'Solo se aceptan peticiones POST.');
}

requireAppToken();

$pdo = null;
try {
    $pdo = getDbConnection();
    enforceRateLimit($pdo);
} catch (Throwable $e) {
    error_log('[TuPuente DB/RateLimit] ' . $e->getMessage());
    jsonError(500, 'db_unavailable', 'No fue posible conectar con la base de datos en este momento.');
}

// Leer entrada (JSON o multipart/form-data)
$contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
$input = [];
if (str_contains($contentType, 'application/json')) {
    $rawBody = file_get_contents('php://input');
    $decoded = json_decode($rawBody ?: '', true);
    if (!is_array($decoded)) {
        jsonError(422, 'invalid_json', 'El cuerpo de la petición no es un JSON válido.');
    }
    $input = $decoded;
} else {
    $input = $_POST;
}

$pregunta = sanitizeText((string) ($input['pregunta'] ?? ''), 1000);
$tema = strtolower(trim((string) ($input['tema'] ?? 'general')));
$idioma = strtolower(trim((string) ($input['idioma'] ?? 'espanol')));

$temasValidos = ['identidad', 'inscripcion', 'becas', 'pagos', 'constancias', 'general'];
$idiomasValidos = ['espanol', 'maya', 'nahuatl', 'tseltal'];

if (!in_array($tema, $temasValidos, true)) {
    jsonError(422, 'invalid_tema', 'El tema indicado no es válido. Usa: identidad, inscripcion, becas, pagos, constancias o general.');
}

if (!in_array($idioma, $idiomasValidos, true)) {
    jsonError(422, 'invalid_idioma', 'El idioma indicado no es válido. Usa: espanol, maya, nahuatl o tseltal.');
}

// Validar imagen opcional (multipart $_FILES['imagen'] o JSON imagen_base64)
$maxBytes = defined('MAX_IMAGE_BYTES') ? (int) MAX_IMAGE_BYTES : 1572864;
$allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
$imageBase64 = null;
$imageMime = null;

if (!empty($_FILES['imagen']) && is_array($_FILES['imagen'])) {
    $fileErr = (int) ($_FILES['imagen']['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($fileErr !== UPLOAD_ERR_NO_FILE) {
        if ($fileErr === UPLOAD_ERR_INI_SIZE || $fileErr === UPLOAD_ERR_FORM_SIZE) {
            jsonError(422, 'image_too_large', 'La imagen supera el límite máximo permitido de 1.5 MB.');
        }
        if ($fileErr !== UPLOAD_ERR_OK) {
            jsonError(422, 'image_upload_error', 'No se pudo recibir la imagen enviada. Intenta tomarla o seleccionarla de nuevo.');
        }
        $tmpPath = (string) ($_FILES['imagen']['tmp_name'] ?? '');
        $fileSize = (int) ($_FILES['imagen']['size'] ?? 0);
        if ($fileSize <= 0 || $fileSize > $maxBytes) {
            jsonError(422, 'image_too_large', 'La imagen supera el límite máximo permitido de 1.5 MB.');
        }
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $detectedMime = (string) $finfo->file($tmpPath);
        if (!in_array($detectedMime, $allowedMimes, true)) {
            jsonError(422, 'invalid_image_type', 'Formato de imagen no permitido. Usa JPG, PNG o WebP.');
        }
        $bytes = file_get_contents($tmpPath);
        if ($bytes === false) {
            jsonError(422, 'image_read_error', 'No se pudo leer la imagen cargada.');
        }
        $imageBase64 = base64_encode($bytes);
        $imageMime = $detectedMime;
    }
} elseif (!empty($input['imagen_base64']) && is_string($input['imagen_base64'])) {
    $rawB64 = trim($input['imagen_base64']);
    if (preg_match('/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/', $rawB64, $matches)) {
        $rawB64 = $matches[2];
    }
    $decodedBytes = base64_decode($rawB64, true);
    if ($decodedBytes === false || $decodedBytes === '') {
        jsonError(422, 'invalid_image_base64', 'La imagen enviada en base64 no es válida.');
    }
    if (strlen($decodedBytes) > $maxBytes) {
        jsonError(422, 'image_too_large', 'La imagen supera el límite máximo permitido de 1.5 MB.');
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $detectedMime = (string) $finfo->buffer($decodedBytes);
    if (!in_array($detectedMime, $allowedMimes, true)) {
        jsonError(422, 'invalid_image_type', 'Formato de imagen no permitido. Usa JPG, PNG o WebP.');
    }
    $imageBase64 = base64_encode($decodedBytes);
    $imageMime = $detectedMime;
}

if ($pregunta === '' && $imageBase64 === null) {
    jsonError(422, 'empty_consulta', 'Escribe tu duda o adjunta una imagen del documento o aviso escolar para poder orientarte.');
}

$tieneImagen = ($imageBase64 !== null);

// Buscar máximo 3 fuentes activas en MySQL (por FULLTEXT o por tema)
$fuentes = [];
try {
    if ($pregunta !== '' && mb_strlen($pregunta, 'UTF-8') >= 4) {
        $stmt = $pdo->prepare(
            'SELECT id, tema, titulo, resumen_oficial, url_oficial, fecha_consulta,
                    MATCH(titulo, resumen_oficial, palabras_clave) AGAINST (? IN NATURAL LANGUAGE MODE) AS score
             FROM fuentes
             WHERE activo = 1
               AND (tema = ? OR MATCH(titulo, resumen_oficial, palabras_clave) AGAINST (? IN NATURAL LANGUAGE MODE) > 0)
             ORDER BY (tema = ?) DESC, score DESC, id ASC
             LIMIT 3'
        );
        $stmt->execute([$pregunta, $tema, $pregunta, $tema]);
        $fuentes = $stmt->fetchAll();
    }

    if ($fuentes === []) {
        $stmt = $pdo->prepare(
            'SELECT id, tema, titulo, resumen_oficial, url_oficial, fecha_consulta
             FROM fuentes
             WHERE activo = 1 AND tema = ?
             ORDER BY id ASC
             LIMIT 3'
        );
        $stmt->execute([$tema]);
        $fuentes = $stmt->fetchAll();
    }
} catch (Throwable $e) {
    error_log('[TuPuente Search Fuentes] ' . $e->getMessage());
    $fuentes = [];
}

// Verificar si existen fuentes reales (no marcadas como [PENDIENTE:...])
$fuentesVerificadas = array_values(array_filter($fuentes, static function (array $row): bool {
    $resumen = trim((string) ($row['resumen_oficial'] ?? ''));
    $url = trim((string) ($row['url_oficial'] ?? ''));
    return $resumen !== ''
        && !str_starts_with($resumen, '[PENDIENTE:')
        && $url !== ''
        && !str_starts_with($url, '[PENDIENTE:');
}));

$tieneFuentesReales = count($fuentesVerificadas) > 0;

if ($tieneFuentesReales) {
    $lineasFuentes = [];
    foreach ($fuentesVerificadas as $idx => $f) {
        $lineasFuentes[] = sprintf(
            "[Fuente %d] Título: %s | Tema: %s | URL: %s | Fecha de consulta: %s | Contenido oficial: %s",
            $idx + 1,
            $f['titulo'],
            $f['tema'],
            $f['url_oficial'],
            $f['fecha_consulta'],
            $f['resumen_oficial']
        );
    }
    $contextoFuentes = implode("\n", $lineasFuentes);
} else {
    $contextoFuentes = 'SIN FUENTES DISPONIBLES';
}

$nombreIdioma = match ($idioma) {
    'maya' => 'Maya yucateco (Maaya t\'aan)',
    'nahuatl' => 'Náhuatl',
    'tseltal' => 'Tseltal (en validación: responde con frases muy claras y sencillas en Tseltal y aclara que la traducción está en validación)',
    default => 'Español sencillo de México',
};

$systemInstruction = <<<PROMPT
Eres "Tu Puente", un asistente de orientación educativa para jóvenes de 15 a 17 años y sus familias en comunidades indígenas de México.
Reglas estrictas:
1. Responde ÚNICAMENTE con base en las fuentes oficiales proporcionadas en el contexto. NUNCA inventes requisitos, fechas, montos, teléfonos ni enlaces.
2. Si el contexto indica "SIN FUENTES DISPONIBLES" o no alcanza para confirmar lo que pregunta el usuario (o lo que aparece en la imagen), debes establecer puede_confirmar=false y derivar amablemente al portal oficial o ventanilla escolar correspondiente.
3. No pidas ni repitas datos personales sensibles como CURP, domicilio, identificaciones oficiales o datos económicos.
4. Usa lenguaje muy claro, cercano, respetuoso y en pasos cortos.
5. Redacta resumen, pasos, consejo_practico y derivacion en el idioma solicitado: {$nombreIdioma}.
PROMPT;

$responseSchema = [
    'type' => 'OBJECT',
    'properties' => [
        'puede_confirmar' => ['type' => 'BOOLEAN'],
        'resumen' => ['type' => 'STRING'],
        'pasos' => [
            'type' => 'ARRAY',
            'items' => ['type' => 'STRING'],
        ],
        'consejo_practico' => ['type' => 'STRING'],
        'derivacion' => ['type' => 'STRING'],
        'fuentes_citadas' => [
            'type' => 'ARRAY',
            'items' => [
                'type' => 'OBJECT',
                'properties' => [
                    'titulo' => ['type' => 'STRING'],
                    'url' => ['type' => 'STRING'],
                ],
                'required' => ['titulo', 'url'],
            ],
        ],
    ],
    'required' => ['puede_confirmar', 'resumen', 'pasos', 'consejo_practico', 'derivacion', 'fuentes_citadas'],
];

$promptTexto = "Tema seleccionado: {$tema}\n"
    . "Idioma de respuesta: {$idioma}\n"
    . "Fuentes oficiales disponibles:\n{$contextoFuentes}\n\n"
    . 'Consulta del estudiante: ' . ($pregunta !== '' ? $pregunta : '[El estudiante envió únicamente una imagen de un documento o aviso para orientarse sobre el trámite, sin escribir texto].');

$parts = [
    ['text' => $promptTexto],
];
if ($imageBase64 !== null && $imageMime !== null) {
    $parts[] = [
        'inlineData' => [
            'mimeType' => $imageMime,
            'data' => $imageBase64,
        ],
    ];
}

$httpFinal = 200;
$puedeConfirmarFinal = false;

try {
    $geminiRaw = callGemini($systemInstruction, $parts, $responseSchema);
    $normalized = normalizeConsultaOutput($geminiRaw, $idioma, $tieneFuentesReales);
    $puedeConfirmarFinal = (bool) $normalized['puede_confirmar'];

    $elapsedMs = (int) round((hrtime(true) - $startedAt) / 1_000_000);
    registrarConsultaAnonima($pdo, $tema, $idioma, $tieneImagen, $puedeConfirmarFinal, count($fuentesVerificadas), 200, $elapsedMs);

    jsonOk($normalized, $elapsedMs, 200);
} catch (RuntimeException $e) {
    $code = $e->getMessage();
    $elapsedMs = (int) round((hrtime(true) - $startedAt) / 1_000_000);

    if ($code === 'gemini_timeout') {
        $httpFinal = 504;
        registrarConsultaAnonima($pdo, $tema, $idioma, $tieneImagen, false, count($fuentesVerificadas), $httpFinal, $elapsedMs);
        jsonError(504, 'gemini_timeout', 'El servicio tardó demasiado en responder. Intenta de nuevo en unos segundos.');
    }

    if ($code === 'gemini_http_429') {
        $httpFinal = 429;
        registrarConsultaAnonima($pdo, $tema, $idioma, $tieneImagen, false, count($fuentesVerificadas), $httpFinal, $elapsedMs);
        jsonError(429, 'gemini_rate_limit', 'El servicio está ocupado por muchas solicitudes. Espera un momento e intenta de nuevo.');
    }

    if ($code === 'gemini_blocked') {
        $httpFinal = 422;
        registrarConsultaAnonima($pdo, $tema, $idioma, $tieneImagen, false, count($fuentesVerificadas), $httpFinal, $elapsedMs);
        jsonError(422, 'gemini_blocked', 'No se pudo analizar el contenido enviado. Intenta reformular tu duda o usar otra imagen.');
    }

    $httpFinal = 502;
    error_log('[TuPuente Consulta Error] ' . $code);
    registrarConsultaAnonima($pdo, $tema, $idioma, $tieneImagen, false, count($fuentesVerificadas), $httpFinal, $elapsedMs);
    jsonError(502, $code, 'No pudimos completar la consulta en este momento. Por favor intenta más tarde.');
}

function registrarConsultaAnonima(
    PDO $pdo,
    string $tema,
    string $idioma,
    bool $tieneImagen,
    bool $puedeConfirmar,
    int $fuentesUsadas,
    int $estadoHttp,
    int $latenciaMs
): void {
    try {
        $idiomaEstado = ($idioma === 'tseltal') ? 'en validación' : 'activo';
        $stmt = $pdo->prepare(
            'INSERT INTO consultas (tema, idioma, idioma_estado, tiene_imagen, puede_confirmar, fuentes_usadas, estado_http, latencia_ms)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $tema,
            $idioma,
            $idiomaEstado,
            $tieneImagen ? 1 : 0,
            $puedeConfirmar ? 1 : 0,
            $fuentesUsadas,
            $estadoHttp,
            $latenciaMs,
        ]);
    } catch (Throwable $e) {
        error_log('[TuPuente Log Consulta] ' . $e->getMessage());
    }
}
