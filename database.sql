

CREATE DATABASE IF NOT EXISTS enrollment_system
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE enrollment_system;


CREATE TABLE IF NOT EXISTS faculty (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(150) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  department VARCHAR(200) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


CREATE TABLE IF NOT EXISTS students (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(150) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  course     VARCHAR(20)  NOT NULL,
  photo      VARCHAR(255) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


CREATE TABLE IF NOT EXISTS subjects (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  code       VARCHAR(20)  NOT NULL UNIQUE,
  name       VARCHAR(200) NOT NULL,
  day        VARCHAR(20)  NOT NULL,
  time       VARCHAR(60)  NOT NULL,
  faculty_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (faculty_id) REFERENCES faculty(id) ON DELETE SET NULL
) ENGINE=InnoDB;


CREATE TABLE IF NOT EXISTS enrollments (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  subject_id INT NOT NULL,
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_enrollment (student_id, subject_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB;

=


INSERT INTO faculty (name, email, department) VALUES
('Luchi Dela Cruz',  'chai@usep.edu.ph',   'BSIT');


INSERT INTO students (name, email, course) VALUES
('John Paul S. Crucio',    'jscrucio00455@usep.edu.ph',   'BSIT');


INSERT INTO subjects (code, name, day, time, faculty_id) VALUES
('IT226',  'Application Development',     'Monday',    '08:00 AM - 10:00 AM', 1);


INSERT INTO enrollments (student_id, subject_id) VALUES
(1, 1), (1, 2),
(2, 1), (2, 3),
(3, 4);
