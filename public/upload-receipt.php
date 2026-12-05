<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

if (!isset($_FILES['receipt']) || !is_uploaded_file($_FILES['receipt']['tmp_name'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'No receipt file uploaded']);
    exit;
}

$file = $_FILES['receipt'];
if (!empty($file['error']) || $file['size'] > 8 * 1024 * 1024) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid or oversized receipt']);
    exit;
}

$allowed = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
];
$mime = function_exists('mime_content_type')
    ? mime_content_type($file['tmp_name'])
    : ($file['type'] ?? '');
if (!isset($allowed[$mime])) {
    http_response_code(415);
    echo json_encode(['ok' => false, 'error' => 'Unsupported receipt type']);
    exit;
}

$directory = __DIR__ . '/uploads/receipts';
if (!is_dir($directory) && !mkdir($directory, 0755, true)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not create upload directory']);
    exit;
}
@chmod($directory, 0755);

$indexFile = $directory . '/index.html';
if (!file_exists($indexFile)) {
    @file_put_contents($indexFile, '');
}

$filename = 'receipt_' . time() . '_' . bin2hex(random_bytes(8)) . '.' . $allowed[$mime];
$destination = $directory . '/' . $filename;
if (!move_uploaded_file($file['tmp_name'], $destination)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not save receipt']);
    exit;
}

echo json_encode([
    'ok' => true,
    'url' => 'https://smartvisionai.site/uploads/receipts/' . rawurlencode($filename),
]);
