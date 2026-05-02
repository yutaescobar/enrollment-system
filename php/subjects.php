<?php


require_once 'db.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? $_POST['action'] ?? '';
$conn   = getConnection();


if ($action === 'list') {
    $result = $conn->query("
        SELECT s.id, s.code, s.name, s.day, s.time, s.faculty_id,
               f.name AS faculty_name
        FROM subjects s
        LEFT JOIN faculty f ON s.faculty_id = f.id
        ORDER BY s.id ASC
    ");
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }
    jsonResponse($rows);
}

if ($action === 'get') {
    $id = (int)($_GET['id'] ?? 0);
    $stmt = $conn->prepare("
        SELECT s.id, s.code, s.name, s.day, s.time, s.faculty_id,
               f.name AS faculty_name
        FROM subjects s
        LEFT JOIN faculty f ON s.faculty_id = f.id
        WHERE s.id = ?
    ");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $result = $stmt->get_result();
    jsonResponse($result->fetch_assoc() ?: []);
}


if ($action === 'add') {
    $code       = sanitize($conn, $_POST['code'] ?? '');
    $name       = sanitize($conn, $_POST['name'] ?? '');
    $day        = sanitize($conn, $_POST['day'] ?? '');
    $time       = sanitize($conn, $_POST['time'] ?? '');
    $faculty_id = (int)($_POST['faculty_id'] ?? 0);

    if (!$code || !$name || !$day || !$time) {
        jsonResponse(['success' => false, 'message' => 'Code, name, day, and time are required.']);
    }

  
    $check = $conn->prepare("SELECT id FROM subjects WHERE code = ?");
    $check->bind_param('s', $code);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        jsonResponse(['success' => false, 'message' => 'Subject code already exists.']);
    }

    $fid = $faculty_id ?: null;
    $stmt = $conn->prepare("INSERT INTO subjects (code, name, day, time, faculty_id) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param('ssssi', $code, $name, $day, $time, $fid);

    if ($stmt->execute()) {
        jsonResponse(['success' => true, 'id' => $conn->insert_id]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Database error.']);
    }
}


if ($action === 'update') {
    $id         = (int)($_POST['id'] ?? 0);
    $code       = sanitize($conn, $_POST['code'] ?? '');
    $name       = sanitize($conn, $_POST['name'] ?? '');
    $day        = sanitize($conn, $_POST['day'] ?? '');
    $time       = sanitize($conn, $_POST['time'] ?? '');
    $faculty_id = (int)($_POST['faculty_id'] ?? 0);

    if (!$id || !$code || !$name) {
        jsonResponse(['success' => false, 'message' => 'All fields are required.']);
    }

   
    $check = $conn->prepare("SELECT id FROM subjects WHERE code = ? AND id != ?");
    $check->bind_param('si', $code, $id);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        jsonResponse(['success' => false, 'message' => 'Subject code already used.']);
    }

    $fid = $faculty_id ?: null;
    $stmt = $conn->prepare("UPDATE subjects SET code=?, name=?, day=?, time=?, faculty_id=? WHERE id=?");
    $stmt->bind_param('ssssii', $code, $name, $day, $time, $fid, $id);

    if ($stmt->execute()) {
        jsonResponse(['success' => true]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Database error.']);
    }
}


if ($action === 'delete') {
    $id = (int)($_POST['id'] ?? 0);
    if (!$id) jsonResponse(['success' => false, 'message' => 'Invalid ID.']);

  
    $conn->query("DELETE FROM enrollments WHERE subject_id = $id");

    $stmt = $conn->prepare("DELETE FROM subjects WHERE id = ?");
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        jsonResponse(['success' => true]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Delete failed.']);
    }
}

$conn->close();
?>
