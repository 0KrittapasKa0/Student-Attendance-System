// เรียกใช้โมดูลที่จำเป็นต่างๆ
const express = require("express"); // โมดูลสำหรับสร้างเว็บเซิร์ฟเวอร์
const path = require("path"); // โมดูลสำหรับจัดการเส้นทางไฟล์
const database = require("./database.js"); // โมดูลสำหรับเชื่อมต่อฐานข้อมูลที่สร้างขึ้นเอง
const cookieParser = require("cookie-parser"); // โมดูลสำหรับจัดการคุกกี้
const bodyParser = require("body-parser"); // โมดูลสำหรับจัดการข้อมูลที่ส่งมาจากฟอร์ม
const time = require("./Time.js"); // โมดูลสำหรับจัดการเวลา
const pdf = require("html-pdf");
const ExcelJS = require("exceljs");
const { render } = require("pug"); // ดึงฟังก์ชัน render จาก pug สำหรับการแสดงผลหน้าเว็บ
const { count } = require("console"); // ดึงฟังก์ชัน count จาก console (ไม่แน่ใจว่าใช้งานจริงหรือไม่)
const { isNull } = require("util"); // ดึงฟังก์ชัน isNull จาก util (ไม่แน่ใจว่าใช้งานจริงหรือไม่)

// สร้างแอปพลิเคชัน Express
const app = express();

// ตั้งค่า View Engine เป็น Pug สำหรับการแสดงผลหน้าเว็บ
app.set("view engine", "pug");

// ตั้งค่าโฟลเดอร์สำหรับไฟล์สาธารณะ เช่น CSS, JS
app.use(express.static("public"));

// ใช้งาน Cookie Parser เพื่อจัดการคุกกี้
app.use(cookieParser());

// ใช้งาน Body Parser เพื่อจัดการข้อมูลที่ส่งมาจากฟอร์มแบบ URL-encoded
app.use(bodyParser.urlencoded({ extended: false }));

// ฟังก์ชัน Middleware สำหรับตรวจสอบการล็อกอิน
const checkedLogin = (req, res, next) => {
  if (req.cookies.username != undefined) {
    // ถ้ามีคุกกี้ username แสดงว่าล็อกอินแล้ว
    next(); // ไปยังขั้นตอนถัดไป
  } else {
    // ถ้าไม่มีก็แสดงแจ้งเตือนและพาไปหน้าเข้าสู่ระบบ
    res.send(`
      <script>
        alert("กรุณาล็อกอินก่อน");
        window.location.href = "/login";
      </script>
    `);
  }
};

// กำหนดเส้นทางสำหรับหน้าแรก ให้แสดงหน้า Landing Page
app.get("/", (req, res) => {
  res.render("landing", {
    username: req.cookies.username,
    role: req.cookies.role
  });
});

// กำหนดเส้นทางสำหรับหน้าเข้าสู่ระบบ
app.get("/login", (req, res) => {
  if (req.cookies.username != "" && req.cookies.username != undefined) {
    res.redirect("/dashboard");
  } else {
    res.render("login");
  }
});

// กำหนดเส้นทางสำหรับการส่งข้อมูลเข้าสู่ระบบ


// เส้นทางสำหรับแสดงหน้าแก้ไขข้อมูลส่วนตัว
app.get("/profile", checkedLogin, (req, res) => {
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1();
      // Fetch current admin details
      results = await database.query(
        conn,
        `SELECT * FROM admin_details WHERE id = ${req.cookies.admin_id}`
      );

      if (results.length > 0) {
        res.render("profile_edit", {
          username: req.cookies.username,
          position: req.cookies.position,
          info: results[0]
        });
      } else {
        res.redirect("/dashboard");
      }
    } catch (error) {
      console.error(error.message);
      res.redirect("/dashboard");
    } finally {
      if (conn) database.closeConnection(conn);
    }
  };
  getDataQuery();
});

// เส้นทางสำหรับบันทึกการแก้ไขข้อมูลส่วนตัว
app.post("/profile", checkedLogin, (req, res) => {
  const { title, first_name, last_name, position, password, confirm_password } = req.body;
  const admin_id = req.cookies.admin_id;

  const updateProfile = async () => {
    let conn;
    try {
      conn = database.connectDB1();

      // Update admin_details
      await database.query(
        conn,
        `UPDATE admin_details SET title = ?, first_name = ?, last_name = ?, position = ? WHERE id = ?`,
        [title, first_name, last_name, position, admin_id]
      );

      // Update password if provided
      if (password && password === confirm_password) {
        await database.query(
          conn,
          `UPDATE admin_account SET password = ? WHERE id = ?`,
          [password, admin_id]
        );
      }

      // Update cookies with new info
      const maxAge = req.cookies.remember === 'on' ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
      res.cookie("username", `${title}${first_name} ${last_name}`, { maxAge: maxAge, httpOnly: true });
      res.cookie("position", `${position}`, { maxAge: maxAge, httpOnly: true });

      res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'success',
               title: 'บันทึกข้อมูลสำเร็จ',
               confirmButtonText: 'ตกลง',
               confirmButtonColor: '#0d6efd'
             }).then(() => {
               window.location.href = "/dashboard";
             });
           };
        </script>
      `);

    } catch (error) {
      console.error("Profile Update Error: " + error.message);
      res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'error',
               title: 'บันทึกไม่สำเร็จ',
               text: '${error.message.replace(/"/g, '\\"')}',
               confirmButtonText: 'ตกลง',
               confirmButtonColor: '#dc3545'
             }).then(() => {
               window.history.back();
             });
           };
        </script>
      `);
    } finally {
      if (conn) database.closeConnection(conn);
    }
  };
  updateProfile();
});
// กำหนดเส้นทางสำหรับการส่งข้อมูลเข้าสู่ระบบ
app.post("/login", (req, res) => {
  // รับค่า username และ password จากฟอร์ม
  username = req.body.username;
  password = req.body.password;

  // ฟังก์ชันสำหรับการเชื่อมต่อฐานข้อมูลและตรวจสอบผู้ใช้
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1(); // เชื่อมต่อฐานข้อมูล
      result = await database.query(
        conn,
        `SELECT * FROM admin_account where username = '${username}' and password = '${password}'`
      ); // ตรวจสอบข้อมูลผู้ใช้ในฐานข้อมูล

      if (result.length == 1) {
        // ถ้าพบผู้ใช้ตรงกับข้อมูลที่ให้มา
        admin_id = result[0].id; // เก็บค่า ID ผู้ดูแลระบบ
        result = await database.query(
          conn,
          `SELECT * FROM admin_details where id =${admin_id}`
        ); // ดึงข้อมูลรายละเอียดผู้ดูแลระบบ
        // Fetch Role from admin_account again or use the already fetched result
        // We need to query admin_account again to be sure or just use the first result if we selected *
        const accountResult = await database.query(conn, `SELECT role FROM admin_account WHERE id=${admin_id}`);
        const role = accountResult[0].role;

        // Determine cookie duration
        const rememberMe = req.body.remember === 'on';
        const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000; // 30 days vs 1 day

        // ตั้งค่าคุกกี้สำหรับชื่อผู้ใช้และตำแหน่ง
        res.cookie(
          "username",
          `${result[0].title}${result[0].first_name} ${result[0].last_name}`,
          { maxAge: maxAge, httpOnly: true }
        );
        res.cookie("admin_id", `${admin_id}`, {
          maxAge: maxAge,
          httpOnly: true,
        });
        res.cookie("position", `${result[0].position}`, {
          maxAge: maxAge,
          httpOnly: true,
        });
        res.cookie("role", `${role}`, {
          maxAge: maxAge,
          httpOnly: true,
        });

        res.redirect("home"); // เปลี่ยนเส้นทางไปยังหน้าโฮม
      } else {
        // ถ้าไม่พบผู้ใช้
        res.render("login", { error: "ชื่อผู้ใช้งานหรือรหัสไม่ถูกต้อง" });
      }
    } catch (error) {
      console.error(error.message); // แสดงข้อผิดพลาดถ้ามี
      res.render("login", { error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" });
    } finally {
      if (conn) {
        database.closeConnection(conn); // ปิดการเชื่อมต่อฐานข้อมูล
      }
    }
  };
  getDataQuery(); // เรียกใช้ฟังก์ชัน
});

