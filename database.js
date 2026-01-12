require("dotenv").config();
const mysql = require("mysql2");

const connectAllDB = () => {
  let conn = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
  return conn;
};
const connectDB1 = () => {
  let conn = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME_1,
  });
  return conn;
};
const connectDB2 = () => {
  let conn = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME_2,
  });
  return conn;
};
const query = (conn, sql, params = []) => {
  return new Promise((resolve, reject) => {
    conn.query(sql, params, (err, result) => {
      if (err) {
        return reject(err);
      }
      resolve(result);
    });
  });
};

// การปิดการเชื่อมต่อหลังจาก query เสร็จ
const closeConnection = (conn) => {
  try {
    // ตรวจสอบว่า connection ยังเปิดอยู่หรือไม่
    if (conn && conn._closing !== true && conn._closed !== true) {
      conn.end((err) => {
        if (err && !err.message.includes('closed state')) {
          console.log("Error closing the connection:", err);
        }
      });
    }
  } catch (err) {
    // ไม่แสดง error ถ้า connection ปิดไปแล้ว
    if (!err.message.includes('closed state')) {
      console.log("Error closing the connection:", err);
    }
  }
};

module.exports = { connectAllDB, connectDB1, connectDB2, query, closeConnection };
