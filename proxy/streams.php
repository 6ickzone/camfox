<?php
/**
 * Camfox Lightweight Anti-CORS Proxy for cPanel / Cloud Hosting
 * Features: cURL relay + 60-second file-based cache (no VPS/PM2 required).
 *
 * Usage:
 * 1. Upload `proxy/streams.php` to `public_html/proxy/streams.php`.
 * 2. In `src/config/appConfig.js`, set `PROXY_API_URL` to `/proxy/streams.php`
 *    and set `USE_MOCK_DATA` to `false`.
 * 3. Optional temporary test before affiliate approval: pass `?source=public`
 *    to query Stripchat's public front feed (note: cloud IPs may still hit
 *    Cloudflare rate limits until your official go.stripchat.com API feed is approved).
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$usePublicFront = isset($_GET['source']) && $_GET['source'] === 'public';
$UPSTREAM_URL = $usePublicFront
    ? 'https://stripchat.com/api/front/models'
    : 'https://go.stripchat.com/api/models';
$CACHE_TTL = 60; // Seconds

// Sanitize allowed query parameters forwarded upstream
$allowedParams = ['limit', 'offset', 'category', 'tag', 'primaryTag', 'modelsCountry', 'userId'];
$query = [];

foreach ($allowedParams as $key) {
    if (isset($_GET[$key]) && $_GET[$key] !== '') {
        $query[$key] = trim(strip_tags((string)$_GET[$key]));
    }
}

if ($usePublicFront && isset($query['category']) && !isset($query['primaryTag'])) {
    $query['primaryTag'] = $query['category'];
    unset($query['category']);
}

if (!isset($query['limit'])) {
    $query['limit'] = '30';
}

$targetUrl = $UPSTREAM_URL . (!empty($query) ? '?' . http_build_query($query) : '');
$cacheKey = md5($targetUrl);
$cacheFile = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . "camfox_streams_{$cacheKey}.json";

// Serve cached JSON if still fresh (< 60s)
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
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_HTTPHEADER => [
        'Accept: application/json',
        'User-Agent: Mozilla/5.0 (compatible; CamfoxAggregator/1.0)'
    ],
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($response === false || $httpCode < 200 || $httpCode >= 300) {
    // Fallback to stale cache if upstream is temporarily unreachable
    if (file_exists($cacheFile)) {
        header('X-Camfox-Cache: STALE');
        readfile($cacheFile);
        exit;
    }

    http_response_code(502);
    echo json_encode([
        'error' => true,
        'message' => 'Failed to fetch live stream data from upstream Stripchat API.',
        'status' => $httpCode ?: 502,
        'detail' => $curlErr ?: null,
    ]);
    exit;
}

// Validate JSON before writing cache
json_decode($response);
if (json_last_error() === JSON_ERROR_NONE) {
    @file_put_contents($cacheFile, $response, LOCK_EX);
}

header('X-Camfox-Cache: MISS');
header('Cache-Control: public, max-age=60');
echo $response;
