<?php
/**
 * Camfox cPanel PHP Relay for Cloudflare Worker Proxy
 * Target: https://luma.6ickzone.workers.dev/
 * Includes 60-second file-based caching to minimize upstream worker calls.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => true, 'message' => 'Method not allowed.']);
    exit;
}

$WORKER_URL = 'https://luma.6ickzone.workers.dev/';
$CACHE_TTL = 60; // Seconds

$allowedParams = ['limit', 'offset', 'category', 'tag', 'primaryTag', 'modelsCountry', 'userId', 'search', 'source'];
$query = [];

foreach ($allowedParams as $key) {
    if (isset($_GET[$key]) && $_GET[$key] !== '') {
        $query[$key] = trim(strip_tags((string)$_GET[$key]));
    }
}

if (!isset($query['limit'])) {
    $query['limit'] = '30';
}

$targetUrl = $WORKER_URL . (!empty($query) ? '?' . http_build_query($query) : '');
$cacheKey = md5($targetUrl);
$cacheFile = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . "camfox_worker_{$cacheKey}.json";

if (file_exists($cacheFile) && (time() - filemtime($cacheFile)) < $CACHE_TTL) {
    header('X-Camfox-Cache: HIT');
    header('Cache-Control: public, max-age=60');
    readfile($cacheFile);
    exit;
}

$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => $targetUrl,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_HTTPHEADER => [
        'Accept: application/json',
        'User-Agent: CamfoxWorkerRelay/1.0'
    ],
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($response === false || $httpCode < 200 || $httpCode >= 300) {
    if (file_exists($cacheFile)) {
        header('X-Camfox-Cache: STALE');
        readfile($cacheFile);
        exit;
    }

    http_response_code(502);
    echo json_encode([
        'error' => true,
        'message' => 'Failed to reach Cloudflare Worker proxy.',
        'status' => $httpCode ?: 502,
        'detail' => $curlErr ?: null,
    ]);
    exit;
}

json_decode($response);
if (json_last_error() === JSON_ERROR_NONE) {
    @file_put_contents($cacheFile, $response, LOCK_EX);
}

header('X-Camfox-Cache: MISS');
header('Cache-Control: public, max-age=60');
echo $response;
