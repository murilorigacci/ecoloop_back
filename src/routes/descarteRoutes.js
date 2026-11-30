const express = require('express');
const router = express.Router();
const descarteController = require('../controllers/descarteController');
const { verificarLogin } = require('../middlewares/authMiddleware');

router.get('/meu-impacto', verificarLogin, descarteController.exibirMeuImpacto);
router.post('/registrar', verificarLogin, descarteController.registrarDescarte);
router.post('/resgatar/:id_beneficio', verificarLogin, descarteController.resgatarBeneficio);

module.exports = router;