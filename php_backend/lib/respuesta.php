<?php
declare(strict_types=1);

function jsonOk(array $data, int $ms, int $status = 200): never
{
    http_response_code($status);
    echo json_encode([
        'ok' => true,
        'data' => $data,
        'ms' => $ms,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonError(int $status, string $errorCode, string $mensaje): never
{
    http_response_code($status);
    echo json_encode([
        'ok' => false,
        'error' => $errorCode,
        'mensaje' => $mensaje,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function sanitizeText(string $input, int $maxLen = 1200): string
{
    $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', ' ', $input) ?? '';
    $clean = trim(preg_replace('/\s+/u', ' ', $clean) ?? '');
    if (mb_strlen($clean, 'UTF-8') > $maxLen) {
        $clean = mb_substr($clean, 0, $maxLen, 'UTF-8');
    }
    return $clean;
}

/**
 * Completa campos faltantes en la salida del modelo para garantizar
 * estructura segura y derivación cuando no haya confirmación oficial.
 */
function normalizeConsultaOutput(array $raw, string $idioma, bool $tieneFuentesReales): array
{
    $mensajeDerivacion = 'No fue posible confirmar todos los detalles con una fuente oficial registrada; te recomendamos verificar directamente en la ventanilla de tu plantel o en el portal oficial .gob.mx correspondiente.';

    $puedeConfirmar = isset($raw['puede_confirmar']) ? (bool) $raw['puede_confirmar'] : false;
    if (!$tieneFuentesReales) {
        $puedeConfirmar = false;
    }

    $resumen = isset($raw['resumen']) && is_string($raw['resumen']) && trim($raw['resumen']) !== ''
        ? trim($raw['resumen'])
        : $mensajeDerivacion;

    $pasos = [];
    if (isset($raw['pasos']) && is_array($raw['pasos'])) {
        foreach ($raw['pasos'] as $p) {
            if (is_string($p) && trim($p) !== '') {
                $pasos[] = trim($p);
            }
        }
    }
    if ($pasos === []) {
        $pasos = [$mensajeDerivacion];
    }

    $consejo = isset($raw['consejo_practico']) && is_string($raw['consejo_practico']) && trim($raw['consejo_practico']) !== ''
        ? trim($raw['consejo_practico'])
        : 'Revisa que tu nombre y apellidos coincidan exactamente entre tu acta de nacimiento y tu CURP, y nunca pagues a intermediarios.';

    $derivacion = isset($raw['derivacion']) && is_string($raw['derivacion']) && trim($raw['derivacion']) !== ''
        ? trim($raw['derivacion'])
        : ($puedeConfirmar ? '' : $mensajeDerivacion);

    $fuentesCitadas = [];
    if (isset($raw['fuentes_citadas']) && is_array($raw['fuentes_citadas'])) {
        foreach ($raw['fuentes_citadas'] as $f) {
            if (is_array($f) && !empty($f['titulo'])) {
                $fuentesCitadas[] = [
                    'titulo' => (string) $f['titulo'],
                    'url' => isset($f['url']) ? (string) $f['url'] : '',
                ];
            }
        }
    }

    $idiomaEstado = ($idioma === 'tseltal') ? 'en validación' : 'activo';

    return [
        'idioma' => $idioma,
        'idioma_estado' => $idiomaEstado,
        'puede_confirmar' => $puedeConfirmar,
        'resumen' => $resumen,
        'pasos' => $pasos,
        'consejo_practico' => $consejo,
        'derivacion' => $derivacion,
        'fuentes_citadas' => $fuentesCitadas,
    ];
}
