<?php
declare(strict_types=1);

require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/config/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendMethodNotAllowed(['POST']);
}

$data = readJsonBody();

$name = trim($data['name'] ?? '');
$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';
$targetWeight = isset($data['target_weight']) ? (float)$data['target_weight'] : null;

if (empty($name) || empty($email) || strlen($password) < 6) {
    http_response_code(400);
    echo json_encode(['error' => 'Please provide name, valid email, and a password with at least 6 characters.']);
    exit;
}

$pdo = getPDO();

// Check if email already exists
$stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
$stmt->execute([$email]);
if ($stmt->fetch()) {
    http_response_code(409);
    echo json_encode(['error' => 'An account with this email already exists.']);
    exit;
}

// Hash password and insert user
$hashedPassword = password_hash($password, PASSWORD_DEFAULT);
$stmt = $pdo->prepare('INSERT INTO users (name, email, password, target_weight) VALUES (?, ?, ?, ?)');
$stmt->execute([$name, $email, $hashedPassword, $targetWeight]);

$userId = (int)$pdo->lastInsertId();

// Start session & set user_id
startApiSession();
$_SESSION['user_id'] = $userId;

echo json_encode([
    'message' => 'Registration successful.',
    'user' => [
        'id' => $userId,
        'name' => $name,
        'email' => $email,
        'target_weight' => $targetWeight
    ]
]);