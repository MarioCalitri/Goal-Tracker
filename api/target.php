<?php
declare(strict_types=1);
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/config/auth.php';

$userId = requireUserId();
$pdo = getPDO();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        $stmt = $pdo->prepare('SELECT target_weight, target_unit FROM users WHERE id = :user_id LIMIT 1');
        $stmt->execute(['user_id' => $userId]);
        $user = $stmt->fetch();
        if (!$user) {
            http_response_code(404);
            echo json_encode(['error' => 'User account was not found.']);
            exit;
        }
        echo json_encode([
            'target_weight' => $user['target_weight'] !== null ? (float)$user['target_weight'] : null,
            'unit' => $user['target_unit'] ?: 'lbs',
        ]);
        exit;
    }

    if ($method === 'PUT') {
        $data = readJsonBody();
        $weight = $data['target_weight'] ?? null;
        $unit = $data['unit'] ?? 'lbs';
        if (!is_numeric($weight) || (float)$weight <= 0 || (float)$weight > 1000) {
            http_response_code(422);
            echo json_encode(['error' => 'Target weight must be a number greater than 0 and no more than 1000.']);
            exit;
        }
        if (!in_array($unit, ['kg', 'lbs'], true)) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight unit must be kg or lbs.']);
            exit;
        }
        $stmt = $pdo->prepare('UPDATE users SET target_weight = :target_weight, target_unit = :target_unit WHERE id = :user_id');
        $stmt->execute([
            'target_weight' => round((float)$weight, 2),
            'target_unit' => $unit,
            'user_id' => $userId,
        ]);
        echo json_encode([
            'message' => 'Target weight updated successfully.',
            'target_weight' => round((float)$weight, 2),
            'unit' => $unit,
        ]);
        exit;
    }

    sendMethodNotAllowed(['GET', 'PUT', 'OPTIONS']);
} catch (Throwable $error) {
    error_log('target.php: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'A server error occurred while processing the target weight.']);
}
