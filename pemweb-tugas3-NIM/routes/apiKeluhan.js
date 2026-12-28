const express = require('express');
const router = express.Router();

const keluhanController =
  require('../controllers/keluhanController');

router.get('/', keluhanController.apiIndex);
router.get('/:id', keluhanController.apiShow);
router.post('/', keluhanController.apiStore);
router.put('/:id', keluhanController.apiUpdate);
router.delete('/:id', keluhanController.apiDestroy);

module.exports = router;