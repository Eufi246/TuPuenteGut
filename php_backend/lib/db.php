<?php
declare(strict_types=1);

function getDbConnection(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = defined('DB_HOST') ? (string) DB_HOST : 'localhost';
    $name = defined('DB_NAME') ? (string) DB_NAME : '';
    $user = defined('DB_USER') ? (string) DB_USER : '';
    $pass = defined('DB_PASS') ? (string) DB_PASS : '';

    if ($name === '' || $name === 'CAMBIAR' || $user === '' || $user === 'CAMBIAR') {
        throw new RuntimeException('db_not_configured');
    }

    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $host, $name);
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 5,
    ]);
    $pdo->exec("SET time_zone = '-07:00'");

    return $pdo;
}
