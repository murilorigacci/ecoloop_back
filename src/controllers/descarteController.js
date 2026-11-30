const crypto = require('crypto');
const prisma = require('../config/prisma');

// RF07 - Dashboard "Meu Impacto e Créditos Verdes"
exports.exibirMeuImpacto = async (req, res) => {
  try {
    const idUsuario = req.session.usuario.id_usuario;

    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: idUsuario },
      include: {
        descartes: {
          include: { ecoponto: true, categoria: true },
          orderBy: { data_registro: 'desc' },
        },
        resgates: {
          include: { beneficio: true },
          orderBy: { data_resgate: 'desc' },
        },
      },
    });

    const ecopontos = await prisma.ecoponto.findMany({
      where: { status_validacao: 'aprovado' },
      orderBy: { nome_fantasia: 'asc' },
    });

    const categorias = await prisma.categoriaMaterial.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' },
    });

    const beneficios = await prisma.parceiroBeneficio.findMany({
      where: { ativo: true, estoque_disponivel: { gt: 0 } },
    });

    res.render('meu-impacto', {
      usuario,
      ecopontos,
      categorias,
      beneficios,
      sucesso: req.query.sucesso || null,
      erro: req.query.erro || null,
    });
  } catch (error) {
    console.error('Erro ao carregar Meu Impacto:', error);
    res.status(500).send('Erro ao carregar painel de impacto.');
  }
};

// RF06, RN04 - Registrar ação de reciclagem e creditar pontos/CO2
exports.registrarDescarte = async (req, res) => {
  try {
    const idUsuario = req.session.usuario.id_usuario;
    const { id_ecoponto, id_categoria, peso_estimado_kg, observacao_usuario } = req.body;

    if (!id_ecoponto || !id_categoria || !peso_estimado_kg || parseFloat(peso_estimado_kg) <= 0) {
      return res.redirect('/descartes/meu-impacto?erro=Preencha todos os campos com peso valido.');
    }

    const categoria = await prisma.categoriaMaterial.findUnique({
      where: { id_categoria: parseInt(id_categoria, 10) },
    });

    if (!categoria) {
      return res.redirect('/descartes/meu-impacto?erro=Categoria invalida.');
    }

    const peso = parseFloat(peso_estimado_kg);
    const creditosGerados = Math.round(peso * categoria.pontos_por_kg);
    const co2Evitado = parseFloat((peso * parseFloat(categoria.fator_co2_por_kg)).toFixed(2));
    const codigoValidacao = 'ECO-' + crypto.randomBytes(4).toString('hex').toUpperCase();

    // Transação atômica: cria o descarte e atualiza o saldo de créditos e CO2 do usuário
    await prisma.$transaction([
      prisma.descarteRegistrado.create({
        data: {
          id_usuario: idUsuario,
          id_ecoponto,
          id_categoria: categoria.id_categoria,
          peso_estimado_kg: peso,
          creditos_gerados: creditosGerados,
          co2_evitado_kg: co2Evitado,
          codigo_validacao: codigoValidacao,
          status: 'validado',
          observacao_usuario: observacao_usuario || null,
          data_validacao: new Date(),
        },
      }),
      prisma.usuario.update({
        where: { id_usuario: idUsuario },
        data: {
          saldo_creditos_verdes: { increment: creditosGerados },
          total_co2_evitado_kg: { increment: co2Evitado },
        },
      }),
    ]);

    req.session.usuario.saldo_creditos_verdes += creditosGerados;

    res.redirect(`/descartes/meu-impacto?sucesso=Descarte registrado! Voce ganhou +${creditosGerados} Creditos Verdes.`);
  } catch (error) {
    console.error('Erro ao registrar descarte:', error);
    res.redirect('/descartes/meu-impacto?erro=Erro ao registrar descarte.');
  }
};

// Resgatar benefício com Créditos Verdes
exports.resgatarBeneficio = async (req, res) => {
  try {
    const idUsuario = req.session.usuario.id_usuario;
    const { id_beneficio } = req.params;

    const [usuario, beneficio] = await Promise.all([
      prisma.usuario.findUnique({ where: { id_usuario: idUsuario } }),
      prisma.parceiroBeneficio.findUnique({ where: { id_beneficio } }),
    ]);

    if (!beneficio || !beneficio.ativo || beneficio.estoque_disponivel <= 0) {
      return res.redirect('/descartes/meu-impacto?erro=Beneficio indisponivel.');
    }

    if (usuario.saldo_creditos_verdes < beneficio.custo_creditos) {
      return res.redirect('/descartes/meu-impacto?erro=Saldo de Creditos Verdes insuficiente.');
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

    res.redirect(`/descartes/meu-impacto?sucesso=Resgate concluido! Codigo do voucher: ${voucherCodigo}`);
  } catch (error) {
    console.error('Erro ao resgatar benefício:', error);
    res.redirect('/descartes/meu-impacto?erro=Erro ao processar resgate.');
  }
};