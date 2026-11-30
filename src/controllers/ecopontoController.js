const prisma = require('../config/prisma');

// RF01, RF02, RF05 - Listar e filtrar ecopontos no Mapa
exports.listarEcopontos = async (req, res) => {
  try {
    const { busca, categoria } = req.query;

    const ecopontos = await prisma.ecoponto.findMany({
      where: {
        status_validacao: 'aprovado',
        ...(busca && {
          OR: [
            { nome_fantasia: { contains: busca, mode: 'insensitive' } },
            { logradouro: { contains: busca, mode: 'insensitive' } },
            { bairro: { contains: busca, mode: 'insensitive' } },
            { cidade: { contains: busca, mode: 'insensitive' } },
          ],
        }),
        ...(categoria && {
          categorias: {
            some: { categoria: { slug: categoria } },
          },
        }),
      },
      include: {
        categorias: { include: { categoria: true } },
      },
      orderBy: { nome_fantasia: 'asc' },
    });

    const categorias = await prisma.categoriaMaterial.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' },
    });

    res.render('mapa', {
      ecopontos,
      categorias,
      filtroAtual: busca || '',
      categoriaAtual: categoria || '',
    });
  } catch (error) {
    console.error('Erro ao listar ecopontos:', error);
    res.status(500).send('Erro ao carregar ecopontos.');
  }
};

// Exibir formulário de cadastro de novo ecoponto
exports.exibirFormularioCadastro = async (req, res) => {
  try {
    const categorias = await prisma.categoriaMaterial.findMany({ where: { ativo: true } });
    res.render('cadastro-ecoponto', { categorias, erro: null });
  } catch (error) {
    console.error(error);
    res.status(500).send('Erro ao carregar formulário.');
  }
};

// RF08, RN01, RE02 - Cadastrar novo ecoponto
exports.cadastrarEcoponto = async (req, res) => {
  try {
    const {
      nome_fantasia,
      razao_social,
      cnpj,
      tipo_entidade,
      telefone,
      email_contato,
      cep,
      logradouro,
      numero,
      bairro,
      cidade,
      uf,
      latitude,
      longitude,
      horario_funcionamento,
      regras_acesso,
      aceita_agendamento,
      categorias_ids,
    } = req.body;

    // Validação de campos obrigatórios (RN01 / RE02)
    if (!nome_fantasia || !cep || !logradouro || !cidade || !uf || !categorias_ids) {
      const categorias = await prisma.categoriaMaterial.findMany({ where: { ativo: true } });
      return res.render('cadastro-ecoponto', {
        categorias,
        erro: 'Preencha todos os campos obrigatórios e selecione ao menos um material aceito.',
      });
    }

    const idsArray = Array.isArray(categorias_ids) ? categorias_ids : [categorias_ids];
    const isAdmin = req.session.usuario.tipo_perfil === 'admin';

    await prisma.ecoponto.create({
      data: {
        id_gestor: req.session.usuario.id_usuario,
        nome_fantasia,
        razao_social: razao_social || null,
        cnpj: cnpj || null,
        tipo_entidade: tipo_entidade || 'ponto_entrega',
        telefone: telefone || null,
        email_contato: email_contato || null,
        cep,
        logradouro,
        numero: numero || null,
        bairro: bairro || null,
        cidade,
        uf: uf.toUpperCase(),
        latitude: latitude ? parseFloat(latitude) : -22.970833,
        longitude: longitude ? parseFloat(longitude) : -46.995833,
        horario_funcionamento: horario_funcionamento || 'Seg a Sex, 08h às 17h',
        regras_acesso: regras_acesso || null,
        aceita_agendamento: aceita_agendamento === 'on' || aceita_agendamento === 'true',
        status_validacao: isAdmin ? 'aprovado' : 'pendente',
        categorias: {
          create: idsArray.map((idCat) => ({
            id_categoria: parseInt(idCat, 10),
          })),
        },
      },
    });

    res.redirect('/ecopontos');
  } catch (error) {
    console.error('Erro ao cadastrar ecoponto:', error);
    res.status(500).send('Erro ao cadastrar ecoponto.');
  }
};

// RF09 - Atualizar informações de um ecoponto
exports.editarEcoponto = async (req, res) => {
  try {
    const { id } = req.params;
    const { nome_fantasia, horario_funcionamento, telefone, regras_acesso, status_validacao } = req.body;

    await prisma.ecoponto.update({
      where: { id_ecoponto: id },
      data: {
        nome_fantasia,
        horario_funcionamento,
        telefone,
        regras_acesso,
        ...(status_validacao && { status_validacao }),
      },
    });

    res.redirect('/ecopontos');
  } catch (error) {
    console.error('Erro ao editar ecoponto:', error);
    res.status(500).send('Erro ao atualizar ecoponto.');
  }
};

// RF10 - Remover ecoponto indisponível
exports.excluirEcoponto = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.ecoponto.delete({ where: { id_ecoponto: id } });
    res.redirect('/ecopontos');
  } catch (error) {
    console.error('Erro ao excluir ecoponto:', error);
    res.status(500).send('Erro ao excluir ecoponto.');
  }
};