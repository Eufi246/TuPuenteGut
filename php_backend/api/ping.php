<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/db.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo json_encode([
        'ok' => false,
        'error' => 'method_not_allowed',
        'mensaje' => 'Usa GET para consultar ping.php.',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$dbOk = false;
try {
    $pdo = getDbConnection();
    $pdo->query('SELECT 1');
    $dbOk = true;
} catch (Throwable $e) {
    error_log('[TuPuente Ping DB] ' . $e->getMessage());
    $dbOk = false;
}

$curlOk = function_exists('curl_init');
$configOk = defined('GEMINI_API_KEY')
    && GEMINI_API_KEY !== ''
    && GEMINI_API_KEY !== 'CAMBIAR'
    && defined('GEMINI_MODEL')
    && GEMINI_MODEL !== ''
    && GEMINI_MODEL !== 'CAMBIAR'
    && defined('APP_TOKEN')
    && APP_TOKEN !== ''
    && APP_TOKEN !== 'CAMBIAR';

echo json_encode([
    'ok' => true,
    'php' => PHP_VERSION,
    'db' => $dbOk,
    'curl' => $curlOk,
    'config' => $configOk,
    'hora_servidor' => date('c'),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
