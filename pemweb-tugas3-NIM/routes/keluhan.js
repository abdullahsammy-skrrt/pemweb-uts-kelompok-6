const express = require('express');
const router = express.Router();
const keluhanController =
  require('../controllers/keluhanController');

router.get('/', keluhanController.index);
router.get('/tambah', keluhanController.createForm);
router.post('/tambah', keluhanController.store);
router.get('/edit/:id', keluhanController.editForm);
router.post('/edit/:id', keluhanController.update);
router.post('/hapus/:id', keluhanController.destroy);

module.exports = router;