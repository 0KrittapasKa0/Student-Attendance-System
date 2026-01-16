-- =====================================================
-- ระบบเช็คชื่อนักเรียน (Student Attendance System) - ฐานข้อมูลสาธิต
-- ฐานข้อมูลระบบ (students_check_system)
-- สมบูรณ์และพร้อมสำหรับการนำเข้า (Ready to Import)
-- =====================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";
SET FOREIGN_KEY_CHECKS=0;

-- =====================================================
-- ลบและสร้างฐานข้อมูลใหม่
-- =====================================================
DROP DATABASE IF EXISTS `students_check_system`;
CREATE DATABASE `students_check_system`
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_general_ci;
USE `students_check_system`;

-- =====================================================
-- ตาราง: admin_account (บัญชีผู้ใช้)
-- =====================================================
DROP TABLE IF EXISTS `admin_account`;
CREATE TABLE `admin_account` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(100) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin',
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `admin_account` (`id`, `username`, `password`, `role`) VALUES
(1, 'admin', 'admin123', 'super_admin'),
(2, 'teacher1', 'teacher123', 'admin'),
(3, 'teacher2', 'teacher123', 'admin');

-- =====================================================
-- ตาราง: admin_details (รายละเอียดผู้ใช้)
-- =====================================================
DROP TABLE IF EXISTS `admin_details`;
CREATE TABLE `admin_details` (
  `id` INT NOT NULL,
  `title` VARCHAR(50) NOT NULL,
  `first_name` VARCHAR(100) NOT NULL,
  `last_name` VARCHAR(100) NOT NULL,
  `position` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_admin_details`
    FOREIGN KEY (`id`)
    REFERENCES `admin_account` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `admin_details` (`id`, `title`, `first_name`, `last_name`, `position`) VALUES
(1, 'อาจารย์', 'วิชัย', 'ใจดี', 'ผู้อำนวยการวิทยาลัย'),
(2, 'ครู', 'สมชาย', 'รักเรียน', 'หัวหน้าแผนกเทคโนโลยีสารสนเทศ'),
(3, 'อาจารย์', 'สุดา', 'สวยงาม', 'หัวหน้าแผนกคอมพิวเตอร์ธุรกิจ');

-- =====================================================
-- ตาราง: subjects_details (ข้อมูลรายวิชา)
-- =====================================================
DROP TABLE IF EXISTS `subjects_details`;
CREATE TABLE `subjects_details` (
  `subjects_sequence` INT NOT NULL AUTO_INCREMENT,
  `subjects_code` VARCHAR(50) NOT NULL,
  `subjects_name` VARCHAR(255) NOT NULL,
  `education_level` VARCHAR(100) NOT NULL,
  `department` VARCHAR(100) NOT NULL,
  `room` INT NOT NULL,
  `number_students` INT NOT NULL,
  `education_year` VARCHAR(10) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `admin_id` INT NOT NULL,
  `status` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`subjects_sequence`),
  KEY `idx_admin_id` (`admin_id`),
  KEY `idx_year` (`education_year`),
  CONSTRAINT `fk_subject_admin`
    FOREIGN KEY (`admin_id`)
    REFERENCES `admin_account` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `subjects_details` 
(`subjects_code`, `subjects_name`, `education_level`, `department`, `room`, `number_students`, `education_year`, `start_date`, `end_date`, `admin_id`, `status`) 
VALUES
-- ปี 2565 (ประวัติเก่า - ปิดการสอนแล้ว)
('CS101-65', 'การเขียนโปรแกรมเบื้องต้น', 'ปวช. 1', 'สาขาคอมพิวเตอร์ธุรกิจ', 101, 8, '2565', '2022-05-16', '2022-10-15', 1, 'ปิดการสอน'),
('MK101-65', 'หลักการตลาด', 'ปวช. 1', 'สาขาการตลาด', 201, 10, '2565', '2022-05-16', '2022-10-15', 2, 'ปิดการสอน'),
('AC101-65', 'การบัญชีเบื้องต้น', 'ปวช. 1', 'สาขาการบัญชี', 301, 7, '2565', '2022-05-16', '2022-10-15', 3, 'ปิดการสอน'),

-- ปี 2566 (ประวัติเก่า - ปิดการสอนแล้ว)
('CS201-66', 'โครงสร้างข้อมูล', 'ปวช. 2', 'สาขาคอมพิวเตอร์ธุรกิจ', 101, 8, '2566', '2023-05-16', '2023-10-15', 1, 'ปิดการสอน'),
('IT101-66', 'เทคโนโลยีสารสนเทศเบื้องต้น', 'ปวช. 1', 'สาขาเทคโนโลยีสารสนเทศ', 102, 9, '2566', '2023-05-16', '2023-10-15', 2, 'ปิดการสอน'),
('MK201-66', 'การขายและบริการ', 'ปวช. 2', 'สาขาการตลาด', 201, 10, '2566', '2023-05-16', '2023-10-15', 2, 'ปิดการสอน'),

-- ปี 2567 (ประวัติเก่า - ปิดการสอนแล้ว)
('CS301-67', 'ฐานข้อมูล', 'ปวช. 3', 'สาขาคอมพิวเตอร์ธุรกิจ', 101, 8, '2567', '2024-05-16', '2024-10-15', 1, 'ปิดการสอน'),
('IT201-67', 'เครือข่ายคอมพิวเตอร์', 'ปวช. 2', 'สาขาเทคโนโลยีสารสนเทศ', 102, 9, '2567', '2024-05-16', '2024-10-15', 2, 'ปิดการสอน'),
('HV101-67', 'การพัฒนาเว็บแอปพลิเคชัน', 'ปวส. 1', 'สาขาคอมพิวเตอร์ธุรกิจ', 103, 6, '2567', '2024-05-16', '2024-10-15', 1, 'ปิดการสอน'),

-- ปี 2568 (กำลังสอน)
('IT301-68', 'การพัฒนาแอปมือถือ', 'ปวช. 3', 'สาขาเทคโนโลยีสารสนเทศ', 102, 9, '2568', '2025-05-16', '2025-10-15', 2, 'เปิดการสอน'),
('CS101-68', 'Python Programming', 'ปวช. 1', 'สาขาคอมพิวเตอร์ธุรกิจ', 101, 10, '2568', '2025-05-16', '2025-10-15', 1, 'เปิดการสอน'),
('HV201-68', 'ระบบสารสนเทศทางธุรกิจ', 'ปวส. 2', 'สาขาคอมพิวเตอร์ธุรกิจ', 103, 6, '2568', '2025-05-16', '2025-10-15', 1, 'เปิดการสอน'),

-- ปี 2569 (ปีปัจจุบัน - กำลังสอน)
('AI101-69', 'พื้นฐานปัญญาประดิษฐ์', 'ปวช. 1', 'สาขาปัญญาประดิษฐ์', 104, 8, '2569', '2026-05-16', '2026-10-15', 2, 'เปิดการสอน'),
('IT101-69', 'พื้นฐานการเขียนโปรแกรม', 'ปวช. 1', 'สาขาเทคโนโลยีสารสนเทศ', 102, 10, '2569', '2026-05-16', '2026-10-15', 2, 'เปิดการสอน'),
('CS201-69', 'Web Design & UX/UI', 'ปวช. 2', 'สาขาคอมพิวเตอร์ธุรกิจ', 101, 10, '2569', '2026-05-16', '2026-10-15', 1, 'เปิดการสอน'),
('MK301-69', 'การตลาดดิจิทัล', 'ปวช. 3', 'สาขาการตลาด', 201, 10, '2569', '2026-05-16', '2026-10-15', 2, 'เปิดการสอน'),
('AC201-69', 'การบัญชีต้นทุน', 'ปวช. 2', 'สาขาการบัญชี', 301, 7, '2569', '2026-05-16', '2026-10-15', 3, 'เปิดการสอน');

-- =====================================================
-- ตาราง: students_checked (ประวัติการเช็คชื่อ)
-- =====================================================
DROP TABLE IF EXISTS `students_checked`;
CREATE TABLE `students_checked` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `subjects_sequence` INT NOT NULL,
  `student_id_number` INT NOT NULL,
  `check_date` DATE NOT NULL,
  `status` VARCHAR(50) NOT NULL,
  `notes` TEXT,
  PRIMARY KEY (`id`),
  KEY `idx_subjects_sequence` (`subjects_sequence`),
  KEY `idx_student_id` (`student_id_number`),
  KEY `idx_check_date` (`check_date`),
  CONSTRAINT `fk_students_subject`
    FOREIGN KEY (`subjects_sequence`)
    REFERENCES `subjects_details` (`subjects_sequence`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ข้อมูลตัวอย่างการเช็คชื่อ (Sample Attendance Records)
INSERT INTO `students_checked` (`subjects_sequence`, `student_id_number`, `check_date`, `status`, `notes`) VALUES
-- รายวิชาที่ 1 (CS101-65)
(1, 6510101, '2022-05-20', 'มา', ''),
(1, 6510102, '2022-05-20', 'มา', ''),
(1, 6510103, '2022-05-20', 'ขาด', 'ลาป่วย'),
(1, 6510104, '2022-05-20', 'มา', ''),
(1, 6510105, '2022-05-20', 'สาย', ''),

-- รายวิชาที่ 15 (IT101-69 - ปัจจุบัน)
(15, 6910201, '2026-05-20', 'มา', ''),
(15, 6910202, '2026-05-20', 'มา', ''),
(15, 6910203, '2026-05-20', 'ขาด', ''),
(15, 6910204, '2026-05-20', 'มา', ''),
(15, 6910205, '2026-05-20', 'มา', '');

SET FOREIGN_KEY_CHECKS=1;
COMMIT;

-- =====================================================
-- การนำเข้าข้อมูลเสร็จสมบูรณ์!
-- ข้อมูลเข้าระบบ: admin / admin123
-- =====================================================
