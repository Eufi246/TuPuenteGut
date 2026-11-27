<?php
declare(strict_types=1);

/**
 * Ejecuta una petición POST a la API REST de Google Gemini (v1beta) usando cURL
 * y cabecera x-goog-api-key. Reutilizada por consulta.php, chat.php y voz.php.
 *
 * @param array<string, mixed> $payload
 * @return array<string, mixed> Respuesta decodificada completa de la API.
 * @throws RuntimeException Códigos: gemini_not_configured, gemini_timeout, gemini_http_XXX, gemini_blocked, gemini_empty, gemini_bad_json.
 */
function executeGeminiRequest(array $payload): array
{
    $apiKey = defined('GEMINI_API_KEY') ? (string) GEMINI_API_KEY : '';
    $model = defined('GEMINI_MODEL') ? (string) GEMINI_MODEL : '';

    if ($apiKey === '' || $apiKey === 'CAMBIAR' || $model === '' || $model === 'CAMBIAR') {
        throw new RuntimeException('gemini_not_configured');
    }

    $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent';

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

    return $decoded;
}

/**
 * Extrae el texto unido de todas las partes textuales del primer candidato.
 *
 * @param array<string, mixed> $decoded
 */
function extractCandidateText(array $decoded): string
{
    $parts = $decoded['candidates'][0]['content']['parts'] ?? [];
    if (!is_array($parts)) {
        return '';
    }
    $chunks = [];
    foreach ($parts as $part) {
        if (is_array($part) && isset($part['text']) && is_string($part['text'])) {
            $chunks[] = $part['text'];
        }
    }
    return trim(implode("\n", $chunks));
}

/**
 * Compatibilidad con api/consulta.php: un solo turno con responseSchema JSON.
 *
 * @param string $systemInstruction
 * @param array<int, array<string, mixed>> $parts
 * @param array<string, mixed> $responseSchema
 * @return array<string, mixed>
 */
function callGemini(string $systemInstruction, array $parts, array $responseSchema): array
{
    $contents = [
        [
            'role' => 'user',
            'parts' => $parts,
        ],
    ];
    return callGeminiStructured($systemInstruction, $contents, $responseSchema, 0.3);
}

/**
 * Llamada multi-turno con responseSchema JSON estricto (Paso 1 con fuentes verificadas).
 *
 * @param array<int, array<string, mixed>> $contents
 * @param array<string, mixed> $responseSchema
 * @return array<string, mixed>
 */
function callGeminiStructured(
    string $systemInstruction,
    array $contents,
    array $responseSchema,
    float $temperature = 0.25
): array {
    $payload = [
        'systemInstruction' => [
            'parts' => [
                ['text' => $systemInstruction],
            ],
        ],
        'contents' => $contents,
        'generationConfig' => [
            'temperature' => $temperature,
            'maxOutputTokens' => 1800,
            'responseMimeType' => 'application/json',
            'responseSchema' => $responseSchema,
        ],
    ];

    $decoded = executeGeminiRequest($payload);
    $textOut = extractCandidateText($decoded);
    if ($textOut === '') {
        throw new RuntimeException('gemini_empty');
    }

    $parsedJson = json_decode($textOut, true);
    if (!is_array($parsedJson)) {
        throw new RuntimeException('gemini_bad_json');
    }

    return $parsedJson;
}

/**
 * Llamada multi-turno con herramienta de búsqueda de Google (Paso 2 respaldo),
 * SIN responseSchema para evitar incompatibilidades con grounding.
 *
 * @param array<int, array<string, mixed>> $contents
 * @return array{text: string, grounding_sources: array<int, array{titulo: string, url: string}>}
 */
function callGeminiWithSearch(
    string $systemInstruction,
    array $contents,
    float $temperature = 0.25
): array {
    $payload = [
        'systemInstruction' => [
            'parts' => [
                ['text' => $systemInstruction],
            ],
        ],
        'contents' => $contents,
        'tools' => [
            [
                'google_search' => new stdClass(),
            ],
        ],
        'generationConfig' => [
            'temperature' => $temperature,
            'maxOutputTokens' => 1800,
        ],
    ];

    $decoded = executeGeminiRequest($payload);
    $textOut = extractCandidateText($decoded);
    if ($textOut === '') {
        throw new RuntimeException('gemini_empty');
    }

    $groundingChunks = $decoded['candidates'][0]['groundingMetadata']['groundingChunks'] ?? [];
    $sources = [];
    $seenUrls = [];

    if (is_array($groundingChunks)) {
        foreach ($groundingChunks as $chunk) {
            if (!is_array($chunk) || !isset($chunk['web']) || !is_array($chunk['web'])) {
                continue;
            }
            $uri = trim((string) ($chunk['web']['uri'] ?? ''));
            $title = trim((string) ($chunk['web']['title'] ?? ''));
            if ($uri === '' || isset($seenUrls[$uri])) {
                continue;
            }
            if (!preg_match('#^https?://#i', $uri)) {
                continue;
            }
            $seenUrls[$uri] = true;
            $sources[] = [
                'titulo' => $title !== '' ? $title : $uri,
                'url' => $uri,
            ];
            if (count($sources) >= 6) {
                break;
            }
        }
    }

    return [
        'text' => $textOut,
        'grounding_sources' => $sources,
    ];
}

/**
 * Transcribe un audio enviado como inlineData respetando su idioma original.
 */
function callGeminiTranscribeAudio(string $audioBase64, string $audioMime, string $idiomaHint = 'auto'): string
{
    $hintTexto = match ($idiomaHint) {
        'maya' => 'El hablante probablemente habla en Maya yucateco (Maaya t\'aan) o Español.',
        'nahuatl' => 'El hablante probablemente habla en Náhuatl o Español.',
        'espanol' => 'El hablante probablemente habla en Español de México.',
        default => 'El hablante puede hablar en Español, Maya yucateco (Maaya t\'aan) o Náhuatl.',
    };

    $systemInstruction = 'Eres un transcriptor preciso. Transcribe únicamente las palabras habladas en el audio respetando exactamente su idioma original (Español, Maya o Náhuatl). NO traduzcas a otro idioma. No agregues explicaciones ni comillas.';
    $contents = [
        [
            'role' => 'user',
            'parts' => [
                [
                    'inlineData' => [
                        'mimeType' => $audioMime,
                        'data' => $audioBase64,
                    ],
                ],
                [
                    'text' => $hintTexto . ' Si no se distingue voz clara o el audio está en silencio, responde exactamente: [AUDIO_SIN_VOZ]',
                ],
            ],
        ],
    ];

    $payload = [
        'systemInstruction' => [
            'parts' => [
                ['text' => $systemInstruction],
            ],
        ],
        'contents' => $contents,
        'generationConfig' => [
            'temperature' => 0.1,
            'maxOutputTokens' => 512,
        ],
    ];

    $decoded = executeGeminiRequest($payload);
    return extractCandidateText($decoded);
}
