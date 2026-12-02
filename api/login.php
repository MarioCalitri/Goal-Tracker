<?php
declare(strict_types=1);

require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/auth.php';
require_once __DIR__ . '/config/db.php';

header('Cache-Control: no-store');

// Return JSON using the format expected by Angular.
function loginResponse(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendMethodNotAllowed(['POST']);
}

$data = readJsonBody();

$email = $data['email'] ?? '';
$loginPassword = $data['password'] ?? '';

if (!is_string($email) || !is_string($loginPassword)) {
    loginResponse(400, ['error' => 'Invalid login details.']);
}

$email = trim($email);

if (
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    $loginPassword === ''
) {
    loginResponse(400, ['error' => 'Enter your email and password.']);
}

try {
    startApiSession();
    $pdo = getPDO();

    // Find the account using a prepared statement.
    $statement = $pdo->prepare(
        'SELECT id, name, email, password_hash, target_weight
         FROM users
         WHERE email = :email'
    );

    $statement->execute(['email' => $email]);
    $account = $statement->fetch();
    $statement->closeCursor();

    if (
        !$account ||
        !password_verify($loginPassword, $account['password_hash'])
    ) {
        loginResponse(401, [
            'error' => 'Incorrect email or password.'
        ]);
    }

    // Return public account details without the password hash.
    $user = [
        'id' => (int) $account['id'],
        'name' => $account['name'],
        'email' => $account['email'],
        'target_weight' => $account['target_weight'] === null
            ? null
            : (float) $account['target_weight'],
    ];

    session_regenerate_id(true);
    $_SESSION['user_id'] = $user['id'];

    loginResponse(200, [
        'message' => 'Login successful.',
        'user' => $user,
    ]);
} catch (Throwable $error) {
    error_log($error->getMessage());

    loginResponse(500, [
        'error' => 'Could not log in. Please try again.'
    ]);
}