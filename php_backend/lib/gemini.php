<?php
declare(strict_types=1);

/**
 * Llama a Gemini API v1beta usando curl y cabecera x-goog-api-key.
 *
 * @param string $systemInstruction Instrucción del sistema para Tu Puente.
 * @param array<int, array<string, mixed>> $parts Partes de entrada ({text} o {inlineData:{mimeType,data}}).
 * @param array<string, mixed> $responseSchema Esquema JSON esperado.
 * @return array<string, mixed> Respuesta JSON decodificada del modelo.
 * @throws RuntimeException Con códigos: gemini_timeout, gemini_http_XXX, gemini_blocked, gemini_empty, gemini_bad_json.
 */
function callGemini(string $systemInstruction, array $parts, array $responseSchema): array
{
    $apiKey = defined('GEMINI_API_KEY') ? (string) GEMINI_API_KEY : '';
    $model = defined('GEMINI_MODEL') ? (string) GEMINI_MODEL : '';

    if ($apiKey === '' || $apiKey === 'CAMBIAR' || $model === '' || $model === 'CAMBIAR') {
        throw new RuntimeException('gemini_not_configured');
    }

    $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent';

    $payload = [
        'systemInstruction' => [
            'parts' => [
                ['text' => $systemInstruction],
            ],
        ],
        'contents' => [
            [
                'role' => 'user',
                'parts' => $parts,
            ],
        ],
        'generationConfig' => [
            'temperature' => 0.3,
            'maxOutputTokens' => 1500,
            'responseMimeType' => 'application/json',
            'responseSchema' => $responseSchema,
        ],
    ];

    $encodedPayload = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encodedPayload === false) {
        throw new RuntimeException('gemini_bad_request_payload');
    }

    $ch = curl_init($url);
    if ($ch === false) {
        throw new RuntimeException('gemini_http_500');
    }

    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 60,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'x-goog-api-key: ' . $apiKey,
        ],
        CURLOPT_POSTFIELDS => $encodedPayload,
    ]);

    $rawResponse = curl_exec($ch);
    $curlErrno = curl_errno($ch);
    $curlError = curl_error($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($curlErrno === CURLE_OPERATION_TIMEDOUT || $httpCode === 504) {
        error_log('[TuPuente Gemini] Timeout: ' . $curlError);
        throw new RuntimeException('gemini_timeout');
    }

    if ($curlErrno !== 0 || $rawResponse === false) {
        error_log('[TuPuente Gemini] Curl error #' . $curlErrno . ': ' . $curlError);
        throw new RuntimeException('gemini_http_502');
    }

    if ($httpCode >= 400) {
        error_log(sprintf('[TuPuente Gemini] HTTP %d: %s', $httpCode, substr((string) $rawResponse, 0, 500)));
        throw new RuntimeException('gemini_http_' . $httpCode);
    }

    $decoded = json_decode((string) $rawResponse, true);
    if (!is_array($decoded)) {
        throw new RuntimeException('gemini_bad_json');
    }

    if (!empty($decoded['promptFeedback']['blockReason'])) {
        throw new RuntimeException('gemini_blocked');
    }

    $candidate = $decoded['candidates'][0] ?? null;
    if (!is_array($candidate)) {
        throw new RuntimeException('gemini_empty');
    }

    $finishReason = (string) ($candidate['finishReason'] ?? '');
    if ($finishReason === 'SAFETY' || $finishReason === 'RECITATION') {
        throw new RuntimeException('gemini_blocked');
    }

    $textOut = $candidate['content']['parts'][0]['text'] ?? '';
    if (!is_string($textOut) || trim($textOut) === '') {
        throw new RuntimeException('gemini_empty');
    }

    $parsedJson = json_decode($textOut, true);
    if (!is_array($parsedJson)) {
        throw new RuntimeException('gemini_bad_json');
    }

    return $parsedJson;
}
