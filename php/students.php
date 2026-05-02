<?php


require_once 'db.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? $_POST['action'] ?? '';
$conn   = getConnection();


if ($action === 'list') {
    $result = $conn->query("SELECT id, name, email, course, photo FROM students ORDER BY id ASC");
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }
    jsonResponse($rows);
}


if ($action === 'get') {
    $id = (int)($_GET['id'] ?? 0);
    $stmt = $conn->prepare("SELECT id, name, email, course, photo FROM students WHERE id = ?");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    jsonResponse($row ?: []);
}


if ($action === 'add') {
    $name   = sanitize($conn, $_POST['name'] ?? '');
    $email  = sanitize($conn, $_POST['email'] ?? '');
    $course = sanitize($conn, $_POST['course'] ?? '');

    if (!$name || !$email || !$course) {
        jsonResponse(['success' => false, 'message' => 'All fields are required.']);
    }

    
    $check = $conn->prepare("SELECT id FROM students WHERE email = ?");
    $check->bind_param('s', $email);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        jsonResponse(['success' => false, 'message' => 'Email already exists.']);
    }


    $photo = '';
    if (!empty($_FILES['photo']['name'])) {
        $photo = handlePhotoUpload($_FILES['photo']);
        if (!$photo) jsonResponse(['success' => false, 'message' => 'Failed to upload photo.']);
    }

    $stmt = $conn->prepare("INSERT INTO students (name, email, course, photo) VALUES (?, ?, ?, ?)");
    $stmt->bind_param('ssss', $name, $email, $course, $photo);

    if ($stmt->execute()) {
        jsonResponse(['success' => true, 'id' => $conn->insert_id]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Database error.']);
    }
}


if ($action === 'update') {
    $id     = (int)($_POST['id'] ?? 0);
    $name   = sanitize($conn, $_POST['name'] ?? '');
    $email  = sanitize($conn, $_POST['email'] ?? '');
    $course = sanitize($conn, $_POST['course'] ?? '');

    if (!$id || !$name || !$email || !$course) {
        jsonResponse(['success' => false, 'message' => 'All fields are required.']);
    }

    
    $check = $conn->prepare("SELECT id FROM students WHERE email = ? AND id != ?");
    $check->bind_param('si', $email, $id);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        jsonResponse(['success' => false, 'message' => 'Email already used by another student.']);
    }

    
    if (!empty($_FILES['photo']['name'])) {
        $photo = handlePhotoUpload($_FILES['photo']);
        if ($photo) {
            $stmt = $conn->prepare("UPDATE students SET name=?, email=?, course=?, photo=? WHERE id=?");
            $stmt->bind_param('ssssi', $name, $email, $course, $photo, $id);
        }
    } else {
        $stmt = $conn->prepare("UPDATE students SET name=?, email=?, course=? WHERE id=?");
        $stmt->bind_param('sssi', $name, $email, $course, $id);
    }

    if ($stmt->execute()) {
        jsonResponse(['success' => true]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Database error.']);
    }
}


if ($action === 'delete') {
    $id = (int)($_POST['id'] ?? 0);
    if (!$id) jsonResponse(['success' => false, 'message' => 'Invalid ID.']);


    $conn->query("DELETE FROM enrollments WHERE student_id = $id");

    $stmt = $conn->prepare("DELETE FROM students WHERE id = ?");
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        jsonResponse(['success' => true]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Delete failed.']);
    }
}


function handlePhotoUpload($file) {
    $uploadDir = '../uploads/';
    if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);

    $allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!in_array($file['type'], $allowed)) return false;
    if ($file['size'] > 5 * 1024 * 1024) return false; 

    $ext      = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = uniqid('student_') . '.' . $ext;
    $target   = $uploadDir . $filename;

    if (move_uploaded_file($file['tmp_name'], $target)) {
        return $filename;
    }
    return false;
}

$conn->close();
?>
