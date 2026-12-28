// db.js - MySQL Connection Pool (mysql2 versi Promise)
require('dotenv').config({ quiet: true });
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
  port: process.env.DB_PORT // kolom DATE dikembalikan sebagai teks 'YYYY-MM-DD'
});

module.exports = pool;