// Middleware for checking login
// (Moved to top or already declared)

// Middleware for checking Super Admin
const checkSuperAdmin = (req, res, next) => {
  if (req.cookies.role === 'super_admin') {
    next();
  } else {
    res.status(403).send(`
      <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
      <script>
         window.onload = function() {
           Swal.fire({
             icon: 'error',
             title: 'ไม่มีสิทธิ์เข้าถึง',
             text: 'หน้านี้สำหรับผู้ดูแลระบบสูงสุดเท่านั้น',
             confirmButtonText: 'ตกลง',
             confirmButtonColor: '#dc3545'
           }).then(() => {
             window.location.href = "/dashboard";
           });
         };
      </script>
    `);
  }
};

// เส้นทางสำหรับออกจากระบบ
app.get("/logout", (req, res) => {
  res.clearCookie("username");
  res.clearCookie("admin_id");
  res.clearCookie("position");
  res.clearCookie("role");
  res.redirect("/login");
});

// กำหนดเส้นทางสำหรับหน้าโฮม โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.get("/home", checkedLogin, (req, res, next) => {
  let conditions = [];

  // 1. Subject Name: Partial Match (LIKE)
  if (req.query.subjects_name && req.query.subjects_name.trim() !== "") {
    conditions.push(`subjects_name LIKE "%${req.query.subjects_name.trim()}%"`);
  }

  // 2. Education Year
  if (req.query.education_year && req.query.education_year.trim() !== "") {
    conditions.push(`education_year = "${req.query.education_year.trim()}"`);
  }

  // 3. Education Level
  if (req.query.education_level && req.query.education_level != "0") {
    conditions.push(`education_level = "${req.query.education_level}"`);
  }

  // 4. Department
  if (req.query.department && req.query.department != "0") {
    conditions.push(`department = "${req.query.department}"`);
  }

  // 5. Room
  if (req.query.room && req.query.room.trim() !== "") {
    conditions.push(`room = "${req.query.room.trim()}"`);
  }

  // 6. Status
  if (req.query.status && req.query.status != "0") {
    conditions.push(`status = "${req.query.status}"`);
  }

  let finalQueryOptions = "";
  if (conditions.length > 0) {
    finalQueryOptions = " AND " + conditions.join(" AND ");
  }

  sql = `SELECT sd.*, CONCAT(ad.title, ad.first_name, ' ', ad.last_name) AS subjects_administrator_name
          FROM subjects_details sd
          LEFT JOIN admin_details ad ON sd.admin_id = ad.id
          WHERE sd.admin_id = ${req.cookies.admin_id}${finalQueryOptions}
          ORDER BY sd.subjects_sequence DESC`;
  // ฟังก์ชันสำหรับดึงข้อมูลรายวิชาจากฐานข้อมูล
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1(); // เชื่อมต่อฐานข้อมูล
      conn2 = database.connectDB2(); // Connect to student database
      results = await database.query(conn, sql); // ดึงข้อมูลรายวิชา

      // 1. Fetch distinct education years from database tables
      let educationYears = [];
      let availableYears = [];
      try {
        const tables = await database.query(
          conn2,
          `SELECT table_name FROM information_schema.tables WHERE table_schema = 'student_database' AND table_name LIKE 'students_%' ORDER BY table_name DESC`
        );
        if (tables.length > 0) {
          availableYears = tables.map(t => (t.table_name || t.TABLE_NAME).replace('students_', ''));
          educationYears = availableYears; // Keep explicitly for view compatibility if needed
        }
      } catch (err) {
        console.error("Error fetching years from DB2: " + err.message);
      }

      // 2. Determine selected year (from Query only)
      let selectedYear = null;
      if (req.query.education_year && availableYears.includes(req.query.education_year)) {
        selectedYear = req.query.education_year;
      }
      // Default remains null (All)

      // 3. Fetch options (Level, Dept, Room) from the SELECTED year's table
      let educationLevels = [];
      let departments = [];
      let rooms = [];

      if (selectedYear) {
        try {
          const targetTable = `students_${selectedYear}`;
          const optionsData = await database.query(
            conn2,
            `SELECT DISTINCT educational_level, department, room FROM ${targetTable} ORDER by educational_level, department, room ASC`
          );
          educationLevels = [...new Set(optionsData.map((item) => item.educational_level))];
          departments = [...new Set(optionsData.map((item) => item.department))];
          rooms = [...new Set(optionsData.map((item) => item.room))];
        } catch (err) {
          console.error(`Error fetching options from ${selectedYear}: ` + err.message);
        }
      }

      // 4. Fetch distinct subject names for autocomplete
      let allSubjectNames = [];
      try {
        const subjResults = await database.query(conn, `SELECT DISTINCT subjects_name FROM subjects_details WHERE admin_id = ${req.cookies.admin_id} ORDER BY subjects_name ASC`);
        allSubjectNames = subjResults.map(s => s.subjects_name);
      } catch (err) {
        console.error("Error fetching subject names: " + err.message);
      }

      res.render("dashboard", {
        username: req.cookies.username,
        resultsObj: results,
        educationLevels: educationLevels,
        departments: departments,
        rooms: rooms,
        educationYears: educationYears,
        selectedYear: selectedYear,
        allSubjectNames: allSubjectNames,
        role: req.cookies.role // Pass role to view
      });
    } catch (error) {
      console.error(error.message); // แสดงข้อผิดพลาดถ้ามี
    } finally {
      if (conn) {
        database.closeConnection(conn); // ปิดการเชื่อมต่อฐานข้อมูล
      }
      if (conn2) {
        database.closeConnection(conn2);
      }
    }
  };
  getDataQuery(); // เรียกใช้ฟังก์ชัน
});

