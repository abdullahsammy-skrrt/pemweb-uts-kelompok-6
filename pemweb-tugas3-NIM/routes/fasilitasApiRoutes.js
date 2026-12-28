
const express = require('express');
const controller = require('../controllers/fasilitasApiController');

const router = express.Router();

router.get('/', controller.daftar);
router.get('/:id', controller.detail);
router.post('/', controller.tambah);
router.put('/:id', controller.ubah);
router.delete('/:id', controller.hapus);

module.exports = router;
