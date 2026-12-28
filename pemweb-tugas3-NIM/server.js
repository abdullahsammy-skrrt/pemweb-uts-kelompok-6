// server.js - titik masuk: menjalankan aplikasi (app.js) pada sebuah port dan mengecek koneksi database
const app = require('./app'); // memuat .env lebih dulu, sehingga PORT di bawah sudah terbaca
const pool = require('./config/db');   // <- diubah: dulu './db'

const PORT = process.env.PORT || 3000;

app.listen(PORT, async (err) => {
    if (err) {
        console.error(
            err.code === 'EADDRINUSE'
                ? 'Port ' + PORT + ' sedang dipakai. Tutup server lain atau ubah PORT di .env.'
                : 'Gagal menjalankan server: ' + err.message
        );
        process.exit(1);
    }
    console.log('Server berjalan di http://localhost:' + PORT);
    try {
        const conn = await pool.getConnection();   // <- diubah: dulu pool.execute('SELECT 1')
        await conn.ping();
        conn.release();
        console.log('Terhubung ke MySQL');
    } catch (e) {
        console.error('Gagal terhubung ke MySQL:', e.message);
    }
});