// API to get options based on year
app.get("/api/year-options", async (req, res) => {
  const year = req.query.year;
  if (!year) return res.json({ levels: [], departments: [], rooms: [] });

  let conn2;
  try {
    conn2 = database.connectDB2();
    const targetTable = `students_${year}`;

    // Validate table exists
    const tables = await database.query(conn2, `SELECT table_name FROM information_schema.tables WHERE table_schema = 'student_database' AND table_name = '${targetTable}'`);

    if (tables.length === 0) {
      return res.json({ levels: [], departments: [], rooms: [] });
    }

    const optionsData = await database.query(
      conn2,
      `SELECT DISTINCT educational_level, department, room FROM ${targetTable} ORDER by educational_level, department, room ASC`
    );

    const levels = [...new Set(optionsData.map((item) => item.educational_level))];
    const departments = [...new Set(optionsData.map((item) => item.department))];
    const rooms = [...new Set(optionsData.map((item) => item.room))];

    res.json({ levels, departments, rooms });
  } catch (error) {
    console.error("API Year Options Error: " + error.message);
    res.status(500).json({ error: error.message });
  } finally {
    if (conn2) database.closeConnection(conn2);
  }
});

// API to get filtered rooms based on year, level, and department
app.get("/api/filtered-rooms", async (req, res) => {
  const { year, level, dept } = req.query;

  // Validate all required parameters
  if (!year || !level || !dept) {
    return res.json({ rooms: [] });
  }

  let conn2;
  try {
    conn2 = database.connectDB2();
    const targetTable = `students_${year}`;

    // Validate table exists
    const tables = await database.query(
      conn2,
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'student_database' AND table_name = '${targetTable}'`
    );

    if (tables.length === 0) {
      return res.json({ rooms: [] });
    }

    // Get distinct rooms for the specific level and department
    const roomsData = await database.query(
      conn2,
      `SELECT DISTINCT room FROM ${targetTable} WHERE educational_level = ? AND department = ? ORDER BY room ASC`,
      [level, dept]
    );

    const rooms = roomsData.map((item) => item.room);
    res.json({ rooms });
  } catch (error) {
    console.error("API Filtered Rooms Error: " + error.message);
    res.status(500).json({ error: error.message, rooms: [] });
  } finally {
    if (conn2) database.closeConnection(conn2);
  }
});

// API to get filtered departments based on year and education level
app.get("/api/filtered-departments", async (req, res) => {
  const { year, level } = req.query;

  // Validate required parameters
  if (!year || !level) {
    return res.json({ departments: [] });
  }

  let conn2;
  try {
    conn2 = database.connectDB2();
    const targetTable = `students_${year}`;

    // Validate table exists
    const tables = await database.query(
      conn2,
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'student_database' AND table_name = '${targetTable}'`
    );

    if (tables.length === 0) {
      return res.json({ departments: [] });
    }

    // Get distinct departments for the specific level
    const deptsData = await database.query(
      conn2,
      `SELECT DISTINCT department FROM ${targetTable} WHERE educational_level = ? ORDER BY department ASC`,
      [level]
    );

    const departments = deptsData.map((item) => item.department);
    res.json({ departments });
  } catch (error) {
    console.error("API Filtered Departments Error: " + error.message);
    res.status(500).json({ error: error.message, departments: [] });
  } finally {
    if (conn2) database.closeConnection(conn2);
  }
});

// เส้นทางสำหรับลบรายวิชา โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.get("/dashboard/delete", checkedLogin, (req, res, next) => {
  // Declare subjects_sequence at the top to ensure proper scope
  let subjects_sequence = req.query.subjects_sequence;

  if (subjects_sequence == undefined) {
    // ถ้าไม่มีพารามิเตอร์ subjects_sequence
    res.send(`
      <script>
        alert("ไม่พบรหัสวิชาที่จะลบ");
        window.location.href = "/dashboard";
      </script>
    `); // แจ้งเตือนและกลับไปหน้าโฮม
    return; // Exit early
  }

  // ฟังก์ชันสำหรับลบรายวิชาในฐานข้อมูล
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1(); // เชื่อมต่อฐานข้อมูล
      results = await database.query(
        conn,
        `DELETE FROM subjects_details WHERE subjects_sequence = ${subjects_sequence}`
      ); // ลบรายวิชาตามรหัส
      res.redirect('/dashboard'); // ลบสำเร็จและกลับไปหน้า dashboard ทันที
    } catch (error) {
      console.error(error.message); // แสดงข้อผิดพลาดถ้ามี
      res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
          window.onload = function() {
            Swal.fire({
              icon: 'error',
              title: 'เกิดข้อผิดพลาด',
              text: 'ไม่สามารถลบรายวิชาได้',
              confirmButtonText: 'ตกลง',
              confirmButtonColor: '#dc3545'
            }).then(() => {
              window.location.href = "/dashboard";
            });
          };
        </script>
      `);
    } finally {
      if (conn) {
        database.closeConnection(conn); // ปิดการเชื่อมต่อฐานข้อมูล
      }
    }
  };
  getDataQuery(); // เรียกใช้ฟังก์ชัน
});

// API สำหรับดึงจำนวนนักเรียนตามเงื่อนไข
app.get("/api/student-count", checkedLogin, async (req, res) => {
  const { year, level, dept, room } = req.query;
  if (!year || !level || !dept || !room) {
    return res.json({ count: 0 });
  }

  const tableName = `students_${year}`;
  let count = 0;
  conn2 = database.connectDB2();
  try {
    // Check table existence first (safety)
    const tables = await database.query(
      conn2,
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'student_database' AND table_name = '${tableName}'`
    );

    if (tables.length > 0) {
      const result = await database.query(
        conn2,
        `SELECT COUNT(*) as count FROM ${tableName} WHERE educational_level = ? AND department = ? AND room = ?`,
        [level, dept, room]
      );
      count = result[0].count;
    }
  } catch (err) {
    console.error("Error counting students: " + err.message);
  } finally {
    if (conn2) database.closeConnection(conn2);
  }

  res.json({ count });
});

