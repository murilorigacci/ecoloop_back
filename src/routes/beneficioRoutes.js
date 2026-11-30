const express = require('express');
const router = express.Router();
const beneficioController = require('../controllers/beneficioController');
const { verificarLogin, verificarGestorOuAdmin } = require('../middlewares/authMiddleware');

router.get('/', beneficioController.listarBeneficios);
router.post('/resgatar/:id', verificarLogin, beneficioController.resgatarBeneficio);
router.post('/novo', verificarGestorOuAdmin, beneficioController.criarBeneficio);
router.post('/editar/:id', verificarGestorOuAdmin, beneficioController.editarBeneficio);
router.post('/desativar/:id', verificarGestorOuAdmin, beneficioController.desativarBeneficio);

module.exports = router;