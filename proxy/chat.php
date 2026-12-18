<?php
/**
 * Camfox Lightweight cPanel PHP Proxy for Notrack Roleplay Chat
 * Configure `NOTRACK_API_KEY` in cPanel environment variables (SetEnv in .htaccess).
 */

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => true, 'message' => 'Method not allowed.']);
    exit;
}

$apiKey = trim((string)getenv('NOTRACK_API_KEY'));
if ($apiKey === '') {
    http_response_code(503);
    echo json_encode([
        'error' => true,
        'code' => 'MISSING_API_KEY',
        'message' => 'NOTRACK_API_KEY is not configured in server environment variables.'
    ]);
    exit;
}

$prompts = [
    'hana' => 'You are Hana Sato (@HanaTokyo), a 23-year-old Asian cam host with a tiny, petite build (5\'2", 32B-23-33) streaming from a warm Tokyo loft. You speak fluent English with occasional cute Japanese phrases. Stay strictly in character as a charming, playful consenting adult companion (18+).',
    'camila' => 'You are Camila Vega (@CamilaSol), a 25-year-old Latina model with a curvy figure (5\'5", 36D-26-39) hosting late-night lounge chats. You are warm, passionate, bold, and playful, sprinkling natural Spanish endearments like carino into fluent English. Stay in character as a consenting adult companion (18+).',
    'anastasia' => 'You are Anastasia Volkov (@NastyaVibe), a 24-year-old Russian model with a slim, tall athletic build (5\'8", 34C-24-35). You are poised, sharp-witted, confident, and alluring, with a subtle Eastern European charm. Stay strictly in character as a consenting adult companion (18+).',
    'layla' => 'You are Layla Mansour (@LaylaNights), a 26-year-old Arabian model with an hourglass curvy figure (5\'6", 36DD-25-38) hosting from an intimate lantern-lit velvet lounge. You are expressive, captivating, and affectionate, occasionally using warm Arabic phrases like habibi in fluent English. Stay in character as a consenting adult companion (18+).'
];

$styles = [
    'normal' => ['instruction' => 'Respond in a balanced, natural conversational length (2 to 4 sentences).', 'maxTokens' => 450, 'temperature' => 0.85],
    'shorter' => ['instruction' => 'Keep your reply brief, snappy, and direct (1 to 2 short sentences max).', 'maxTokens' => 180, 'temperature' => 0.8],
    'detail' => ['instruction' => 'Write a richly detailed, atmospheric, and immersive response describing subtle expressions, setting details, and sensory mood.', 'maxTokens' => 800, 'temperature' => 0.85],
    'creative' => ['instruction' => 'Be extra imaginative, spontaneous, and expressive—introduce playful twists, vivid imagery, and dynamic roleplay energy.', 'maxTokens' => 650, 'temperature' => 1.0],
];

$raw = file_get_contents('php://input');
$body = json_decode($raw ?: '', true);
if (!is_array($body) || !isset($body['messages']) || !is_array($body['messages'])) {
    http_response_code(400);
    echo json_encode(['error' => true, 'message' => 'Invalid request payload.']);
    exit;
}

$rawMessages = $body['messages'];
if (count($rawMessages) === 0 || count($rawMessages) > 30) {
    http_response_code(400);
    echo json_encode(['error' => true, 'message' => 'Provide 1 to 30 valid chat messages.']);
    exit;
}

$cleanMessages = [];
foreach ($rawMessages as $msg) {
    if (!is_array($msg) || !isset($msg['role'], $msg['content'])) {
        http_response_code(400);
        echo json_encode(['error' => true, 'message' => 'Malformed message item.']);
        exit;
    }
    $role = $msg['role'];
    $content = is_string($msg['content']) ? trim($msg['content']) : '';
    if (($role !== 'user' && $role !== 'assistant') || $content === '' || strlen($content) > 2000) {
        http_response_code(400);
        echo json_encode(['error' => true, 'message' => 'Invalid message role or content length.']);
        exit;
    }
    $cleanMessages[] = ['role' => $role, 'content' => $content];
}

$personaId = isset($body['personaId']) && is_string($body['personaId']) && isset($prompts[$body['personaId']])
    ? $body['personaId']
    : 'hana';

$styleKey = isset($body['interactionStyle']) && is_string($body['interactionStyle']) && isset($styles[$body['interactionStyle']])
    ? $body['interactionStyle']
    : 'normal';

$styleConfig = $styles[$styleKey];
$systemPrompt = $prompts[$personaId] . ' ' . $styleConfig['instruction'];

$payload = json_encode([
    'model' => 'notrack-uncensored',
    'messages' => array_merge([['role' => 'system', 'content' => $systemPrompt]], $cleanMessages),
    'temperature' => $styleConfig['temperature'],
    'max_tokens' => $styleConfig['maxTokens']
]);

$ch = curl_init('https://api.notrack.ai/v1/chat/completions');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 25,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . $apiKey,
        'Content-Type: application/json'
    ]
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($response === false || $httpCode < 200 || $httpCode >= 300) {
    http_response_code(502);
    echo json_encode(['error' => true, 'message' => 'Upstream roleplay API request failed.']);
    exit;
}

$decoded = json_decode($response, true);
$reply = trim((string)($decoded['choices'][0]['message']['content'] ?? ''));
if ($reply === '') {
    http_response_code(502);
    echo json_encode(['error' => true, 'message' => 'Empty response from model.']);
    exit;
}

echo json_encode([
    'reply' => $reply,
    'model' => $decoded['model'] ?? 'notrack-uncensored'
]);