// กำหนดเส้นทางสำหรับหน้า Dashboard โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.get("/dashboard", checkedLogin, (req, res, next) => {
  // ฟังก์ชันสำหรับการค้นหาและกรองข้อมูล
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1(); // เชื่อมต่อฐานข้อมูลที่หนึ่ง
      let search = req.query.subjects_name;
      let education_level = req.query.education_level;
      let status = req.query.status;
      let department = req.query.department;
      let room = req.query.room;
      let year = req.query.education_year; // New filter

      // Base query
      let sql = `SELECT * FROM subjects_details WHERE admin_id = ${req.cookies.admin_id}`;

      // Dynamic Conditions
      if (search) sql += ` AND subjects_name LIKE "%${search}%"`;
      if (education_level && education_level !== '0') sql += ` AND education_level = "${education_level}"`;
      if (status && status !== '0') sql += ` AND status = "${status}"`;
      if (department && department !== '0') sql += ` AND department = "${department}"`;
      if (room) sql += ` AND room = "${room}"`;
      if (year) sql += ` AND education_year = "${year}"`;

      sql += ` ORDER by subjects_sequence DESC`;

      results = await database.query(conn, sql);

      // Fetch distinct options for filters (cached or fresh)
      let allSubjectNames = [];
      let educationLevels = [];
      let educationYears = [];
      let departments = [];
      let rooms = [];

      try {
        const allSubjects = await database.query(conn, `SELECT subjects_name, education_level, education_year, department, room FROM subjects_details WHERE admin_id = ${req.cookies.admin_id}`);
        allSubjectNames = [...new Set(allSubjects.map(s => s.subjects_name))];
        educationLevels = [...new Set(allSubjects.map(s => s.education_level))];
        educationYears = [...new Set(allSubjects.map(s => s.education_year))].sort().reverse();
        departments = [...new Set(allSubjects.map(s => s.department))];
        rooms = [...new Set(allSubjects.map(s => s.room))];
      } catch (err) {
        console.error("Error fetching filter options: " + err.message);
      }

      // Default to latest year if not selected and years exist
      let selectedYear = year;
      if (!selectedYear && educationYears.length > 0) {
        // Optional: Pre-select newest year by default?
        // selectedYear = educationYears[0];
      }

      res.render("dashboard", {
        username: req.cookies.username,
        position: req.cookies.position,
        resultsObj: results,
        allSubjectNames: allSubjectNames,
        educationLevels: educationLevels,
        educationYears: educationYears,
        departments: departments,
        rooms: rooms,
        selectedYear: selectedYear,
        role: req.cookies.role
      });
    } catch (error) {
      console.error(error.message);
    } finally {
      if (conn) {
        database.closeConnection(conn);
      }
    }
  };
  getDataQuery();
}); // เรียกใช้ฟังก์ชัน

// เส้นทางสำหรับเพิ่มรายวิชา โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.get("/subjects/add", checkedLogin, (req, res) => {
  // ฟังก์ชันสำหรับดึงข้อมูลระดับการศึกษาและแผนกจากฐานข้อมูล
  const getDataQuery = async () => {
    try {
      conn = database.connectDB2(); // เชื่อมต่อฐานข้อมูลที่สอง

      let availableYears = [];
      let educationLevels = [];
      let departments = [];
      let rooms = [];
      let selectedYear = null;

      try {
        // 1. Find ALL student tables to look for available years
        const tables = await database.query(
          conn,
          `SELECT table_name FROM information_schema.tables WHERE table_schema = 'student_database' AND table_name LIKE 'students_%' ORDER BY table_name DESC`
        );

        if (tables.length > 0) {
          // Extract years from table names (e.g., students_2567 -> 2567)
          availableYears = tables.map(t => (t.table_name || t.TABLE_NAME).replace('students_', ''));

          // Determine selected year: query param OR the latest year found
          if (req.query.year && availableYears.includes(req.query.year)) {
            selectedYear = req.query.year;
          } else {
            selectedYear = availableYears[0];
          }

          // 2. Fetch options from the table corresponding to the SELECTED year
          const targetTable = `students_${selectedYear}`;
          const results = await database.query(
            conn,
            `SELECT DISTINCT educational_level, department, room FROM ${targetTable} ORDER by educational_level, department, room ASC`
          );
          educationLevels = [...new Set(results.map(item => item.educational_level))];
          departments = [...new Set(results.map(item => item.department))];
          rooms = [...new Set(results.map(item => item.room))];
        }
      } catch (err) {
        console.error("Error fetching options from DB2: " + err.message);
      }

      res.render("subject_form", {
        username: req.cookies.username,
        position: req.cookies.position,
        educationLevels: educationLevels,
        departments: departments,
        rooms: rooms,
        availableYears: availableYears,
        selectedYear: selectedYear,
        role: req.cookies.role
      }); // แสดงผลหน้าการเพิ่มรายวิชา
    } catch (error) {
      console.error(error.message); // แสดงข้อผิดพลาดถ้ามี
    } finally {
      if (conn) {
        database.closeConnection(conn); // ปิดการเชื่อมต่อฐานข้อมูล
      }
    }
  };
  getDataQuery(); // เรียกใช้ฟังก์ชัน
});

// เส้นทางสำหรับรับข้อมูลการเพิ่มรายวิชา โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.post("/subjects/add", checkedLogin, (req, res) => {
  // รับค่าจากฟอร์ม
  let subjects_code = req.body.subjects_code;
  let subjects_name = req.body.subjects_name;
  let education_level = req.body.education_level;
  let department = req.body.department;
  let room = req.body.room;
  // Ensure date is YYYY-MM-DD (strip time if present)
  let start_date = req.body.start_date ? req.body.start_date.split('T')[0] : '';
  let end_date = req.body.end_date ? req.body.end_date.split('T')[0] : '';
  let year = req.body.education_year; // Use the selected year

  // ฟังก์ชันสำหรับเพิ่มรายวิชาในฐานข้อมูล
  const getDataQuery = async () => {
    let conn2, conn1, results, results2;
    try {

      // Server-side Validation
      if (!subjects_code || !subjects_name || !start_date || !end_date ||
        education_level === '0' || department === '0' || !room || !year) {
        throw new Error("ข้อมูลไม่ครบถ้วน กรุณากรอกข้อมูลให้ครบทุกช่อง");
      }

      conn2 = database.connectDB2(); // เชื่อมต่อฐานข้อมูลที่สอง

      // Validate table existence for safety
      const tables = await database.query(
        conn2,
        `SELECT table_name FROM information_schema.tables WHERE table_schema = 'student_database' AND table_name = 'students_${year}'`
      );

      let number_students = 0;
      if (tables.length > 0) {
        results2 = await database.query(
          conn2,
          `SELECT COUNT(*) FROM students_${year} WHERE educational_level = ? AND department = ? AND room = ?`,
          [education_level, department, room]
        ); // นับจำนวนนักเรียนในระดับและแผนกที่เลือก
        number_students = results2[0]["COUNT(*)"]; // เก็บจำนวนนักเรียน
      }

      if (!req.cookies.admin_id) {
        throw new Error("User not logged in or Admin ID missing");
      }

      if (number_students > 0) {
        // ถ้ามีนักเรียนในฐานข้อมูล
        conn1 = database.connectDB1(); // เชื่อมต่อฐานข้อมูลที่หนึ่ง
        results = await database.query(
          conn1,
          `INSERT INTO subjects_details (subjects_code, subjects_name, education_level, department, room, number_students, education_year, start_date, end_date, admin_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [subjects_code, subjects_name, education_level, department, room, number_students, year, start_date, end_date, req.cookies.admin_id, 'เปิดการสอน']
        ); // เพิ่มรายวิชาใหม่
        res.send(`
          <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
          <script>
            window.onload = function() {
              Swal.fire({
                icon: 'success',
                title: 'เพิ่มรายวิชาสำเร็จ',
                confirmButtonText: 'ตกลง',
                confirmButtonColor: '#0d6efd'
              }).then(() => {
                window.location.href = "/dashboard";
              });
            };
          </script>
        `);
      } else {
        // ถ้าไม่พบนักเรียนในฐานข้อมูล
        throw new Error("ไม่พบข้อมูลนักเรียนในห้องที่เลือก (จำนวนเป็น 0)");
      }
    } catch (error) {
      console.error("Add Subject Error: " + error.message); // แสดงข้อผิดพลาดถ้ามี
      res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'warning',
               title: 'ไม่สามารถบันทึกได้',
               text: '${error.message.replace(/"/g, '\\"')}',
               confirmButtonText: 'ตกลง',
               confirmButtonColor: '#ffc107'
             }).then(() => {
               window.history.back();
             });
           };
        </script>
      `);
    } finally {
      if (conn2) {
        database.closeConnection(conn2); // ปิดการเชื่อมต่อฐานข้อมูลที่สอง
      }
      if (conn1) {
        database.closeConnection(conn1); // ปิดการเชื่อมต่อฐานข้อมูลที่หนึ่ง
      }
    }
  };
  getDataQuery(); // เรียกใช้ฟังก์ชัน
});

