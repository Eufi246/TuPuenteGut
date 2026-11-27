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

$idioma = strtolower(trim((string) ($input['idioma'] ?? 'auto')));
$estado = sanitizeText((string) ($input['estado'] ?? 'Cualquier estado'), 80);
$nivel = sanitizeText((string) ($input['nivel'] ?? 'General'), 80);

$idiomasValidos = ['auto', 'espanol', 'maya', 'nahuatl'];
if (!in_array($idioma, $idiomasValidos, true)) {
    jsonError(422, 'invalid_idioma', 'Idioma no válido. Usa: auto, espanol, maya o nahuatl.');
}

$historial = [];
if (isset($input['historial']) && is_array($input['historial'])) {
    $historial = array_slice($input['historial'], -6);
}

$audioRaw = trim((string) ($input['audio_base64'] ?? ''));
$audioMimeInput = strtolower(trim((string) ($input['audio_mime'] ?? '')));

// Normalizar data URI y parámetros como "audio/webm;codecs=opus" -> "audio/webm"
if (preg_match('/^data:([^;,\s]+)(?:;[^,]*)?;base64,(.+)$/', $audioRaw, $matches) === 1) {
    if ($audioMimeInput === '') {
        $audioMimeInput = strtolower(trim($matches[1]));
    }
    $audioRaw = $matches[2];
}

if ($audioRaw === '' || $audioMimeInput === '') {
    jsonError(422, 'empty_audio', 'No se recibió audio para transcribir.');
}
$audioMimeBase = trim(explode(';', $audioMimeInput)[0]);

$allowedAudioMimes = [
    'audio/webm',
    'audio/ogg',
    'audio/mp4',
    'audio/mpeg',
    'audio/wav',
];

if (!in_array($audioMimeBase, $allowedAudioMimes, true)) {
    jsonError(
        422,
        'invalid_audio_type',
        'Formato de audio no compatible. Usa WebM, OGG, MP4, MP3 (MPEG) o WAV.'
    );
}

$decodedAudio = base64_decode(trim($audioRaw), true);
if ($decodedAudio === false || $decodedAudio === '') {
    jsonError(422, 'invalid_audio_base64', 'El audio enviado en base64 no es válido.');
}

$maxAudioBytes = (defined('MAX_AUDIO_BYTES') && is_numeric(MAX_AUDIO_BYTES))
    ? (int) MAX_AUDIO_BYTES
    : 2097152; // 2 MB por defecto

$audioLength = strlen($decodedAudio);
if ($audioLength > $maxAudioBytes) {
    jsonError(422, 'audio_too_large', 'La nota de voz supera el tamaño máximo permitido (2 MB).');
}
if ($audioLength < 400) {
    jsonError(422, 'audio_too_short', 'La nota de voz es demasiado corta. Mantén presionado el botón unos segundos al hablar.');
}

$audioBase64Clean = base64_encode($decodedAudio);

try {
    $transcripcion = callGeminiTranscribeAudio($audioBase64Clean, $audioMimeBase, $idioma);
    $transcripcionLimpia = sanitizeText($transcripcion, 1200);

    if (
        $transcripcionLimpia === '' ||
        str_contains($transcripcionLimpia, '[AUDIO_SIN_VOZ]')
    ) {
        jsonError(
            422,
            'unclear_audio',
            'No logré escuchar tu voz con claridad. Intenta hablar más cerca del micrófono o usa el modo de texto.'
        );
    }

    $resultado = ejecutarConsultaChat($pdo, [
        'started_at' => $startedAt,
        'pregunta' => $transcripcionLimpia,
        'estado' => $estado,
        'nivel' => $nivel,
        'idioma' => $idioma,
        'historial' => $historial,
        'imagen_base64' => null,
        'imagen_mime' => null,
        'tiene_audio' => true,
    ]);

    $resultado['transcripcion'] = $transcripcionLimpia;
    $elapsedMs = (int) round((hrtime(true) - $startedAt) / 1_000_000);
    jsonOk($resultado, $elapsedMs, 200);
} catch (RuntimeException $e) {
    $code = $e->getMessage();

    if ($code === 'gemini_not_configured') {
        jsonError(500, 'gemini_not_configured', 'El servicio de voz aún no está configurado en el servidor.');
    }
    if ($code === 'gemini_timeout') {
        jsonError(504, 'gemini_timeout', 'El procesamiento de tu nota de voz tardó demasiado. Intenta con un audio más breve.');
    }
    if ($code === 'gemini_http_429') {
        jsonError(429, 'gemini_rate_limit', 'El servicio recibió muchas solicitudes seguidas. Espera un momento e intenta de nuevo.');
    }
    if ($code === 'gemini_blocked' || $code === 'gemini_http_400') {
        jsonError(422, 'audio_unreadable', 'No fue posible procesar ese formato o contenido de audio. Intenta grabar de nuevo o escribir tu duda.');
    }

    error_log('[TuPuente Voz Error] ' . $code);
    jsonError(502, $code, 'No pudimos procesar tu nota de voz en este momento. Intenta de nuevo.');
}
