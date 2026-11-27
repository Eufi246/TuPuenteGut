<?php
declare(strict_types=1);

require_once __DIR__ . '/gemini.php';
require_once __DIR__ . '/respuesta.php';

/**
 * Infiere un tema aproximado a partir de palabras clave en español, maya o náhuatl.
 */
function inferirTemaDesdePregunta(string $pregunta): string
{
    $lower = mb_strtolower($pregunta, 'UTF-8');

    if (preg_match('/\b(curp|renapo|acta|nacimiento|registro civil|apellido|identidad)\b/u', $lower) === 1) {
        return 'identidad';
    }
    if (preg_match('/\b(beca|benito|juarez|juárez|jovenes escribiendo|apoyo|subes|buscador de escuelas)\b/u', $lower) === 1) {
        return 'becas';
    }
    if (preg_match('/\b(pago|pagar|ficha|linea de captura|línea de captura|colegiatura|arancel|banco|oxxo)\b/u', $lower) === 1) {
        return 'pagos';
    }
    if (preg_match('/\b(inscripcion|inscripción|inscribir|preparatoria|bachillerato|universidad|admision|admisión|plantel|tecnologico|tecnológico)\b/u', $lower) === 1) {
        return 'inscripcion';
    }
    if (preg_match('/\b(constancia|vecindad|certificado|boleta|kardex|kárdex|calificaciones)\b/u', $lower) === 1) {
        return 'constancias';
    }

    return 'general';
}

/**
 * Busca hasta 3 fuentes oficiales activas y verificadas en MySQL.
 * Excluye filas cuyo resumen o URL empiecen con "[PENDIENTE:" o estén vacíos.
 *
 * @return array<int, array<string, mixed>>
 */
function buscarFuentesVerificadas(PDO $pdo, string $pregunta, string $tema): array
{
    $fuentes = [];

    try {
        if ($pregunta !== '' && mb_strlen($pregunta, 'UTF-8') >= 4) {
            if ($tema !== 'general') {
                $stmt = $pdo->prepare(
                    "SELECT id, tema, titulo, resumen_oficial, url_oficial, fecha_consulta,
                            MATCH(titulo, resumen_oficial, palabras_clave) AGAINST (? IN NATURAL LANGUAGE MODE) AS score
                     FROM fuentes
                     WHERE activo = 1
                       AND TRIM(resumen_oficial) <> ''
                       AND TRIM(url_oficial) <> ''
                       AND resumen_oficial NOT LIKE '[PENDIENTE:%'
                       AND url_oficial NOT LIKE '[PENDIENTE:%'
                       AND (tema = ? OR MATCH(titulo, resumen_oficial, palabras_clave) AGAINST (? IN NATURAL LANGUAGE MODE) > 0)
                     ORDER BY (tema = ?) DESC, score DESC, id ASC
                     LIMIT 3"
                );
                $stmt->execute([$pregunta, $tema, $pregunta, $tema]);
            } else {
                $stmt = $pdo->prepare(
                    "SELECT id, tema, titulo, resumen_oficial, url_oficial, fecha_consulta,
                            MATCH(titulo, resumen_oficial, palabras_clave) AGAINST (? IN NATURAL LANGUAGE MODE) AS score
                     FROM fuentes
                     WHERE activo = 1
                       AND TRIM(resumen_oficial) <> ''
                       AND TRIM(url_oficial) <> ''
                       AND resumen_oficial NOT LIKE '[PENDIENTE:%'
                       AND url_oficial NOT LIKE '[PENDIENTE:%'
                       AND MATCH(titulo, resumen_oficial, palabras_clave) AGAINST (? IN NATURAL LANGUAGE MODE) > 0
                     ORDER BY score DESC, id ASC
                     LIMIT 3"
                );
                $stmt->execute([$pregunta, $pregunta]);
            }
            $fuentes = $stmt->fetchAll();
        }

        if ($fuentes === [] && $tema !== 'general') {
            $stmt = $pdo->prepare(
                "SELECT id, tema, titulo, resumen_oficial, url_oficial, fecha_consulta
                 FROM fuentes
                 WHERE activo = 1
                   AND tema = ?
                   AND TRIM(resumen_oficial) <> ''
                   AND TRIM(url_oficial) <> ''
                   AND resumen_oficial NOT LIKE '[PENDIENTE:%'
                   AND url_oficial NOT LIKE '[PENDIENTE:%'
                 ORDER BY id ASC
                 LIMIT 3"
            );
            $stmt->execute([$tema]);
            $fuentes = $stmt->fetchAll();
        }
    } catch (Throwable $e) {
        error_log('[TuPuente Search Fuentes] ' . $e->getMessage());
        $fuentes = [];
    }

    return array_values(array_filter($fuentes, static function (array $row): bool {
        $resumen = trim((string) ($row['resumen_oficial'] ?? ''));
        $url = trim((string) ($row['url_oficial'] ?? ''));
        return $resumen !== ''
            && !str_starts_with($resumen, '[PENDIENTE:')
            && $url !== ''
            && !str_starts_with($url, '[PENDIENTE:');
    }));
}