// เส้นทางสำหรับหน้าเช็คชื่อนักเรียน โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.get("/student_check", checkedLogin, (req, res, next) => {
  // ฟังก์ชันสำหรับดึงข้อมูลนักเรียนและรายวิชา
  const getDataQuery = async () => {
    try {
      let sequence = req.query.sequence; // รับค่าลำดับวิชา
      let dateFull = time.getFullDate(); // รับค่าวันที่ปัจจุบัน
      conn = database.connectDB1(); // เชื่อมต่อฐานข้อมูลที่หนึ่ง
      results = await database.query(
        conn,
        `SELECT * FROM subjects_details WHERE subjects_sequence = ${sequence}`
      ); // ดึงข้อมูลรายวิชา
      conn2 = database.connectDB2(); // เชื่อมต่อฐานข้อมูลที่สอง
      results2 = await database.query(
        conn2,
        `SELECT * FROM students_${results[0].education_year} WHERE educational_level = ? AND department = ? AND room = ?`,
        [results[0].education_level, results[0].department, results[0].room]
      ); // ดึงข้อมูลนักเรียนในวิชานั้นๆ
      res.render("student_check", {
        sequence: sequence,
        date: dateFull,
        username: req.cookies.username,
        position: req.cookies.position,
        number_students: results2.length,
        resultsObj: results,
        studentsObj: results2,
        role: req.cookies.role
      }); // แสดงผลหน้าเช็คชื่อนักเรียน
    } catch (error) {
      console.error(error.message); // แสดงข้อผิดพลาดถ้ามี
    } finally {
      if (conn) {
        database.closeConnection(conn); // ปิดการเชื่อมต่อฐานข้อมูลที่หนึ่ง
      }
      if (conn2) {
        database.closeConnection(conn2); // ปิดการเชื่อมต่อฐานข้อมูลที่สอง
      }
    }
  };
  if (req.query.sequence == undefined) {
    // ถ้าไม่มีพารามิเตอร์ sequence
    res.send(`
      <script>
        alert("ไม่พบรายวิชานี้");
        window.location.href = "/dashboard";
      </script>
    `); // แจ้งเตือนและกลับไปหน้าโฮม
    res.redirect("home"); // เปลี่ยนเส้นทางไปหน้าโฮม
  } else {
    getDataQuery(); // เรียกใช้ฟังก์ชัน
  }
});

// เส้นทางสำหรับบันทึกการเช็คชื่อนักเรียน โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.post("/student_check", checkedLogin, (req, res, next) => {
  let subjects_sequence = req.body.subjects_sequence; // รับค่าลำดับวิชา
  let student_Id_number = parseInt(req.body.student_id_number_start); // รับค่า ID นักเรียนเริ่มต้น
  let number_students = req.body.number_students; // รับจำนวนของนักเรียน
  let check_date = time.getDBDate(); // รับค่าวันที่ปัจจุบัน (YYYY-MM-DD)

  // ฟังก์ชันสำหรับบันทึกการเช็คชื่อในฐานข้อมูล
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1(); // เชื่อมต่อฐานข้อมูล
      for (let i = 1; i <= number_students; i++) {
        let status = req.body[`check_${i}`]; // รับค่าสถานะการเช็คชื่อของนักเรียนแต่ละคน
        let note = req.body[`note_${i}`] || ""; // รับค่าบันทึกเพิ่มเติม ถ้ามี
        results = await database.query(
          conn,
          `INSERT INTO students_checked (subjects_sequence, student_Id_number, check_date, status, notes) VALUES (?, ?, ?, ?, ?)`,
          [subjects_sequence, student_Id_number, check_date, status, note]
        );
        student_Id_number++; // เพิ่มค่า ID นักเรียนสำหรับรอบถัดไป
      }
      res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
          window.onload = function() {
            Swal.fire({
              icon: 'success',
              title: 'เช็คชื่อสำเร็จ',
              text: 'บันทึกการเช็คชื่อนักเรียนเรียบร้อยแล้ว',
              confirmButtonText: 'ตกลง',
              confirmButtonColor: '#0d6efd'
            }).then(() => {
              window.location.href = "/dashboard";
            });
          };
        </script>
      `); // แจ้งเตือนและกลับไปหน้าโฮม
    } catch (error) {
      console.error(error.message); // แสดงข้อผิดพลาดถ้ามี
    } finally {
      if (conn) {
        database.closeConnection(conn); // ปิดการเชื่อมต่อฐานข้อมูล
      }
    }
  };
  getDataQuery(); // เรียกใช้ฟังก์ชัน
});
// เส้นทางสำหรับดูรายละเอียดรายวิชา โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.get("/subject_details", checkedLogin, (req, res, next) => {
  let sequence = req.query.sequence; // รับค่าลำดับวิชา
  // ฟังก์ชันสำหรับดึงข้อมูลรายละเอียดรายวิชา
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1(); // เชื่อมต่อฐานข้อมูล
      results = await database.query(
        conn,
        `SELECT * FROM subjects_details WHERE subjects_sequence = ${sequence}`
      ); // ดึงข้อมูลรายวิชา

      // Format Dates
      if (results.length > 0) {
        const formatDate = (dateString) => {
          if (!dateString) return "-";
          const date = new Date(dateString);
          const day = date.getDate().toString().padStart(2, '0');
          const month = (date.getMonth() + 1).toString().padStart(2, '0');
          const year = date.getFullYear() + 543; // Thai Year
          return `${day}/${month}/${year}`;
        };
        results[0].start_date = formatDate(results[0].start_date);
        results[0].end_date = formatDate(results[0].end_date);
      }
      res.render("subject_details", {
        username: req.cookies.username,
        position: req.cookies.position,
        position: req.cookies.position,
        resultsObj: results,
        role: req.cookies.role
      }); // แสดงผลหน้ารายละเอียดรายวิชา
    } catch (error) {
      console.error(error.message); // แสดงข้อผิดพลาดถ้ามี
    } finally {
      if (conn) {
        database.closeConnection(conn); // ปิดการเชื่อมต่อฐานข้อมูล
      }
    }
  };
  if (!isNaN(sequence)) {
    // ถ้า sequence เป็นตัวเลข
    getDataQuery(); // เรียกใช้ฟังก์ชัน
  } else {
    res.redirect("/dashboard"); // ถ้าไม่ใช่ก็กลับไปหน้าโฮม
  }
});

app.get("/subject_details/subject_close", checkedLogin, (req, res, next) => {
  let sequence = req.query.sequence;
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1();
      results = await database.query(
        conn,
        `UPDATE subjects_details SET status = ? WHERE subjects_sequence = ?`,
        ['ปิดการสอน', sequence]
      ); // ดึงข้อมูลรายวิชา
      res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
          window.onload = function() {
            Swal.fire({
              icon: 'success',
              title: 'ปิดรายวิชาสำเร็จ',
              text: 'ปิดการสอนรายวิชานี้เรียบร้อยแล้ว',
              confirmButtonText: 'ตกลง',
              confirmButtonColor: '#0d6efd'
            }).then(() => {
              window.location.href = "/dashboard";
            });
          };
        </script>
      `); // แสดงผลหน้ารายละเอียดรายวิชา
    } catch (error) {
      console.error(error.message); // แสดงข้อผิดพลาดถ้ามี
    } finally {
      if (conn) {
        database.closeConnection(conn); // ปิดการเชื่อมต่อฐานข้อมูล
      }
    }
  };
  if (!isNaN(sequence)) {
    getDataQuery(); // เรียกใช้ฟังก์ชัน
  } else {
    res.redirect("/subject_details"); // ถ้าไม่ใช่ก็กลับไปหน้าโฮม
  }
});

