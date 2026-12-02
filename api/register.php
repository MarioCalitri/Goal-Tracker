<?php
declare(strict_types=1);

require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/auth.php';
require_once __DIR__ . '/config/db.php';

header('Cache-Control: no-store');

// Send a JSON response and stop execution.
function registrationResponse(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendMethodNotAllowed(['POST']);
}

$data = readJsonBody();

$name = $data['name'] ?? '';
$email = $data['email'] ?? '';
$registrationPassword = $data['password'] ?? '';
$targetWeight = $data['target_weight'] ?? null;

// Validate account details before saving.
if (
    !is_string($name) ||
    !is_string($email) ||
    !is_string($registrationPassword)
) {
    registrationResponse(400, ['error' => 'Invalid registration details.']);
}

$name = trim($name);
$email = trim($email);

if ($name === '' || mb_strlen($name) > 100) {
    registrationResponse(400, [
        'error' => 'Enter a name of up to 100 characters.'
    ]);
}

if (
    strlen($email) > 254 ||
    !filter_var($email, FILTER_VALIDATE_EMAIL)
) {
    registrationResponse(400, ['error' => 'Enter a valid email address.']);
}

if (
    mb_strlen($registrationPassword) < 6 ||
    strlen($registrationPassword) > 72
) {
    registrationResponse(400, [
        'error' => 'Use at least 6 characters and no more than 72 bytes for the password.'
    ]);
}

// An optional target must fit the database's DECIMAL(7,2) column.
if ($targetWeight !== null) {
    if (
        (!is_int($targetWeight) && !is_float($targetWeight)) ||
        !is_finite((float) $targetWeight) ||
        $targetWeight < 1 ||
        $targetWeight > 99999.99
    ) {
        registrationResponse(400, ['error' => 'Enter a valid target weight.']);
    }

    $targetWeight = round((float) $targetWeight, 2);
}

try {
    startApiSession();
    $pdo = getPDO();

    // Store a password hash, never the original password.
    $statement = $pdo->prepare(
        'INSERT INTO users (name, email, password_hash, target_weight)
         VALUES (:name, :email, :password_hash, :target_weight)'
    );

    $statement->execute([
        'name' => $name,
        'email' => $email,
        'password_hash' => password_hash(
            $registrationPassword,
            PASSWORD_DEFAULT
        ),
        'target_weight' => $targetWeight,
    ]);

    $user = [
        'id' => (int) $pdo->lastInsertId(),
        'name' => $name,
        'email' => $email,
        'target_weight' => $targetWeight,
    ];

    // Match the session key required by the existing API.
    session_regenerate_id(true);
    $_SESSION['user_id'] = $user['id'];

    registrationResponse(201, [
        'message' => 'Registration successful.',
        'user' => $user,
    ]);
} catch (PDOException $error) {
    if ((int) ($error->errorInfo[1] ?? 0) === 1062) {
        registrationResponse(409, [
            'error' => 'This email is already registered.'
        ]);
    }

    error_log($error->getMessage());
    registrationResponse(500, ['error' => 'Could not create the account.']);
} catch (Throwable $error) {
    error_log($error->getMessage());
    registrationResponse(500, ['error' => 'Could not create the account.']);
}