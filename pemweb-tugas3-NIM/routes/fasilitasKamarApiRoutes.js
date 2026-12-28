
const express = require('express');
const router = express.Router();
const c = require('../controllers/fasilitasKamarApiController');

router.get('/', c.daftar);
router.get('/:id', c.detail);
router.post('/', c.tambah);
router.put('/:id', c.perbarui);
router.delete('/:id', c.hapus);

module.exports = router;