// เส้นทางสำหรับรายงานการเช็คชื่อนักเรียน โดยใช้ Middleware ตรวจสอบการล็อกอิน
app.get("/reports", checkedLogin, (req, res, next) => {
  const getDataQuery = async () => {
    try {
      conn = database.connectDB1(); // เชื่อมต่อฐานข้อมูล
      results = await database.query(
        conn,
        `SELECT DISTINCT subjects_sequence,subjects_code,subjects_name,education_level,department,room,education_year FROM subjects_details WHERE admin_id = ${req.cookies.admin_id} ORDER by subjects_sequence DESC`
      );
      res.render("reports", {
        username: req.cookies.username,
        resultsObj: results,
        role: req.cookies.role
      });
    } catch (error) {
      console.error(error.message);
    } finally {
      if (conn) {
        database.closeConnection(conn);
      }
    }
  };
  getDataQuery();
  // แสดงผลหน้ารายงาน
});
app.get("/report", checkedLogin, (req, res) => {
  sequence = req.query.sequence;
  type_export = req.query.type_export;

  // ตรวจสอบว่าผู้ใช้เป็นเจ้าของวิชานี้หรือไม่
  const verifyOwnership = async () => {
    try {
      conn = database.connectDB1();
      result = await database.query(
        conn,
        `SELECT admin_id FROM subjects_details WHERE subjects_sequence = ${sequence}`
      );

      if (result.length === 0) {
        res.send(`<script>
          alert("ไม่พบรายวิชานี้");
          window.location.href = "/reports";
        </script>`);
        return false;
      }

      if (result[0].admin_id != req.cookies.admin_id) {
        res.send(`<script>
          alert("คุณไม่มีสิทธิ์เข้าถึงข้อมูลรายวิชานี้");
          window.location.href = "/reports";
        </script>`);
        return false;
      }

      return true;
    } catch (error) {
      console.error(error.message);
      res.status(500).send("Error verifying ownership");
      return false;
    } finally {
      if (conn) {
        database.closeConnection(conn);
      }
    }
  };

  verifyOwnership().then(async isOwner => {
    if (!isOwner) return;

    let educationYear = '2567'; // Default fallback
    try {
      const connYear = database.connectDB1();
      const subDetails = await database.query(connYear, `SELECT education_year FROM subjects_details WHERE subjects_sequence = ${sequence}`);
      if (subDetails.length > 0) {
        educationYear = subDetails[0].education_year;
      }
      database.closeConnection(connYear);
    } catch (e) {
      console.error("Error fetching year: " + e.message);
    }

    const studentTable = `student_database.students_${educationYear}`;

    sql = `SELECT
      tb1.subjects_sequence,
      tb1.student_Id_number,
      GROUP_CONCAT(
          tb1.check_date
      ORDER BY
          tb1.check_date SEPARATOR ', '
      ) AS check_dates,
      GROUP_CONCAT(
          tb1.status
      ORDER BY
          tb1.status SEPARATOR ', '
      ) AS statuses,
      GROUP_CONCAT(tb1.notes) AS notes,
      tb2.number,
      tb2.title,
      tb2.first_name,
      tb2.last_name,
      tb2.educational_level,
      tb2.room,
      tb2.department
  FROM
      students_check_system.students_checked tb1
  LEFT JOIN ${studentTable} tb2
  ON
      tb1.student_Id_number = tb2.student_Id_number
  WHERE
      tb1.subjects_sequence =  ${sequence}
  GROUP BY
      tb1.subjects_sequence,
      tb1.student_Id_number,
      tb2.number,
      tb2.title,
      tb2.first_name,
      tb2.last_name,
      tb2.educational_level,
      tb2.room,
      tb2.department
  ORDER BY
      check_dates ASC
  `;

    const getPDF = async () => {
      let conn;
      try {
        conn = database.connectAllDB(); // Use one connection for everything

        // Execute queries in parallel
        const [date_count, subject_details, getDataChecked] = await Promise.all([
          database.query(conn, `SELECT DISTINCT check_date FROM students_check_system.students_checked WHERE subjects_sequence = ${sequence}`),
          database.query(conn, `SELECT * FROM students_check_system.subjects_details WHERE subjects_sequence = ${sequence}`),
          database.query(conn, sql)
        ]);

        if (date_count.length == 0) {
          res.send(`<script>
        alert("รายวิชานี้ยังไม่มีข้อมูลการเช็คชื่อ");
        window.location.href = "/reports";
      </script>`);
          return;
        }

        // สตริงที่ประกอบด้วยวันที่คั่นด้วยคอมม่า
        const dateString = getDataChecked[0].check_dates;
        // แยกสตริงที่คั่นด้วยคอมม่า
        const dateArray = dateString.split(", ").map((date) => date.trim());
        // แสดงผลลัพธ์
        let statusString = getDataChecked[0].statuses;
        // แยกสตริงที่คั่นด้วยคอมม่า
        let statusArray = statusString.split(", ");

        // Format dates to Thai format
        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        const formattedDates = date_count.map(item => {
          const date = new Date(item.check_date);
          const day = date.getDate();
          const month = thaiMonths[date.getMonth()];
          const year = (date.getFullYear() + 543).toString().slice(-2); // Thai year, last 2 digits
          return { ...item, check_date_thai: `${day} ${month}${year}` };
        });

        res.render(
          "form_pdf",
          {
            username: req.cookies.username,
            subject_details: subject_details,
            date_count: formattedDates,
            getDataChecked: getDataChecked,
          },
          (err, html) => {
            if (err) return res.status(500).send("Error rendering Pug template");

            // ใช้ html-pdf เพื่อสร้าง PDF
            pdf
              .create(html, {
                format: "A4",
                header: {
                  height: "10mm",
                },
                footer: {
                  height: "10mm",
                },
              })
              .toStream((err, stream) => {
                if (err) return res.status(500).send("Error creating PDF");
                res.setHeader("Content-Type", "application/pdf");
                stream.pipe(res);
              });
          }
        );
      } catch (error) {
        console.error("PDF Export Error: " + error.message);
        res.status(500).send("Error generating PDF");
      } finally {
        if (conn) {
          database.closeConnection(conn);
        }
      }
    };

    const getExcel = async () => {
      let conn;
      try {
        conn = database.connectAllDB(); // Use one connection

        // Execute queries in parallel
        const [subjectDetails, results, date_count] = await Promise.all([
          database.query(conn, `SELECT tb3.subjects_code, tb3.subjects_name, tb3.education_level, tb3.room, tb3.department, tb3.education_year FROM students_check_system.subjects_details tb3 WHERE tb3.subjects_sequence = ${sequence}`),
          database.query(conn, sql),
          database.query(conn, `SELECT DISTINCT check_date FROM students_check_system.students_checked WHERE subjects_sequence = ${sequence}`)
        ]);

        // สร้าง workbook และ worksheet
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Data");

        // เพิ่มหัวข้อคอลัมน์
        const columns = [
          { header: "เลขที่", key: "number", width: 10 },
          { header: "ชื่อ-นามสกุล", key: "full_name", width: 30 },
          // เพิ่มคอลัมน์สำหรับวันที่การเช็คชื่อ
          ...date_count.map(day => ({
            header: day.check_date, key: `check_${day.check_date}`, width: 12
          })),
          { header: "สรุป", key: "summary", width: 35 },
        ];

        worksheet.columns = columns;

        // Apply styles to header row
        const headerRow = worksheet.getRow(1);
        headerRow.font = { name: 'Prompt', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
        headerRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF4F81BD' } // Nice blue
        };
        headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
        headerRow.height = 25;

        // เพิ่มข้อมูลลงใน worksheet
        results.forEach((row) => {
          row.full_name = `${row.title}${row.first_name} ${row.last_name}`;
          const statusArray = row.statuses.split(", ");
          const notesArray = (row.notes || "").split(",");
          let attend = 0;
          let missed = 0;

          // นับจำนวนการเข้าเรียนและขาดเรียน
          statusArray.forEach((status) => {
            if (status === "มา") attend++;
            else missed++;
          });
          totalDays = statusArray.length;
          attendancePercentage = Math.floor((attend / totalDays) * 100);

          // สร้างข้อมูลแต่ละแถว
          const dataRow = {
            number: row.number,
            full_name: row.full_name,
            summary: `มา ${attend} / ขาด ${missed} (${attendancePercentage}%)`,
          };

          // เพิ่มข้อมูลการเช็คชื่อในแต่ละวัน (พร้อมหมายเหตุ)
          date_count.forEach((day, index) => {
            let cellValue = statusArray[index];
            const note = notesArray[index] ? notesArray[index].trim() : '';

            // ถ้ามีหมายเหตุ ให้ใส่ในบรรทัดใหม่
            if (note && note !== '' && note !== 'null') {
              cellValue = `${statusArray[index]}\n(${note})`;
            }

            dataRow[`check_${day.check_date}`] = cellValue;
          });

          const addedRow = worksheet.addRow(dataRow);

          // Style the data row
          addedRow.eachCell((cell, colNumber) => {
            cell.font = { name: 'Prompt', size: 11 };
            cell.border = {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' }
            };
            // Enable text wrapping for cells that might contain notes
            cell.alignment = {
              vertical: 'middle',
              horizontal: colNumber !== 2 ? 'center' : 'left',
              wrapText: true
            };
          });
        });

        // Add blank row
        worksheet.addRow([]);

        // Add Summary Info
        const infoRow1 = worksheet.addRow([`แบบบันทึกการเข้าเรียน รหัสวิชา ${subjectDetails[0].subjects_code} ${subjectDetails[0].subjects_name} ผู้ดูแลรายวิชา ${req.cookies.username}`]);
        infoRow1.font = { name: 'Prompt', size: 12, bold: true };

        const infoRow2 = worksheet.addRow([`ระดับชั้น ${subjectDetails[0].education_level}/${subjectDetails[0].room} สาขา${subjectDetails[0].department} ปีการศึกษา ${subjectDetails[0].education_year}`]);
        infoRow2.font = { name: 'Prompt', size: 12, bold: true };

        const infoRow3 = worksheet.addRow(["ระบบ Demo"]);
        infoRow3.font = { name: 'Prompt', size: 12, bold: true };
        // ตั้งค่าให้บราวเซอร์ดาวน์โหลดไฟล์
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader("Content-Disposition", "attachment; filename=Attendance_record_form.xlsx");

        // ส่งไฟล์ Excel กลับไปยังผู้ใช้
        await workbook.xlsx.write(res);
        res.end();
      } catch (error) {
        console.error(error.message);
        res.status(500).send("Error exporting data to Excel");
      } finally {
        if (conn) {
          database.closeConnection(conn);
        }
      }
    };
    if (type_export == "pdf") {
      getPDF();
    } else if (type_export == "excel") {
      getExcel();
    } else {
      res.send(`<script>
        alert("เกิดข้อผิดพลาดในการส่งออก");
        window.location.href = "/reports";
      </script>`);
    }
  });
});

