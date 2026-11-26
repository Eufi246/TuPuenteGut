<?php
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);
date_default_timezone_set('America/Mexico_City');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) {
        return false;
    }
    error_log(sprintf('[TuPuente PHP Error] %s in %s:%d', $message, $file, $line));
    throw new ErrorException($message, 0, $severity, $file, $line);
});

set_exception_handler(static function (Throwable $e): void {
    error_log(sprintf('[TuPuente Uncaught] %s: %s', get_class($e), $e->getMessage()));
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode([
        'ok' => false,
        'error' => 'server_error',
        'mensaje' => 'Ocurrió un error interno en el servidor. Intenta de nuevo más tarde.',
    ], JSON_UNESCAPED_UNICODE);
    exit;
});

define('TUPUENTE_CONFIG_PATH', '/home2/beceacbf/config/tupuente_config.php');

if (!is_file(TUPUENTE_CONFIG_PATH)) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'config_missing',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once TUPUENTE_CONFIG_PATH;

// Manejo de CORS únicamente para orígenes explícitos en ALLOWED_ORIGINS
$allowedOrigins = defined('ALLOWED_ORIGINS') && is_array(ALLOWED_ORIGINS) ? ALLOWED_ORIGINS : [];
$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($requestOrigin !== '' && in_array($requestOrigin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $requestOrigin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-App-Token');
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function getHeaderValue(string $name): string
{
    $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    if (!empty($_SERVER[$serverKey])) {
        return trim((string) $_SERVER[$serverKey]);
    }
    if (function_exists('getallheaders')) {
        foreach (getallheaders() as $key => $val) {
            if (strcasecmp((string) $key, $name) === 0) {
                return trim((string) $val);
            }
        }
    }
    return '';
}

function requireAppToken(): void
{
    $expected = defined('APP_TOKEN') ? (string) APP_TOKEN : '';
    $provided = getHeaderValue('X-App-Token');

    if ($expected === '' || $expected === 'CAMBIAR' || $provided === '' || !hash_equals($expected, $provided)) {
        http_response_code(401);
        echo json_encode([
            'ok' => false,
            'error' => 'unauthorized',
            'mensaje' => 'No autorizado. Verifica el token de la aplicación.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

function enforceRateLimit(PDO $pdo): void
{
    $limit = defined('RATE_LIMIT_PER_MIN') ? max(1, (int) RATE_LIMIT_PER_MIN) : 20;
    $clientIp = (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    $ipHash = hash('sha256', $clientIp);
    $minuto = (int) floor(time() / 60);

    $stmt = $pdo->prepare(
        'INSERT INTO rate_limit (ip_hash, minuto, conteo) VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE conteo = conteo + 1'
    );
    $stmt->execute([$ipHash, $minuto]);

    $check = $pdo->prepare('SELECT conteo FROM rate_limit WHERE ip_hash = ? AND minuto = ? LIMIT 1');
    $check->execute([$ipHash, $minuto]);
    $conteo = (int) ($check->fetchColumn() ?: 0);

    // Limpieza ligera de ventanas anteriores para no inflar la tabla
    if (random_int(1, 20) === 1) {
        $cleanup = $pdo->prepare('DELETE FROM rate_limit WHERE minuto < ?');
        $cleanup->execute([$minuto - 5]);
    }

    if ($conteo > $limit) {
        http_response_code(429);
        echo json_encode([
            'ok' => false,
            'error' => 'rate_limited',
            'mensaje' => 'Realizaste muchas consultas seguidas. Por favor espera un minuto e intenta de nuevo.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}
