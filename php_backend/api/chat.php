<?php
declare(strict_types=1);

$startedAt = hrtime(true);

require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/db.php';
require_once __DIR__ . '/../lib/chat_service.php';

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

$rawBody = file_get_contents('php://input');
$input = json_decode($rawBody ?: '', true);
if (!is_array($input)) {
    jsonError(422, 'invalid_json', 'El cuerpo de la petición no es un JSON válido.');
}

$pregunta = sanitizeText((string) ($input['pregunta'] ?? ''), 1200);
$estado = sanitizeText((string) ($input['estado'] ?? 'Cualquier estado'), 80);
$nivel = sanitizeText((string) ($input['nivel'] ?? 'General'), 80);
$idioma = strtolower(trim((string) ($input['idioma'] ?? 'auto')));

$idiomasValidos = ['auto', 'espanol', 'maya', 'nahuatl'];
if (!in_array($idioma, $idiomasValidos, true)) {
    jsonError(422, 'invalid_idioma', 'Idioma no válido. Usa: auto, espanol, maya o nahuatl.');
}

$historial = [];
if (isset($input['historial'])) {
    if (!is_array($input['historial'])) {
        jsonError(422, 'invalid_historial', 'El campo historial debe ser un arreglo.');
    }
    $historial = array_slice($input['historial'], -6);
}

$maxBytes = (defined('MAX_IMAGE_BYTES') && is_numeric(MAX_IMAGE_BYTES))
    ? (int) MAX_IMAGE_BYTES
    : 1572864;
$allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
$imageBase64 = null;
$imageMime = null;

if (!empty($input['imagen_base64'])) {
    if (!is_string($input['imagen_base64'])) {
        jsonError(422, 'invalid_image_base64', 'La imagen enviada debe venir codificada en base64.');
    }

    $rawB64 = trim($input['imagen_base64']);
    if (preg_match('/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/', $rawB64, $matches) === 1) {
        $rawB64 = $matches[2];
    }

    $decodedBytes = base64_decode($rawB64, true);
    if ($decodedBytes === false || $decodedBytes === '') {
        jsonError(422, 'invalid_image_base64', 'La imagen enviada en base64 no es válida.');
    }

    if (strlen($decodedBytes) > $maxBytes) {
        jsonError(422, 'image_too_large', 'La imagen supera el límite máximo permitido (1.5 MB).');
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
    jsonError(422, 'empty_consulta', 'Escribe tu duda o adjunta una imagen del documento o aviso escolar.');
}

try {
    $resultado = ejecutarConsultaChat($pdo, [
        'started_at' => $startedAt,
        'pregunta' => $pregunta,
        'estado' => $estado,
        'nivel' => $nivel,
        'idioma' => $idioma,
        'historial' => $historial,
        'imagen_base64' => $imageBase64,
        'imagen_mime' => $imageMime,
        'tiene_audio' => false,
    ]);

    $elapsedMs = (int) round((hrtime(true) - $startedAt) / 1_000_000);
    jsonOk($resultado, $elapsedMs, 200);
} catch (RuntimeException $e) {
    $code = $e->getMessage();

    if ($code === 'gemini_not_configured') {
        jsonError(500, 'gemini_not_configured', 'El servicio de orientación aún no está configurado en el servidor.');
    }
    if ($code === 'gemini_timeout') {
        jsonError(504, 'gemini_timeout', 'El servicio tardó demasiado en responder. Intenta de nuevo en unos segundos.');
    }
    if ($code === 'gemini_http_429') {
        jsonError(429, 'gemini_rate_limit', 'El servicio recibió muchas solicitudes seguidas. Espera un momento e intenta de nuevo.');
    }
    if ($code === 'gemini_blocked') {
        jsonError(422, 'gemini_blocked', 'No se pudo procesar tu consulta. Intenta reformularla sin incluir datos personales sensibles.');
    }

    error_log('[TuPuente Chat Error] ' . $code);
    jsonError(502, $code, 'No pudimos completar tu consulta en este momento. Intenta de nuevo más tarde.');
}