// ==========================================
// SUPER ADMIN ROUTES
// ==========================================

// Dashboard Route
app.get("/admin/dashboard", checkedLogin, checkSuperAdmin, async (req, res) => {
  let conn;
  try {
    conn = database.connectDB1();

    // Fetch Stats
    // 1. Total Admins
    const adminCount = await database.query(conn, "SELECT COUNT(*) as count FROM admin_account");

    // 2. Total Subjects
    const subjectCount = await database.query(conn, "SELECT COUNT(*) as count FROM subjects_details");

    // 3. System Health (Mocked for now, but logical)
    const dbStatus = conn.state === 'authenticated' ? 'Online' : 'Offline';
    const uptime = process.uptime();
    const memoryUsage = process.memoryUsage();

    res.render("admin/dashboard", {
      username: req.cookies.username,
      position: req.cookies.position,
      stats: {
        admins: adminCount[0].count,
        subjects: subjectCount[0].count,
        dbStatus: dbStatus,
        uptime: Math.floor(uptime / 60) + " นาที",
        memory: Math.round(memoryUsage.heapUsed / 1024 / 1024 * 100) / 100 + " MB"
      }
    });

  } catch (error) {
    console.error("Dashboard Error: " + error.message);
    res.redirect("/dashboard");
  } finally {
    if (conn) database.closeConnection(conn);
  }
});

// User Management Routes
app.get("/admin/users", checkedLogin, checkSuperAdmin, async (req, res) => {
  let conn;
  try {
    conn = database.connectDB1();
    const users = await database.query(conn, `
      SELECT aa.id, aa.username, aa.role, ad.title, ad.first_name, ad.last_name, ad.position 
      FROM admin_account aa 
      JOIN admin_details ad ON aa.id = ad.id 
      ORDER BY aa.id ASC
    `);
    res.render("admin/users", {
      username: req.cookies.username,
      position: req.cookies.position,
      current_admin_id: req.cookies.admin_id,
      users: users,
      role: req.cookies.role
    });
  } catch (error) {
    console.error("User List Error: " + error.message);
    res.redirect("/admin/dashboard");
  } finally {
    if (conn) database.closeConnection(conn);
  }
});

