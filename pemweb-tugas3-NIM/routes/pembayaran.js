const express = require('express');
const router = express.Router();
const controller = require('../controllers/pembayaranController');
const apiController = require('../controllers/pembayaranApiController');

// Rute halaman EJS
router.get('/', controller.tampilDaftar);
router.get('/tambah', controller.tampilFormTambah);
router.get('/:id/edit', controller.tampilFormEdit);

// Rute RESTful JSON API (akan dipasang di /api/pembayaran pada app.js)
const apiRouter = express.Router();
apiRouter.get('/', apiController.apiDaftar);
apiRouter.get('/:id', apiController.apiDetail);
apiRouter.post('/', apiController.apiBuat);
apiRouter.put('/:id', apiController.apiUbah);
apiRouter.delete('/:id', apiController.apiHapus);

module.exports = router;
module.exports.apiRouter = apiRouter;