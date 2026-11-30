const express = require('express');
const router = express.Router();
const ecopontoController = require('../controllers/ecopontoController');
const { verificarLogin, verificarGestorOuAdmin } = require('../middlewares/authMiddleware');

router.get('/', ecopontoController.listarEcopontos);
router.get('/novo', verificarLogin, ecopontoController.exibirFormularioCadastro);
router.post('/novo', verificarLogin, ecopontoController.cadastrarEcoponto);
router.post('/editar/:id', verificarGestorOuAdmin, ecopontoController.editarEcoponto);
router.post('/excluir/:id', verificarGestorOuAdmin, ecopontoController.excluirEcoponto);

module.exports = router;