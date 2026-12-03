<?php

declare(strict_types=1);

require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/config/auth.php';

header('Content-Type: application/json');

$userId = requireUserId();
$pdo = getPDO();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        $stmt = $pdo->prepare(
            'SELECT id, user_id, weight, entry_date, notes
             FROM weight_entries
             WHERE user_id = :user_id
             ORDER BY entry_date DESC, id DESC'
        );
        $stmt->execute(['user_id' => $userId]);
        $rows = $stmt->fetchAll();

        $entries = array_map(static function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'user_id' => (int) $row['user_id'],
                'weight' => (float) $row['weight'],
                'unit' => 'lbs',
                'logged_date' => $row['entry_date'],
                'note' => $row['notes'],
            ];
        }, $rows);

        echo json_encode(['entries' => $entries]);
        exit;
    }

    if ($method === 'POST') {
        $data = readJsonBody();
        $weight = $data['weight'] ?? null;
        $entryDate = $data['entry_date'] ?? ($data['logged_date'] ?? '');
        $notes = isset($data['notes'])
            ? trim((string) $data['notes'])
            : (isset($data['note']) ? trim((string) $data['note']) : '');

        if (!is_numeric($weight) || (float) $weight <= 0 || (float) $weight > 1000) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight must be a number greater than 0 and no more than 1000.']);
            exit;
        }

        $dateObject = DateTime::createFromFormat('Y-m-d', (string) $entryDate);
        if (!$dateObject || $dateObject->format('Y-m-d') !== $entryDate || $entryDate > date('Y-m-d')) {
            http_response_code(422);
            echo json_encode(['error' => 'Enter a valid date that is not in the future.']);
            exit;
        }

        if (mb_strlen($notes) > 255) {
            http_response_code(422);
            echo json_encode(['error' => 'Note must be 255 characters or fewer.']);
            exit;
        }

        $roundedWeight = round((float) $weight, 1);

        $stmt = $pdo->prepare(
            'INSERT INTO weight_entries (user_id, weight, entry_date, notes)
             VALUES (:user_id, :weight, :entry_date, :notes)'
        );
        $stmt->execute([
            'user_id' => $userId,
            'weight' => $roundedWeight,
            'entry_date' => $entryDate,
            'notes' => $notes !== '' ? $notes : null,
        ]);

        $id = (int) $pdo->lastInsertId();

        http_response_code(201);
        echo json_encode([
            'entry' => [
                'id' => $id,
                'user_id' => $userId,
                'weight' => $roundedWeight,
                'unit' => 'lbs',
                'logged_date' => $entryDate,
                'note' => $notes !== '' ? $notes : null,
            ],
        ]);
        exit;
    }

    if ($method === 'PUT') {
        $data = readJsonBody();
        $id = $data['id'] ?? ($_GET['id'] ?? null);
        $weight = $data['weight'] ?? null;
        $entryDate = $data['entry_date'] ?? ($data['logged_date'] ?? '');
        $notes = isset($data['notes'])
            ? trim((string) $data['notes'])
            : (isset($data['note']) ? trim((string) $data['note']) : '');

        if (!is_numeric($id) || (int) $id <= 0) {
            http_response_code(400);
            echo json_encode(['error' => 'A valid entry id is required.']);
            exit;
        }

        if (!is_numeric($weight) || (float) $weight <= 0 || (float) $weight > 1000) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight must be a number greater than 0 and no more than 1000.']);
            exit;
        }

        $dateObject = DateTime::createFromFormat('Y-m-d', (string) $entryDate);
        if (!$dateObject || $dateObject->format('Y-m-d') !== $entryDate || $entryDate > date('Y-m-d')) {
            http_response_code(422);
            echo json_encode(['error' => 'Enter a valid date that is not in the future.']);
            exit;
        }

        if (mb_strlen($notes) > 255) {
            http_response_code(422);
            echo json_encode(['error' => 'Note must be 255 characters or fewer.']);
            exit;
        }

        $entryId = (int) $id;
        $roundedWeight = round((float) $weight, 1);

        $stmt = $pdo->prepare(
            'UPDATE weight_entries
             SET weight = :weight, entry_date = :entry_date, notes = :notes
             WHERE id = :id AND user_id = :user_id'
        );
        $stmt->execute([
            'weight' => $roundedWeight,
            'entry_date' => $entryDate,
            'notes' => $notes !== '' ? $notes : null,
            'id' => $entryId,
            'user_id' => $userId,
        ]);

        if ($stmt->rowCount() === 0) {
            $check = $pdo->prepare('SELECT id FROM weight_entries WHERE id = :id AND user_id = :user_id LIMIT 1');
            $check->execute(['id' => $entryId, 'user_id' => $userId]);
            if (!$check->fetch()) {
                http_response_code(404);
                echo json_encode(['error' => 'Weight entry not found.']);
                exit;
            }
        }

        echo json_encode([
            'message' => 'Weight entry updated successfully.',
            'entry' => [
                'id' => $entryId,
                'user_id' => $userId,
                'weight' => $roundedWeight,
                'unit' => 'lbs',
                'logged_date' => $entryDate,
                'note' => $notes !== '' ? $notes : null,
            ],
        ]);
        exit;
    }

    if ($method === 'DELETE') {
        $id = $_GET['id'] ?? null;
        if ($id === null) {
            $data = readJsonBody();
            $id = $data['id'] ?? null;
        }

        if (!is_numeric($id) || (int) $id <= 0) {
            http_response_code(400);
            echo json_encode(['error' => 'A valid entry id is required.']);
            exit;
        }

        $entryId = (int) $id;

        $stmt = $pdo->prepare('DELETE FROM weight_entries WHERE id = :id AND user_id = :user_id');
        $stmt->execute([
            'id' => $entryId,
            'user_id' => $userId,
        ]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Weight entry not found.']);
            exit;
        }

        echo json_encode([
            'message' => 'Weight entry deleted successfully.',
            'id' => $entryId,
        ]);
        exit;
    }

    sendMethodNotAllowed(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}