/**
 * Construye el arreglo contents de Gemini con máximo 6 turnos de historial más la consulta actual.
 *
 * @param array<int, array<string, mixed>> $historial
 * @return array<int, array<string, mixed>>
 */
function construirContentsGemini(
    array $historial,
    string $mensajeActual,
    ?string $imageBase64,
    ?string $imageMime
): array {
    $contents = [];
    $recientes = array_slice($historial, -6);

    foreach ($recientes as $turn) {
        if (!is_array($turn)) {
            continue;
        }
        $rolRaw = strtolower(trim((string) ($turn['rol'] ?? '')));
        $texto = sanitizeText((string) ($turn['texto'] ?? ''), 1200);
        if ($texto === '') {
            continue;
        }
        $role = ($rolRaw === 'model' || $rolRaw === 'assistant' || $rolRaw === 'asistente') ? 'model' : 'user';
        $contents[] = [
            'role' => $role,
            'parts' => [['text' => $texto]],
        ];
    }

    $currentParts = [
        ['text' => $mensajeActual],
    ];
    if ($imageBase64 !== null && $imageMime !== null) {
        $currentParts[] = [
            'inlineData' => [
                'mimeType' => $imageMime,
                'data' => $imageBase64,
            ],
        ];
    }

    $contents[] = [
        'role' => 'user',
        'parts' => $currentParts,
    ];

    return $contents;
}

/**
 * Normaliza un código de idioma detectado a 'espanol' | 'maya' | 'nahuatl'.
 */
function normalizarIdiomaDetectado(string $valor, string $preferencia): string
{
    $v = mb_strtolower(trim($valor), 'UTF-8');
    if (str_contains($v, 'maya') || str_contains($v, 'maaya')) {
        return 'maya';
    }
    if (str_contains($v, 'nahuatl') || str_contains($v, 'náhuatl')) {
        return 'nahuatl';
    }
    if ($v === 'espanol' || $v === 'español') {
        return 'espanol';
    }

    return ($preferencia === 'maya' || $preferencia === 'nahuatl') ? $preferencia : 'espanol';
}

/**
 * Parsea la respuesta textual de Paso 2 (Google Search sin responseSchema) en campos estructurados.
 *
 * @return array<string, mixed>
 */
