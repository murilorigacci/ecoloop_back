const crypto = require('crypto');
const prisma = require('../config/prisma');

// Listar benefícios ativos e histórico de resgates do usuário (se logado)
exports.listarBeneficios = async (req, res) => {
  try {
    const beneficios = await prisma.parceiroBeneficio.findMany({
      where: { ativo: true },
      orderBy: { custo_creditos: 'asc' },
    });

    let meusResgates = [];
    let saldoAtual = 0;

    if (req.session.usuario) {
      const usuario = await prisma.usuario.findUnique({
        where: { id_usuario: req.session.usuario.id_usuario },
        include: {
          resgates: {
            include: { beneficio: true },
            orderBy: { data_resgate: 'desc' },
          },
        },
      });

      if (usuario) {
        meusResgates = usuario.resgates;
        saldoAtual = usuario.saldo_creditos_verdes;
      }
    }

    res.render('beneficios', {
      beneficios,
      meusResgates,
      saldoAtual,
      sucesso: req.query.sucesso || null,
      erro: req.query.erro || null,
    });
  } catch (error) {
    console.error('Erro ao listar benefícios:', error);
    res.status(500).send('Erro ao carregar catálogo de benefícios.');
  }
};

// Resgatar benefício com Créditos Verdes (Cidadão logado)
exports.resgatarBeneficio = async (req, res) => {
  try {
    const idUsuario = req.session.usuario.id_usuario;
    const { id } = req.params;

    const [usuario, beneficio] = await Promise.all([
      prisma.usuario.findUnique({ where: { id_usuario: idUsuario } }),
      prisma.parceiroBeneficio.findUnique({ where: { id_beneficio: id } }),
    ]);

    if (!beneficio || !beneficio.ativo || beneficio.estoque_disponivel <= 0) {
      return res.redirect('/beneficios?erro=Beneficio indisponivel ou esgotado.');
    }

    if (beneficio.validade_ate && new Date(beneficio.validade_ate) < new Date()) {
      return res.redirect('/beneficios?erro=Este beneficio expirou.');
    }

    if (usuario.saldo_creditos_verdes < beneficio.custo_creditos) {
      return res.redirect('/beneficios?erro=Saldo de Creditos Verdes insuficiente.');
    }

    const voucherCodigo = 'VCH-' + crypto.randomBytes(4).toString('hex').toUpperCase();

    await prisma.$transaction([
      prisma.resgateBeneficio.create({
        data: {
          id_usuario: idUsuario,
          id_beneficio: beneficio.id_beneficio,
          creditos_debitados: beneficio.custo_creditos,
          voucher_codigo: voucherCodigo,
          status: 'ativo',
        },
      }),
      prisma.usuario.update({
        where: { id_usuario: idUsuario },
        data: { saldo_creditos_verdes: { decrement: beneficio.custo_creditos } },
      }),
      prisma.parceiroBeneficio.update({
        where: { id_beneficio: beneficio.id_beneficio },
        data: { estoque_disponivel: { decrement: 1 } },
      }),
    ]);

    req.session.usuario.saldo_creditos_verdes -= beneficio.custo_creditos;

    res.redirect(`/beneficios?sucesso=Resgate concluido! Codigo do seu voucher: ${voucherCodigo}`);
  } catch (error) {
    console.error('Erro ao resgatar benefício:', error);
    res.redirect('/beneficios?erro=Erro interno ao processar o resgate.');
  }
};

// Cadastrar novo benefício parceiro (Admin / Gestor)
exports.criarBeneficio = async (req, res) => {
  try {
    const {
      titulo,
      instituicao_parceira,
      descricao,
      custo_creditos,
      estoque_disponivel,
      validade_ate,
    } = req.body;

    if (!titulo || !instituicao_parceira || !descricao || !custo_creditos || !estoque_disponivel) {
      return res.redirect('/beneficios?erro=Preencha todos os campos obrigatorios do beneficio.');
    }

    await prisma.parceiroBeneficio.create({
      data: {
        titulo,
        instituicao_parceira,
        descricao,
        custo_creditos: parseInt(custo_creditos, 10),
        estoque_disponivel: parseInt(estoque_disponivel, 10),
        validade_ate: validade_ate ? new Date(validade_ate) : null,
        ativo: true,
      },
    });

    res.redirect('/beneficios?sucesso=Beneficio cadastrado com sucesso!');
  } catch (error) {
    console.error('Erro ao criar benefício:', error);
    res.redirect('/beneficios?erro=Erro ao cadastrar beneficio.');
  }
};

// Atualizar benefício existente (Admin / Gestor)
exports.editarBeneficio = async (req, res) => {
  try {
    const { id } = req.params;
    const { titulo, instituicao_parceira, descricao, custo_creditos, estoque_disponivel, ativo } = req.body;

    await prisma.parceiroBeneficio.update({
      where: { id_beneficio: id },
      data: {
        titulo,
        instituicao_parceira,
        descricao,
        custo_creditos: parseInt(custo_creditos, 10),
        estoque_disponivel: parseInt(estoque_disponivel, 10),
        ativo: ativo === 'true' || ativo === 'on',
      },
    });

    res.redirect('/beneficios?sucesso=Beneficio atualizado com sucesso!');
  } catch (error) {
    console.error('Erro ao editar benefício:', error);
    res.redirect('/beneficios?erro=Erro ao atualizar beneficio.');
  }
};

// Desativar benefício sem apagar o histórico de resgates (Admin / Gestor)
exports.desativarBeneficio = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.parceiroBeneficio.update({
      where: { id_beneficio: id },
      data: { ativo: false },
    });

    res.redirect('/beneficios?sucesso=Beneficio desativado.');
  } catch (error) {
    console.error('Erro ao desativar benefício:', error);
    res.redirect('/beneficios?erro=Erro ao desativar beneficio.');
  }
};