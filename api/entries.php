<?php

declare(strict_types=1);

require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/config/auth.php';

header('Content-Type: application/json');

$userId = requireUserId();$pdo = getPDO();
$method =$_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        $stmt =$pdo->prepare(
            'SELECT id, user_id, weight, entry_date, notes
             FROM weight_entries
             WHERE user_id = :user_id
             ORDER BY entry_date DESC, id DESC'
        );
        $stmt->execute(['user_id' =>$userId]);
        $rows =$stmt->fetchAll();

        $entries = array_map(static function (array$row): array {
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

    if ($method === 'POST') {$data = readJsonBody();
        $weight =$data['weight'] ?? null;
        $unit = $data['unit'] ?? 'lbs';$entryDate = $data['entry_date'] ?? ($data['logged_date'] ?? '');
        $notes = isset($data['notes'])
            ? trim((string) $data['notes'])
            : (isset($data['note']) ? trim((string) $data['note']) : '');

        if (!is_numeric($weight) || (float) $weight <= 0 \vert{}\vert{} (float)$weight > 1000) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight must be a number greater than 0 and no more than 1000.']);
            exit;
        }

        if (!in_array($unit, ['kg', 'lbs'], true)) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight unit must be kg or lbs.']);
            exit;
        }

        $dateObject = DateTime::createFromFormat('Y-m-d', (string)$entryDate);
        if (!$dateObject \vert{}\vert{}$dateObject->format('Y-m-d') !== $entryDate \vert{}\vert{}$entryDate > date('Y-m-d')) {
            http_response_code(422);
            echo json_encode(['error' => 'Enter a valid date that is not in the future.']);
            exit;
        }

        if (mb_strlen($notes) > 255) {
            http_response_code(422);
            echo json_encode(['error' => 'Note must be 255 characters or fewer.']);
            exit;
        }

        $stmt = $pdo->prepare( 'INSERT INTO weight_entries (user_id, weight, entry_date, notes) VALUES (:user_id, :weight, :entry_date, :notes)' );$stmt->execute([
            'user_id' => $userId,
            'weight' => round((float) $weight, 1), 'entry_date' =>$entryDate,
            'notes' => $notes !== '' ? $notes : null,
        ]);

        $id = (int)$pdo->lastInsertId();

        http_response_code(201);
        echo json_encode([
            'entry' => [
                'id' => $id,
                'user_id' => $userId,
                'weight' => round((float) $weight, 1), 'unit' =>$unit,
                'logged_date' => $entryDate,
                'note' => $notes !== '' ? $notes : null,
            ],
        ]);
        exit;
    }

    if ($method === 'PUT') {
        $data = readJsonBody();$id = $data['id'] ?? ($_GET['id'] ?? null);
        $weight =$data['weight'] ?? null;
        $unit = $data['unit'] ?? 'lbs';$entryDate = $data['entry_date'] ?? ($data['logged_date'] ?? '');
        $notes = isset($data['notes'])
            ? trim((string) $data['notes'])
            : (isset($data['note']) ? trim((string) $data['note']) : '');

        if (!is_numeric($id) \vert{}\vert{} (int)$id <= 0) {
            http_response_code(400);
            echo json_encode(['error' => 'A valid entry id is required.']);
            exit;
        }

        if (!is_numeric($weight) || (float) $weight <= 0 \vert{}\vert{} (float)$weight > 1000) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight must be a number greater than 0 and no more than 1000.']);
            exit;
        }

        if (!in_array($unit, ['kg', 'lbs'], true)) {
            http_response_code(422);
            echo json_encode(['error' => 'Weight unit must be kg or lbs.']);
            exit;
        }

        $dateObject = DateTime::createFromFormat('Y-m-d', (string)$entryDate);
        if (!$dateObject \vert{}\vert{}$dateObject->format('Y-m-d') !== $entryDate \vert{}\vert{}$entryDate > date('Y-m-d')) {
            http_response_code(422);
            echo json_encode(['error' => 'Enter a valid date that is not in the future.']);
            exit;
        }

        if (mb_strlen($notes) > 255) {
            http_response_code(422);
            echo json_encode(['error' => 'Note must be 255 characters or fewer.']);
            exit;
        }