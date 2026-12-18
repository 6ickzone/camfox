<?php
/**
 * Camfox cPanel PHP Relay for Worker /video + Luma Eporner v2 Upstream Feed
 * Checks https://luma.6ickzone.workers.dev/video for JSON first,
 * then falls back to Luma's upstream Eporner v2 JSON API with 60s file cache.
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

$allowedOrders = ['latest', 'most-popular', 'top-rated', 'top-weekly', 'top-monthly'];
$rawSearch = isset($_GET['search']) ? trim(strip_tags((string)$_GET['search'])) : '';
$rawTag = isset($_GET['tag']) ? trim(strip_tags((string)$_GET['tag'])) : '';
$query = $rawSearch !== '' ? $rawSearch : ($rawTag !== '' ? $rawTag : 'all');

$rawOrder = isset($_GET['order']) ? trim(strip_tags((string)$_GET['order'])) : 'latest';
$order = in_array($rawOrder, $allowedOrders, true) ? $rawOrder : 'latest';

$page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
$limit = isset($_GET['limit']) ? min(40, max(1, (int)$_GET['limit'])) : 20;

$CACHE_TTL = 60;
$cacheKey = md5("{$query}|{$order}|{$page}|{$limit}");
$cacheFile = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . "camfox_video_{$cacheKey}.json";

if (file_exists($cacheFile) && (time() - filemtime($cacheFile)) < $CACHE_TTL) {
    header('X-Camfox-Cache: HIT');
    header('Cache-Control: public, max-age=60');
    readfile($cacheFile);
    exit;
}

// 1. Check Worker /video if it serves JSON
$workerUrl = 'https://luma.6ickzone.workers.dev/video?' . http_build_query([
    'query' => $query,
    'order' => $order,
    'page' => $page,
    'limit' => $limit,
]);

$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => $workerUrl,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_TIMEOUT => 5,
    CURLOPT_HTTPHEADER => ['Accept: application/json'],
]);
$workerBody = curl_exec($ch);
$workerCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$workerType = (string)curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
curl_close($ch);

if ($workerBody !== false && $workerCode >= 200 && $workerCode < 300 && stripos($workerType, 'application/json') !== false) {
    json_decode($workerBody);
    if (json_last_error() === JSON_ERROR_NONE) {
        @file_put_contents($cacheFile, $workerBody, LOCK_EX);
        header('X-Camfox-Cache: MISS');
        header('Cache-Control: public, max-age=60');
        echo $workerBody;
        exit;
    }
}

// 2. Fallback to Luma's upstream Eporner v2 JSON API
$upstreamUrl = 'https://www.eporner.com/api/v2/video/search/?' . http_build_query([
    'query' => $query,
    'per_page' => $limit,
    'page' => $page,
    'thumbsize' => 'big',
    'order' => $order,
    'gay' => '0',
    'lq' => '1',
    'format' => 'json',
]);

$ch2 = curl_init();
curl_setopt_array($ch2, [
    CURLOPT_URL => $upstreamUrl,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_TIMEOUT => 12,
    CURLOPT_HTTPHEADER => ['Accept: application/json'],
]);
$response = curl_exec($ch2);
$httpCode = curl_getinfo($ch2, CURLINFO_HTTP_CODE);
curl_close($ch2);

if ($response === false || $httpCode < 200 || $httpCode >= 300) {
    if (file_exists($cacheFile)) {
        header('X-Camfox-Cache: STALE');
        readfile($cacheFile);
        exit;
    }
    http_response_code(502);
    echo json_encode(['error' => true, 'message' => 'Failed to load video feed.', 'status' => $httpCode ?: 502]);
    exit;
}

json_decode($response);
if (json_last_error() === JSON_ERROR_NONE) {
    @file_put_contents($cacheFile, $response, LOCK_EX);
}

header('X-Camfox-Cache: MISS');
header('Cache-Control: public, max-age=60');
echo $response;
