# Student Attendance System (ระบบเช็คชื่อนักเรียนออนไลน์)

> **หมายเหตุ:** โปรเจคนี้เป็น **Real-world Implementation** ที่พัฒนาให้กับสถานศึกษา (Production Grade) โดยนำมาปรับปรุงเป็น Portfolio Demo เพื่อแสดงทักษะการออกแบบระบบและเขียนโค้ด

## ภาพรวมระบบ (System Overview)
**Student Attendance System** เป็น Full-Stack Web Application สำหรับบริหารจัดการการเช็คชื่อนักเรียน/นักศึกษาออนไลน์ พัฒนาด้วย **Node.js + Express + MySQL + Pug**

**วัตถุประสงค์หลัก:**
- ช่วยให้อาจารย์สามารถเช็คชื่อนักเรียนได้อย่างสะดวกและรวดเร็ว
- ติดตามสถิติการเข้าเรียนของนักเรียนแต่ละคนแบบ Real-time
- สร้างรายงานและส่งออกข้อมูลในรูปแบบ Excel/PDF ได้ทันที

## เทคโนโลยีที่ใช้ (Technology Stack)

### Backend
- **Runtime:** Node.js (v14+)
- **Framework:** Express.js (v4.21.0)
- **Database Driver:** MySQL2 (v3.16.0 with Promise support)
- **Authentication:** Express-Session & Cookie-Parser

### Frontend
- **Template Engine:** Pug (Server-side rendering)
- **CSS Framework:** Bootstrap v5.3.3 (Responsive UI)
- **Components:** DataTables (Advanced table), SweetAlert2
- **Typography:** Google Fonts (Prompt) สำหรับภาษาไทย

### Utilities & Tools
- **Report Generation:** ExcelJS (Excel), html-pdf (PDF)
- **Development:** Nodemon

## สถาปัตยกรรมฐานข้อมูล (Database Architecture)
ระบบใช้ **Dual Database Architecture** แยกข้อมูลระบบและข้อมูลนักเรียนเพื่อความยืดหยุ่นและความปลอดภัย:

1.  **System Database (students_check_system):** เก็บข้อมูลบัญชีผู้ใช้ (Admin), รายละเอียดวิชา, และประวัติการเช็คชื่อ
2.  **Student Database (student_database):** เก็บข้อมูลทะเบียนนักเรียน, ระดับชั้น, และห้องเรียน

**ฟีเจอร์ฐานข้อมูล:**
- ใช้ Foreign Key Constraints เพื่อรักษาความสมบูรณ์ของข้อมูล (Data Integrity)
- มี Indexing เพื่อช่วยในการ Query ข้อมูลได้รวดเร็ว
- รองรับชุดอักขระ UTF8MB4 (ภาษาไทยและ Emoji)

## ฟีเจอร์หลัก (Key Features)

### 1. ระบบยืนยันตัวตน (Authentication & Authorization)
- **Role-Based Access Control (RBAC):** แบ่งสิทธิ์เป็น Super Admin (ดูแลทั้งระบบ) และ Admin (อาจารย์ผู้สอน)
- ระบบตรวจสอบสิทธิ์ผ่าน Middleware ก่อนเข้าถึงข้อมูลส่วนตัว

### 2. การจัดการรายวิชา (Subject Management)
- เพิ่ม/แก้ไข/ลบรายวิชา พร้อมระบบตรวจสอบข้อมูล (Validation)
- **Cascading Dropdowns:** ระบบเลือกข้อมูลแบบเชื่อมโยง (ปีการศึกษา -> ระดับชั้น -> แผนก -> ห้องเรียน) ช่วยให้กรองข้อมูลได้แม่นยำ

### 3. ระบบเช็คชื่อ (Attendance Check-in)
- **Quick Check-in:** อินเตอร์เฟซออกแบบให้เช็คชื่อทั้งห้องได้ในหน้าเดียว
- บันทึกสถานะ (มา/ขาด) พร้อมระบุหมายเหตุ
- ระบบป้องกันการเช็คซ้ำ (Duplicate Check Prevention)

### 4. แดชบอร์ดและระบบกรองข้อมูล (Dashboard & Filtering)
- **Advanced Multi-Filter:** ค้นหาและกรองข้อมูลรายวิชาได้ละเอียด
- แสดงผลแบบ Responsive DataTables รองรับการใช้งานผ่านมือถือ

### 5. รายงานและการส่งออก (Reports & Export)
- สามารถออกรายงานสรุปการเข้าเรียนได้ทันที
- รองรับการ Export เป็นไฟล์ **Excel (.xlsx)** สำหรับนำไปคำนวณต่อ
- รองรับการ Export เป็นไฟล์ **PDF** สำหรับพิมพ์เอกสารส่งงานทะเบียน

## ความท้าทายและการแก้ปัญหา (Challenges & Solutions)

**1. การจัดการ Dropdowns ที่ซับซ้อน (Cascading Dropdowns)**
**ปัญหา:** การเลือกข้อมูลนักเรียนต้องสัมพันธ์กันหลายลำดับชั้น (ปี > ระดับ > สาขา > ห้อง)
**วิธีแก้:** พัฒนา REST API Endpoints ภายในเพื่อส่งข้อมูลแบบ Dynamic ให้ฝั่ง Client เลือกได้ถูกต้องตามลำดับ

**2. สถาปัตยกรรม Database คู่ (Dual Database Architecture)**
**ปัญหา:** ข้อมูลนักเรียนและข้อมูลการเรียนอยู่คนละฐานข้อมูล
**วิธีแก้:** ออกแบบ Connection Manager กลางที่สามารถบริหารจัดการ Connection ไปยังทั้ง 2 ฐานข้อมูลได้พร้อมกัน และใช้ Query แบบ Cross-Database เมื่อจำเป็น

**3. ปัญหา MySQL Authentication**
**ปัญหา:** Error `ER_NOT_SUPPORTED_AUTH_MODE` กับ MySQL เวอร์ชันใหม่
**วิธีแก้:** อัปเกรด driver เป็น `mysql2` และรองรับ authentication method แบบใหม่

## การติดตั้ง (Installation)

1.  **Clone Repository** ลงในเครื่อง
2.  รันคำสั่ง `npm install` เพื่อติดตั้ง dependencies
3.  สร้างไฟล์ `.env` และกำหนดค่าการเชื่อมต่อฐานข้อมูล
4.  Import ไฟล์ SQL ต้นฉบับทั้ง 2 ไฟล์เข้าสู่ MySQL Server
5.  รันคำสั่ง `npm start` แล้วเข้าใช้งานผ่าน `http://localhost:3000`

---
**Developed by:** [Wintapas]
*Full-Stack Web Developer*
