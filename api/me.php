<?php
declare(strict_types=1);

require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/auth.php';
require_once __DIR__ . '/config/db.php';

header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendMethodNotAllowed(['GET']);
}

$userId = requireUserId();

try {
    $pdo = getPDO();

    // Read the authenticated account without exposing its password hash.
    $statement = $pdo->prepare(
        'SELECT id, name, email, target_weight, target_unit
         FROM users
         WHERE id = :id'
    );

    $statement->execute(['id' => $userId]);
    $account = $statement->fetch();
    $statement->closeCursor();

    if (!$account) {
        // Clear stale authentication if the account no longer exists.
        unset($_SESSION['user_id'], $_SESSION['user']);

        http_response_code(401);
        echo json_encode(['error' => 'Please log in again.']);
        exit;
    }

    echo json_encode([
        'user' => [
            'id' => (int) $account['id'],
            'name' => $account['name'],
            'email' => $account['email'],
            'target_weight' => $account['target_weight'] === null
                ? null
                : (float) $account['target_weight'],
            'target_unit' => $account['target_unit'],
        ],
    ]);
} catch (Throwable $error) {
    error_log($error->getMessage());

    http_response_code(500);
    echo json_encode([
        'error' => 'Could not load your account. Please try again.',
    ]);
}
