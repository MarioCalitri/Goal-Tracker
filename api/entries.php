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
        $stmt = $pdo->prepare(
            'SELECT id, weight, unit, DATE_FORMAT(logged_date, "%Y-%m-%d") AS logged_date, note
             FROM weight_entries WHERE user_id = :user_id
             ORDER BY logged_date DESC, id DESC'
        );
        $stmt->execute(['user_id' => $userId]);
        $entries = array_map(static function (array $row): array {
            return [
                'id' => (int)$row['id'],
                'weight' => (float)$row['weight'],
                'unit' => $row['unit'],
                'logged_date' => $row['logged_date'],
                'note' => $row['note'] ?? '',
            ];
        }, $stmt->fetchAll());
        echo json_encode(['entries' => $entries]);
        exit;
    }

    if ($method === 'POST') {
        $data = readJsonBody();
        $weight = $data['weight'] ?? null;
        $unit = $data['unit'] ?? 'lbs';
        $date = $data['logged_date'] ?? '';
        $note = trim((string)($data['note'] ?? ''));

        if (!is_numeric($weight) || (float)$weight <= 0 || (float)$weight > 1000) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight must be a number greater than 0 and no more than 1000.']);
            exit;
        }
        if (!in_array($unit, ['kg', 'lbs'], true)) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight unit must be kg or lbs.']);
            exit;
        }
        $dateObject = DateTime::createFromFormat('!Y-m-d', (string)$date);
        if (!$dateObject || $dateObject->format('Y-m-d') !== $date || $date > date('Y-m-d')) {
            http_response_code(422);
            echo json_encode(['error' => 'Enter a valid date that is not in the future.']);
            exit;
        }
        if (mb_strlen($note) > 1000) {
            http_response_code(422);
            echo json_encode(['error' => 'Note must be 1000 characters or fewer.']);
            exit;
        }

        $stmt = $pdo->prepare(
            'INSERT INTO weight_entries (user_id, weight, unit, logged_date, note)
             VALUES (:user_id, :weight, :unit, :logged_date, :note)'
        );
        $stmt->execute([
            'user_id' => $userId,
            'weight' => round((float)$weight, 2),
            'unit' => $unit,
            'logged_date' => $date,
            'note' => $note,
        ]);
        $entry = [
            'id' => (int)$pdo->lastInsertId(),
            'weight' => round((float)$weight, 2),
            'unit' => $unit,
            'logged_date' => $date,
            'note' => $note,
        ];
        http_response_code(201);
        echo json_encode(['message' => 'Weight entry created successfully.', 'entry' => $entry]);
        exit;
    }

    if ($method === 'DELETE') {
        $entryId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
        if (!$entryId || $entryId < 1) {
            http_response_code(422);
            echo json_encode(['error' => 'A valid entry ID is required.']);
            exit;
        }
        // Ownership is enforced in SQL; a user cannot delete another user's entry.
        $stmt = $pdo->prepare('DELETE FROM weight_entries WHERE id = :id AND user_id = :user_id');
        $stmt->execute(['id' => $entryId, 'user_id' => $userId]);
        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Weight entry was not found.']);
            exit;
        }
        echo json_encode(['message' => 'Weight entry deleted successfully.', 'id' => (int)$entryId]);
        exit;
    }

    sendMethodNotAllowed(['GET', 'POST', 'DELETE', 'OPTIONS']);
} catch (Throwable $error) {
    error_log('entries.php: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'A server error occurred while processing weight entries.']);
}
