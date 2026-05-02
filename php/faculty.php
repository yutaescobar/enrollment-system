<?php


require_once 'db.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? $_POST['action'] ?? '';
$conn   = getConnection();


if ($action === 'list') {
    $result = $conn->query("SELECT id, name, email, department FROM faculty ORDER BY name ASC");
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }
    jsonResponse($rows);
}


if ($action === 'get') {
    $id = (int)($_GET['id'] ?? 0);
    $stmt = $conn->prepare("SELECT id, name, email, department FROM faculty WHERE id = ?");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $result = $stmt->get_result();
    jsonResponse($result->fetch_assoc() ?: []);
}


if ($action === 'add') {
    $name  = sanitize($conn, $_POST['name'] ?? '');
    $email = sanitize($conn, $_POST['email'] ?? '');
    $dept  = sanitize($conn, $_POST['department'] ?? '');

    if (!$name || !$email) {
        jsonResponse(['success' => false, 'message' => 'Name and email are required.']);
    }

   
    $check = $conn->prepare("SELECT id FROM faculty WHERE email = ?");
    $check->bind_param('s', $email);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        jsonResponse(['success' => false, 'message' => 'Email already exists.']);
    }

    $stmt = $conn->prepare("INSERT INTO faculty (name, email, department) VALUES (?, ?, ?)");
    $stmt->bind_param('sss', $name, $email, $dept);

    if ($stmt->execute()) {
        jsonResponse(['success' => true, 'id' => $conn->insert_id]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Database error.']);
    }
}


if ($action === 'update') {
    $id    = (int)($_POST['id'] ?? 0);
    $name  = sanitize($conn, $_POST['name'] ?? '');
    $email = sanitize($conn, $_POST['email'] ?? '');
    $dept  = sanitize($conn, $_POST['department'] ?? '');

    if (!$id || !$name || !$email) {
        jsonResponse(['success' => false, 'message' => 'All fields are required.']);
    }

   
    $check = $conn->prepare("SELECT id FROM faculty WHERE email = ? AND id != ?");
    $check->bind_param('si', $email, $id);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        jsonResponse(['success' => false, 'message' => 'Email already used by another faculty.']);
    }

    $stmt = $conn->prepare("UPDATE faculty SET name=?, email=?, department=? WHERE id=?");
    $stmt->bind_param('sssi', $name, $email, $dept, $id);

    if ($stmt->execute()) {
        jsonResponse(['success' => true]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Database error.']);
    }
}


if ($action === 'delete') {
    $id = (int)($_POST['id'] ?? 0);
    if (!$id) jsonResponse(['success' => false, 'message' => 'Invalid ID.']);

    $stmt = $conn->prepare("DELETE FROM faculty WHERE id = ?");
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        jsonResponse(['success' => true]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Delete failed.']);
    }
}

$conn->close();
?>