app.get("/admin/users/add", checkedLogin, checkSuperAdmin, (req, res) => {
  res.render("admin/user_form", {
    username: req.cookies.username,
    position: req.cookies.position,
    isEdit: false,
    role: req.cookies.role
  });
});

app.post("/admin/users/add", checkedLogin, checkSuperAdmin, async (req, res) => {
  const { username, password, role, title, first_name, last_name, position } = req.body;
  let conn;
  try {
    conn = database.connectDB1();
    // Check duplicate username
    const check = await database.query(conn, `SELECT id FROM admin_account WHERE username = ?`, [username]);
    if (check.length > 0) throw new Error("ชื่อผู้ใช้งานนี้มีอยู่ในระบบแล้ว");

    // Insert Account
    const result = await database.query(conn, `INSERT INTO admin_account (username, password, role) VALUES (?, ?, ?)`, [username, password, role]);
    const newId = result.insertId;

    // Insert Details
    await database.query(conn, `INSERT INTO admin_details (id, title, first_name, last_name, position) VALUES (?, ?, ?, ?, ?)`, [newId, title, first_name, last_name, position]);

    res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'success',
               title: 'เพิ่มผู้ใช้งานสำเร็จ',
               confirmButtonText: 'ตกลง',
               confirmButtonColor: '#0d6efd'
             }).then(() => {
               window.location.href = "/admin/users";
             });
           };
        </script>
      `);
  } catch (error) {
    res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'error',
               title: 'บันทึกไม่สำเร็จ',
               text: '${error.message.replace(/"/g, '\\"')}',
               confirmButtonText: 'ตกลง'
             }).then(() => {
               window.history.back();
             });
           };
        </script>
      `);
  } finally {
    if (conn) database.closeConnection(conn);
  }
});

app.get("/admin/users/edit", checkedLogin, checkSuperAdmin, async (req, res) => {
  const id = req.query.id;
  let conn;
  try {
    conn = database.connectDB1();
    const result = await database.query(conn, `
      SELECT aa.id, aa.username, aa.role, ad.title, ad.first_name, ad.last_name, ad.position 
      FROM admin_account aa 
      JOIN admin_details ad ON aa.id = ad.id 
      WHERE aa.id = ${id}
    `);

    if (result.length > 0) {
      res.render("admin/user_form", {
        username: req.cookies.username,
        position: req.cookies.position,
        isEdit: true,
        user: result[0],
        role: req.cookies.role
      });
    } else {
      res.redirect("/admin/users");
    }
  } catch (err) {
    res.redirect("/admin/users");
  } finally {
    if (conn) database.closeConnection(conn);
  }
});

app.post("/admin/users/edit", checkedLogin, checkSuperAdmin, async (req, res) => {
  const { id, password, role, title, first_name, last_name, position } = req.body;
  let conn;
  try {
    conn = database.connectDB1();

    // Update Details in admin_details
    await database.query(conn, `UPDATE admin_details SET title = ?, first_name = ?, last_name = ?, position = ? WHERE id = ?`, [title, first_name, last_name, position, id]);

    // Update Role
    await database.query(conn, `UPDATE admin_account SET role = ? WHERE id = ?`, [role, id]);

    // Update Password if provided
    if (password && password.trim() !== "") {
      await database.query(conn, `UPDATE admin_account SET password = ? WHERE id = ?`, [password, id]);
    }

    res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'success',
               title: 'แก้ไขข้อมูลสำเร็จ',
               confirmButtonText: 'ตกลง',
               confirmButtonColor: '#0d6efd'
             }).then(() => {
               window.location.href = "/admin/users";
             });
           };
        </script>
      `);
  } catch (error) {
    res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'error',
               title: 'บันทึกไม่สำเร็จ',
               text: '${error.message.replace(/"/g, '\\"')}',
               confirmButtonText: 'ตกลง'
             }).then(() => {
               window.history.back();
             });
           };
        </script>
      `);
  } finally {
    if (conn) database.closeConnection(conn);
  }
});

app.get("/admin/users/delete", checkedLogin, checkSuperAdmin, async (req, res) => {
  const id = req.query.id;
  if (id == req.cookies.admin_id) {
    return res.send(`<script>alert("ไม่สามารถลบบัญชีตัวเองได้"); window.location.href="/admin/users";</script>`);
  }

  let conn;
  try {
    conn = database.connectDB1();
    // Delete validation: Check if user has subjects? (Optional, skipping for now)

    // Delete Details first (Foreign Key)
    await database.query(conn, `DELETE FROM admin_details WHERE id=${id}`);
    // Delete Account
    await database.query(conn, `DELETE FROM admin_account WHERE id=${id}`);

    res.redirect("/admin/users");
  } catch (error) {
    console.error("Delete User Error: " + error.message);
    res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'error',
               title: 'ลบไม่สำเร็จ',
               text: '${error.message.replace(/"/g, '\\"')}',
               confirmButtonText: 'ตกลง'
             }).then(() => {
               window.location.href = "/admin/users";
             });
           };
        </script>
      `);
  } finally {
    if (conn) database.closeConnection(conn);
  }
});

// System Performance Route
app.get("/admin/performance", checkedLogin, checkSuperAdmin, (req, res) => {
  const uptime = process.uptime();
  const memory = process.memoryUsage();

  res.render("admin/performance", {
    username: req.cookies.username,
    position: req.cookies.position,
    stats: {
      uptime: Math.floor(uptime / 60) + " minutes",
      rss: Math.round(memory.rss / 1024 / 1024 * 100) / 100 + " MB",
      heapTotal: Math.round(memory.heapTotal / 1024 / 1024 * 100) / 100 + " MB",
      heapUsed: Math.round(memory.heapUsed / 1024 / 1024 * 100) / 100 + " MB"
    },
    dbConfig: {
      host: 'localhost',
      user: 'root',
      database1: 'students_check_system',
      database2: 'student_database'
    }
  });
});

// Mock DB Config Update
app.post("/admin/performance/update_db", checkedLogin, checkSuperAdmin, (req, res) => {
  // This is a simulation. In a real app, this would write to a .env file or config file.
  res.send(`
        <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
        <script>
           window.onload = function() {
             Swal.fire({
               icon: 'success',
               title: 'บันทึกการตั้งค่าสำเร็จ',
               text: 'ระบบได้ทำการอัปเดตการเชื่อมต่อฐานข้อมูลแล้ว (Simulation)',
               confirmButtonText: 'ตกลง',
               confirmButtonColor: '#0d6efd'
             }).then(() => {
               window.location.href = "/admin/performance";
             });
           };
        </script>
      `);
});

// เริ่มต้นเซิร์ฟเวอร์ที่พอร์ต 8080
app.listen(8080, () => {
  console.log("Server Start run 8080");
});