function parsearRespuestaBusquedaWeb(string $texto, string $preferenciaIdioma): array
{
    $extraerBloque = static function (string $etiqueta) use ($texto): string {
        $patron = '/\[' . preg_quote($etiqueta, '/') . '\]\s*(.*?)\s*(?=\[[A-Z_]+\]|$)/su';
        if (preg_match($patron, $texto, $m) === 1) {
            return trim($m[1]);
        }
        return '';
    };

    $idiomaRaw = $extraerBloque('IDIOMA');
    $idiomaDetectado = normalizarIdiomaDetectado($idiomaRaw, $preferenciaIdioma);

    $resumen = $extraerBloque('RESUMEN');
    $resumenEs = $extraerBloque('RESUMEN_ES');
    $pasosRaw = $extraerBloque('PASOS');
    $consejo = $extraerBloque('CONSEJO');
    $derivacion = $extraerBloque('DERIVACION');

    $pasos = [];
    $fuentePasos = $pasosRaw !== '' ? $pasosRaw : $texto;
    foreach (preg_split('/\R/u', $fuentePasos) ?: [] as $linea) {
        $limpia = trim($linea);
        if ($limpia === '') {
            continue;
        }
        if (preg_match('/^(?:\d+[.)]\s*|[-*•]\s+)(.+)$/u', $limpia, $m) === 1) {
            $pasos[] = trim($m[1]);
        } elseif ($pasosRaw !== '' && !str_starts_with($limpia, '[')) {
            $pasos[] = $limpia;
        }
    }

    if ($resumen === '') {
        // Tomar primer párrafo sin etiquetas si el modelo no usó marcadores
        $limpioSinTags = trim((string) preg_replace('/\[[A-Z_]+\]/u', '', $texto));
        $parrafos = preg_split('/\R{2,}/u', $limpioSinTags) ?: [];
        $resumen = trim((string) ($parrafos[0] ?? ''));
        if ($resumen === '') {
            $resumen = 'Consulta los pasos recomendados y verifica siempre en el portal oficial antes de iniciar tu trámite.';
        }
    }

    if ($pasos === []) {
        $pasos = ['Revisa el portal oficial correspondiente antes de entregar documentos o realizar cualquier pago.'];
    }

    if ($consejo === '') {
        $consejo = 'Revisa que tu nombre y apellidos coincidan letra por letra entre tu acta de nacimiento y tu CURP, y nunca pagues a intermediarios.';
    }

    $leyendaVerificacion = 'Verifica esta información en el portal oficial antes de hacer el trámite.';
    if ($derivacion === '') {
        $derivacion = $leyendaVerificacion;
    } elseif (!str_contains(mb_strtolower($derivacion, 'UTF-8'), 'verifica esta información')) {
        $derivacion = rtrim($derivacion, '. ') . '. ' . $leyendaVerificacion;
    }

    return [
        'idioma_detectado' => $idiomaDetectado,
        'resumen' => $resumen,
        'resumen_es' => $resumenEs,
        'pasos' => $pasos,
        'consejo_practico' => $consejo,
        'derivacion' => $derivacion,
    ];
}

/**
 * Registra cada consulta de forma anónima en MySQL sin guardar texto, imagen ni audio.
 */
function registrarConsultaChat(
    PDO $pdo,
    string $tema,
    string $idioma,
    string $idiomaEstado,
    string $origen,
    bool $tieneImagen,
    bool $tieneAudio,
    bool $puedeConfirmar,
    int $fuentesUsadas,
    int $estadoHttp,
    int $latenciaMs
): void {
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO consultas (tema, idioma, idioma_estado, origen, tiene_imagen, tiene_audio, puede_confirmar, fuentes_usadas, estado_http, latencia_ms)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $tema,
            $idioma,
            $idiomaEstado,
            $origen,
            $tieneImagen ? 1 : 0,
            $tieneAudio ? 1 : 0,
            $puedeConfirmar ? 1 : 0,
            $fuentesUsadas,
            $estadoHttp,
            $latenciaMs,
        ]);
    } catch (Throwable $e) {
        // Respaldo compatible si aún no se ejecuta sql/migration_v2.sql
        try {
            $stmtLegacy = $pdo->prepare(
                'INSERT INTO consultas (tema, idioma, idioma_estado, tiene_imagen, puede_confirmar, fuentes_usadas, estado_http, latencia_ms)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmtLegacy->execute([
                $tema,
                $idioma,
                $idiomaEstado,
                $tieneImagen ? 1 : 0,
                $puedeConfirmar ? 1 : 0,
                $fuentesUsadas,
                $estadoHttp,
                $latenciaMs,
            ]);
        } catch (Throwable $e2) {
            error_log('[TuPuente Log Consulta] ' . $e2->getMessage());
        }
    }
}

