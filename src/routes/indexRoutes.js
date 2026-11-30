const express = require('express');
const router = express.Router();
const guiaController = require('../controllers/guiaController');

router.get('/', guiaController.exibirHome);
router.get('/guia', guiaController.exibirGuia);

module.exports = router;