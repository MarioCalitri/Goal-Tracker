<?php
declare(strict_types=1);

function startApiSession(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_set_cookie_params([
            'httponly' => true,
            'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
            'samesite' => 'Lax',
            'path' => '/',
        ]);
        session_start();
    }
}

/**
 * Mario's login.php should set $_SESSION['user_id'] after successful login.
 * The nested user.id fallback is included for a common alternative session shape.
 */
function requireUserId(): int
{
    startApiSession();
    $id = $_SESSION['user_id'] ?? ($_SESSION['user']['id'] ?? null);
    if (!is_numeric($id) || (int)$id < 1) {
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required. Please log in.']);
        exit;
    }
    return (int)$id;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '', true);
    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['error' => 'Request body must contain valid JSON.']);
        exit;
    }
    return $data;
}

function sendMethodNotAllowed(array $allowed): void
{
    header('Allow: ' . implode(', ', $allowed));
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
    exit;
}
