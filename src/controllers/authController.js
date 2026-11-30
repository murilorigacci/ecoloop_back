const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

exports.exibirLogin = (req, res) => {
  res.render('login', { erro: req.query.erro || null, sucesso: req.query.sucesso || null });
};

exports.registrarUsuario = async (req, res) => {
  try {
    const { nome, email, senha, cpf_cnpj, tipo_perfil, cidade, uf } = req.body;

    if (!nome || !email || !senha) {
      return res.redirect('/auth/login?erro=Preencha todos os campos obrigatorios');
    }

    const usuarioExistente = await prisma.usuario.findUnique({ where: { email } });
    if (usuarioExistente) {
      return res.redirect('/auth/login?erro=Este e-mail ja esta cadastrado');
    }

    const senha_hash = await bcrypt.hash(senha, 10);

    await prisma.usuario.create({
      data: {
        nome,
        email,
        senha_hash,
        cpf_cnpj: cpf_cnpj || null,
        tipo_perfil: tipo_perfil === 'gestor' ? 'gestor' : 'cidadao',
        cidade: cidade || 'Valinhos',
        uf: uf || 'SP',
      },
    });

    res.redirect('/auth/login?sucesso=Conta criada com sucesso! Faca seu login.');
  } catch (error) {
    console.error('Erro ao registrar usuário:', error);
    res.redirect('/auth/login?erro=Erro ao criar conta.');
  }
};

exports.fazerLogin = async (req, res) => {
  try {
    const { email, senha } = req.body;

    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario) {
      return res.redirect('/auth/login?erro=E-mail ou senha invalidos');
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha_hash);
    if (!senhaCorreta) {
      return res.redirect('/auth/login?erro=E-mail ou senha invalidos');
    }

    req.session.usuario = {
      id_usuario: usuario.id_usuario,
      nome: usuario.nome,
      email: usuario.email,
      tipo_perfil: usuario.tipo_perfil,
      saldo_creditos_verdes: usuario.saldo_creditos_verdes,
    };

    res.redirect('/descartes/meu-impacto');
  } catch (error) {
    console.error('Erro no login:', error);
    res.redirect('/auth/login?erro=Erro interno ao realizar login.');
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
};