<?php

require_once 'db.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? $_POST['action'] ?? '';
$conn   = getConnection();


if ($action === 'list') {
    $result = $conn->query("
        SELECT e.id,
               st.name  AS student_name,
               st.course,
               sub.code AS subject_code,
               sub.name AS subject_name,
               sub.day,
               sub.time,
               f.name   AS faculty_name
        FROM enrollments e
        JOIN students  st  ON e.student_id = st.id
        JOIN subjects  sub ON e.subject_id = sub.id
        LEFT JOIN faculty f ON sub.faculty_id = f.id
        ORDER BY e.id ASC
    ");
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }
    jsonResponse($rows);
}


if ($action === 'byStudent') {
    $student_id = (int)($_GET['student_id'] ?? 0);
    $stmt = $conn->prepare("
        SELECT sub.id, sub.code, sub.name, sub.day, sub.time,
               f.name AS faculty_name
        FROM enrollments e
        JOIN subjects sub ON e.subject_id = sub.id
        LEFT JOIN faculty f ON sub.faculty_id = f.id
        WHERE e.student_id = ?
        ORDER BY sub.day ASC
    ");
    $stmt->bind_param('i', $student_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }
    jsonResponse($rows);
}


if ($action === 'add') {
    $student_id = (int)($_POST['student_id'] ?? 0);
    $subject_id = (int)($_POST['subject_id'] ?? 0);

    if (!$student_id || !$subject_id) {
        jsonResponse(['success' => false, 'message' => 'Student and subject are required.']);
    }

   
    $check = $conn->prepare("SELECT id FROM enrollments WHERE student_id = ? AND subject_id = ?");
    $check->bind_param('ii', $student_id, $subject_id);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        jsonResponse(['success' => false, 'message' => 'Student is already enrolled in this subject.']);
    }

   
    $s = $conn->prepare("SELECT id FROM students WHERE id = ?");
    $s->bind_param('i', $student_id);
    $s->execute();
    if ($s->get_result()->num_rows === 0) {
        jsonResponse(['success' => false, 'message' => 'Student not found.']);
    }

  
    $sub = $conn->prepare("SELECT id FROM subjects WHERE id = ?");
    $sub->bind_param('i', $subject_id);
    $sub->execute();
    if ($sub->get_result()->num_rows === 0) {
        jsonResponse(['success' => false, 'message' => 'Subject not found.']);
    }

    $stmt = $conn->prepare("INSERT INTO enrollments (student_id, subject_id) VALUES (?, ?)");
    $stmt->bind_param('ii', $student_id, $subject_id);

    if ($stmt->execute()) {
        jsonResponse(['success' => true, 'id' => $conn->insert_id]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Database error.']);
    }
}


if ($action === 'delete') {
    $id = (int)($_POST['id'] ?? 0);
    if (!$id) jsonResponse(['success' => false, 'message' => 'Invalid ID.']);

    $stmt = $conn->prepare("DELETE FROM enrollments WHERE id = ?");
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        jsonResponse(['success' => true]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Delete failed.']);
    }
}

$conn->close();
?>