/**
 * Orquesta una consulta educativa de chat (texto o transcripción de voz) en 2 pasos:
 * Paso 1: Fuentes oficiales verificadas en MySQL (responseSchema estricto).
 * Paso 2: Respaldo con Google Search grounding (sin responseSchema, puede_confirmar=false).
 *
 * @param array<string, mixed> $params
 * @return array<string, mixed>
 */
function ejecutarConsultaChat(PDO $pdo, array $params): array
{
    $startedAt = (int) ($params['started_at'] ?? hrtime(true));
    $pregunta = (string) ($params['pregunta'] ?? '');
    $estado = (string) ($params['estado'] ?? 'Cualquier estado');
    $nivel = (string) ($params['nivel'] ?? 'General');
    $idiomaPreferido = (string) ($params['idioma'] ?? 'auto');
    $historial = is_array($params['historial'] ?? null) ? $params['historial'] : [];
    $imageBase64 = isset($params['imagen_base64']) && is_string($params['imagen_base64']) ? $params['imagen_base64'] : null;
    $imageMime = isset($params['imagen_mime']) && is_string($params['imagen_mime']) ? $params['imagen_mime'] : null;
    $tieneImagen = ($imageBase64 !== null);
    $tieneAudio = (bool) ($params['tiene_audio'] ?? false);

    $tema = inferirTemaDesdePregunta($pregunta);
    $fuentesVerificadas = buscarFuentesVerificadas($pdo, $pregunta, $tema);

    $reglaIdioma = match ($idiomaPreferido) {
        'maya' => "El usuario eligió Maya. Responde en Maya yucateco (Maaya t'aan) claro y sencillo, fija idioma_detectado='maya', e incluye obligatoriamente en resumen_es la versión completa en español sencillo.",
        'nahuatl' => "El usuario eligió Náhuatl. Responde en Náhuatl claro y sencillo, fija idioma_detectado='nahuatl', e incluye obligatoriamente en resumen_es la versión completa en español sencillo.",
        'espanol' => "El usuario eligió Español. Responde en Español sencillo de México y fija idioma_detectado='espanol'.",
        default => "Responde en Maya o Náhuatl ÚNICAMENTE si la consulta actual del usuario está escrita en Maya o Náhuatl; de lo contrario responde en Español sencillo de México. Si respondes en Maya o Náhuatl, incluye obligatoriamente en resumen_es la versión en español sencillo.",
    };

    $contextoRegional = sprintf(
        "Estado seleccionado: %s | Nivel educativo: %s",
        $estado !== '' ? $estado : 'Cualquier estado',
        $nivel !== '' ? $nivel : 'General'
    );

    $consultaPrompt = $pregunta !== ''
        ? $pregunta
        : '[El estudiante adjuntó únicamente una imagen de un documento o aviso escolar para orientarse sobre el trámite, sin escribir texto].';

    $contents = construirContentsGemini($historial, $consultaPrompt, $imageBase64, $imageMime);

    try {
        if ($fuentesVerificadas !== []) {
            $lineasFuentes = [];
            $fuentesOut = [];
            foreach ($fuentesVerificadas as $idx => $f) {
                $lineasFuentes[] = sprintf(
                    "[Fuente %d] Título: %s | URL: %s | Fecha de consulta: %s | Contenido oficial: %s",
                    $idx + 1,
                    $f['titulo'],
                    $f['url_oficial'],
                    $f['fecha_consulta'],
                    $f['resumen_oficial']
                );
                $fuentesOut[] = [
                    'titulo' => (string) $f['titulo'],
                    'url' => (string) $f['url_oficial'],
                    'fecha_consulta' => (string) $f['fecha_consulta'],
                ];
            }
            $bloqueFuentes = implode("\n", $lineasFuentes);

            $systemInstruction = <<<PROMPT
Eres "Tu Puente", asistente de orientación educativa para jóvenes de 15 a 17 años y sus familias de comunidades indígenas en México.
Reglas estrictas:
1. Responde ÚNICAMENTE con base en las siguientes fuentes oficiales verificadas. NUNCA inventes requisitos, fechas, montos, teléfonos ni enlaces.
2. Si la información no alcanza para responder con certeza, fija puede_confirmar=false y deriva amablemente al portal oficial o ventanilla escolar.
3. Nunca pidas ni repitas CURP, domicilio, identificaciones ni datos económicos.
4. Usa pasos cortos y lenguaje muy sencillo.
5. {$reglaIdioma}
6. Contexto: {$contextoRegional}

Fuentes oficiales verificadas disponibles:
{$bloqueFuentes}
PROMPT;

            $responseSchema = [
                'type' => 'OBJECT',
                'properties' => [
                    'idioma_detectado' => [
                        'type' => 'STRING',
                        'enum' => ['espanol', 'maya', 'nahuatl'],
                    ],
                    'puede_confirmar' => ['type' => 'BOOLEAN'],
                    'resumen' => ['type' => 'STRING'],
                    'resumen_es' => ['type' => 'STRING'],
                    'pasos' => [
                        'type' => 'ARRAY',
                        'items' => ['type' => 'STRING'],
                    ],
                    'consejo_practico' => ['type' => 'STRING'],
                    'derivacion' => ['type' => 'STRING'],
                ],
                'required' => [
                    'idioma_detectado',
                    'puede_confirmar',
                    'resumen',
                    'resumen_es',
                    'pasos',
                    'consejo_practico',
                    'derivacion',
                ],
            ];

            $raw = callGeminiStructured($systemInstruction, $contents, $responseSchema, 0.2);

            $idiomaDetectado = normalizarIdiomaDetectado(
                (string) ($raw['idioma_detectado'] ?? ''),
                $idiomaPreferido
            );
            $puedeConfirmar = (bool) ($raw['puede_confirmar'] ?? true);
            $resumen = trim((string) ($raw['resumen'] ?? ''));
            $resumenEs = trim((string) ($raw['resumen_es'] ?? ''));
            $pasos = [];
            if (isset($raw['pasos']) && is_array($raw['pasos'])) {
                foreach ($raw['pasos'] as $p) {
                    if (is_string($p) && trim($p) !== '') {
                        $pasos[] = trim($p);
                    }
                }
            }
            $consejo = trim((string) ($raw['consejo_practico'] ?? ''));
            $derivacion = trim((string) ($raw['derivacion'] ?? ''));

            if ($resumen === '') {
                $resumen = 'Aquí tienes los pasos confirmados con base en la fuente oficial registrada.';
            }
            if ($pasos === []) {
                $pasos = [$resumen];
            }
            if ($consejo === '') {
                $consejo = 'Verifica que tu nombre y apellidos coincidan exactamente con tu acta de nacimiento y CURP.';
            }

            $origen = 'fuente_verificada';
            $fuentesFinal = $fuentesOut;
        } else {
            $systemInstruction = <<<PROMPT
Eres "Tu Puente", asistente de orientación educativa para jóvenes de 15 a 17 años y sus familias de comunidades indígenas en México.
No hubo fuentes locales registradas para esta pregunta, por lo que debes apoyarte en la búsqueda de Google para orientar de forma responsable.

Reglas estrictas:
1. Prioriza únicamente sitios oficiales .gob.mx y portales de instituciones educativas públicas mexicanas.
2. Nunca inventes fechas exactas, montos ni teléfonos si no aparecen claramente en un sitio oficial; indica cuando dependa de convocatoria vigente.
3. Nunca pidas ni repitas CURP, domicilio, identificaciones ni datos económicos.
4. {$reglaIdioma}
5. Contexto: {$contextoRegional}
6. Responde usando EXACTAMENTE estas etiquetas en líneas separadas para poder estructurar la respuesta:
[IDIOMA]espanol|maya|nahuatl[/IDIOMA]
[RESUMEN]Explicación breve y clara en 1 o 2 oraciones en el idioma elegido/detectado.[/RESUMEN]
[RESUMEN_ES]Si el idioma es maya o nahuatl, escribe aquí la explicación completa en español sencillo; si es español, repite el resumen en español.[/RESUMEN_ES]
[PASOS]
1. Primer paso corto y concreto
2. Segundo paso corto y concreto
3. Tercer paso corto y concreto
[/PASOS]
[CONSEJO]Un consejo práctico breve para evitar errores comunes.[/CONSEJO]
[DERIVACION]Verifica esta información en el portal oficial antes de hacer el trámite.[/DERIVACION]
PROMPT;

            $searchResult = callGeminiWithSearch($systemInstruction, $contents, 0.25);
            $parsed = parsearRespuestaBusquedaWeb($searchResult['text'], $idiomaPreferido);

            $idiomaDetectado = (string) $parsed['idioma_detectado'];
            $puedeConfirmar = false;
            $resumen = (string) $parsed['resumen'];
            $resumenEs = (string) $parsed['resumen_es'];
            $pasos = (array) $parsed['pasos'];
            $consejo = (string) $parsed['consejo_practico'];
            $derivacion = (string) $parsed['derivacion'];
            $origen = 'busqueda_web';
            $fuentesFinal = $searchResult['grounding_sources'];
        }

        $esIndigena = ($idiomaDetectado === 'maya' || $idiomaDetectado === 'nahuatl');
        $idiomaEstado = $esIndigena ? 'en validación' : 'activo';

        if ($esIndigena && $resumenEs === '') {
            $resumenEs = 'Orientación sobre tu consulta educativa. Verifica los requisitos vigentes directamente en el portal oficial .gob.mx o en la ventanilla de tu plantel.';
        }

        $out = [
            'idioma_detectado' => $idiomaDetectado,
            'idioma_estado' => $idiomaEstado,
            'puede_confirmar' => $puedeConfirmar,
            'origen' => $origen,
            'resumen' => $resumen,
            'pasos' => $pasos,
            'consejo_practico' => $consejo,
            'derivacion' => $derivacion,
            'fuentes' => $fuentesFinal,
        ];

        if ($esIndigena) {
            $out['resumen_es'] = $resumenEs;
            $out['nota_idioma'] = 'Traducción en validación con hablantes de la comunidad';
        } elseif ($resumenEs !== '') {
            $out['resumen_es'] = $resumenEs;
        }

        $elapsedMs = (int) round((hrtime(true) - $startedAt) / 1_000_000);
        registrarConsultaChat(
            $pdo,
            $tema,
            $idiomaDetectado,
            $idiomaEstado,
            $origen,
            $tieneImagen,
            $tieneAudio,
            $puedeConfirmar,
            count($fuentesFinal),
            200,
            $elapsedMs
        );

        return $out;
    } catch (RuntimeException $e) {
        $code = $e->getMessage();
        $elapsedMs = (int) round((hrtime(true) - $startedAt) / 1_000_000);
        $httpErr = match (true) {
            $code === 'gemini_timeout' => 504,
            $code === 'gemini_http_429' => 429,
            $code === 'gemini_blocked' => 422,
            default => 502,
        };

        registrarConsultaChat(
            $pdo,
            $tema,
            $idiomaPreferido,
            ($idiomaPreferido === 'maya' || $idiomaPreferido === 'nahuatl') ? 'en validación' : 'activo',
            'error',
            $tieneImagen,
            $tieneAudio,
            false,
            0,
            $httpErr,
            $elapsedMs
        );

        throw $e;
    }
}
