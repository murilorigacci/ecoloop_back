// Verifica se o usuário está logado na sessão
exports.verificarLogin = (req, res, next) => {
  if (req.session && req.session.usuario) {
    return next();
  }
  return res.redirect('/auth/login?erro=Faca login para continuar');
};

// RE01: Somente administradores ou gestores podem gerenciar ecopontos/benefícios
exports.verificarGestorOuAdmin = (req, res, next) => {
  if (!req.session || !req.session.usuario) {
    return res.redirect('/auth/login?erro=Acesso restrito');
  }

  const perfil = (req.session.usuario.tipo_perfil || '').toLowerCase();
  if (perfil !== 'admin' && perfil !== 'gestor') {
    return res.status(403).send('Acesso negado: apenas gestores ou administradores podem realizar esta ação.');
  }

  return next();
};