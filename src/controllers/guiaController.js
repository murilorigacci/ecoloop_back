const prisma = require('../config/prisma');

// RF12 - Página Inicial (Hub)
exports.exibirHome = async (req, res) => {
  try {
    const [categorias, ecopontosDestaque, totalEcopontos, agregadosDescartes] = await Promise.all([
      prisma.categoriaMaterial.findMany({ where: { ativo: true }, orderBy: { id_categoria: 'asc' } }),
      prisma.ecoponto.findMany({
        where: { status_validacao: 'aprovado' },
        include: { categorias: { include: { categoria: true } } },
        take: 4,
      }),
      prisma.ecoponto.count({ where: { status_validacao: 'aprovado' } }),
      prisma.descarteRegistrado.aggregate({
        _sum: { peso_estimado_kg: true, co2_evitado_kg: true },
        _count: { id_descarte: true },
      }),
    ]);

    res.render('index', {
      categorias,
      ecopontosDestaque,
      metricas: {
        totalEcopontos,
        totalDescartes: agregadosDescartes._count.id_descarte || 0,
        pesoTotalKg: agregadosDescartes._sum.peso_estimado_kg || 0,
        co2TotalKg: agregadosDescartes._sum.co2_evitado_kg || 0,
      },
    });
  } catch (error) {
    console.error('Erro ao carregar Home:', error);
    res.status(500).send('Erro ao carregar página inicial.');
  }
};

// RF03, RF04 - Guia Prático e Categorias de Descarte
exports.exibirGuia = async (req, res) => {
  try {
    const { categoria, busca } = req.query;

    const categorias = await prisma.categoriaMaterial.findMany({
      where: { ativo: true },
      orderBy: { id_categoria: 'asc' },
    });

    const guias = await prisma.guiaDescarte.findMany({
      where: {
        ...(categoria && { categoria: { slug: categoria } }),
        ...(busca && {
          OR: [
            { titulo_item: { contains: busca, mode: 'insensitive' } },
            { como_preparar: { contains: busca, mode: 'insensitive' } },
          ],
        }),
      },
      include: { categoria: true },
      orderBy: { id_guia: 'asc' },
    });

    res.render('guia', {
      categorias,
      guias,
      categoriaAtual: categoria || '',
      buscaAtual: busca || '',
    });
  } catch (error) {
    console.error('Erro ao carregar Guia:', error);
    res.status(500).send('Erro ao carregar guia de descarte.');
  }
};