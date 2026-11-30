const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando o seed do Ecoloop...');

  // 1. Criar Usuário Administrador / Gestor padrão
  const senhaHash = await bcrypt.hash('admin123', 10);

  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@ecoloop.com.br' },
    update: {},
    create: {
      nome: 'Administrador Ecoloop',
      email: 'admin@ecoloop.com.br',
      senha_hash: senhaHash,
      cpf_cnpj: '00.000.000/0001-00',
      tipo_perfil: 'admin',
      cidade: 'Valinhos',
      uf: 'SP',
      saldo_creditos_verdes: 500,
      total_co2_evitado_kg: 12.50,
    },
  });

  // 2. Criar as 5 Categorias de Materiais (OBJ01 / KPI02)
  const categoriasData = [
    {
      nome: 'Plástico',
      slug: 'plastico',
      icone_url: '/img/icones/plastico.svg',
      descricao_curta: 'Garrafas PET, embalagens de limpeza, potes, tampas e sacolas plásticas.',
      pontos_por_kg: 50,
      fator_co2_por_kg: 1.50,
    },
    {
      nome: 'Papel e Papelão',
      slug: 'papel-papelao',
      icone_url: '/img/icones/papel.svg',
      descricao_curta: 'Caixas de papelão, jornais, revistas, cadernos e folhas secas.',
      pontos_por_kg: 30,
      fator_co2_por_kg: 0.90,
    },
    {
      nome: 'Vidro',
      slug: 'vidro',
      icone_url: '/img/icones/vidro.svg',
      descricao_curta: 'Garrafas, potes de conserva, frascos de perfume e recipientes de vidro.',
      pontos_por_kg: 40,
      fator_co2_por_kg: 0.30,
    },
    {
      nome: 'Metal',
      slug: 'metal',
      icone_url: '/img/icones/metal.svg',
      descricao_curta: 'Latas de alumínio, latas de aço, ferragens, tampas metálicas e arames.',
      pontos_por_kg: 80,
      fator_co2_por_kg: 9.00,
    },
    {
      nome: 'Eletrônicos (E-lixo)',
      slug: 'eletronicos',
      icone_url: '/img/icones/eletronicos.svg',
      descricao_curta: 'Celulares, carregadores, pilhas, baterias, placas e pequenos eletrodomésticos.',
      pontos_por_kg: 150,
      fator_co2_por_kg: 4.50,
    },
  ];

  const categorias = {};
  for (const cat of categoriasData) {
    categorias[cat.slug] = await prisma.categoriaMaterial.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
  }

  // 3. Criar Guias Práticos de Descarte
  const guiasCount = await prisma.guiaDescarte.count();
  if (guiasCount === 0) {
    await prisma.guiaDescarte.createMany({
      data: [
        {
          id_categoria: categorias['plastico'].id_categoria,
          titulo_item: 'Garrafas PET e Embalagens',
          como_preparar: 'Esvazie completamente, passe uma água rápida para tirar resíduos e amasse para reduzir o volume.',
          o_que_nao_fazer: 'Não misture embalagens engorduradas ou com restos de comida e produtos químicos.',
          nivel_cuidado: 'baixo',
        },
        {
          id_categoria: categorias['vidro'].id_categoria,
          titulo_item: 'Garrafas e Vidros Quebrados',
          como_preparar: 'Lave os potes inteiros. Se houver vidro quebrado, embale em jornal grosso ou caixa de papelão identificada.',
          o_que_nao_fazer: 'Nunca jogue cacos soltos em sacos plásticos para não ferir os coletores.',
          nivel_cuidado: 'alto',
        },
        {
          id_categoria: categorias['eletronicos'].id_categoria,
          titulo_item: 'Celulares, Pilhas e Baterias',
          como_preparar: 'Isole os polos das baterias com fita adesiva e remova chips ou cartões de memória.',
          o_que_nao_fazer: 'Não descarte no lixo comum nem perfure baterias estufadas.',
          nivel_cuidado: 'alto',
        },
        {
          id_categoria: categorias['papel-papelao'].id_categoria,
          titulo_item: 'Caixas de Papelão e Papéis',
          como_preparar: 'Desmonte as caixas para economizar espaço e mantenha o material sempre seco.',
          o_que_nao_fazer: 'Não envie papel higiênico, guardanapos sujos ou caixas de pizza engorduradas.',
          nivel_cuidado: 'baixo',
        },
        {
          id_categoria: categorias['metal'].id_categoria,
          titulo_item: 'Latas de Alumínio e Conservas',
          como_preparar: 'Retire o excesso de líquido ou alimento e, se possível, dobre a tampa para dentro da lata.',
          o_que_nao_fazer: 'Não descarte latas de tinta tóxica ou aerossóis pressurizados junto com alumínio comum.',
          nivel_cuidado: 'medio',
        },
      ],
    });
  }

  // 4. Criar Ecopontos Iniciais em Valinhos - SP
  const ecopontosCount = await prisma.ecoponto.count();
  if (ecopontosCount === 0) {
    const ecoponto1 = await prisma.ecoponto.create({
      data: {
        id_gestor: admin.id_usuario,
        nome_fantasia: 'Ecoponto Municipal Centro - Valinhos',
        razao_social: 'Cooperativa de Reciclagem Valinhos Verde',
        tipo_entidade: 'cooperativa',
        telefone: '(19) 3871-0000',
        email_contato: 'contato@ecoloop.com.br',
        cep: '13270-000',
        logradouro: 'Av. dos Esportes',
        numero: '300',
        bairro: 'Centro',
        cidade: 'Valinhos',
        uf: 'SP',
        latitude: -22.97083300,
        longitude: -46.99583300,
        horario_funcionamento: 'Seg a Sáb, das 08h às 17h',
        regras_acesso: 'Entrada gratuita. Separar previamente eletrônicos dos demais recicláveis.',
        aceita_agendamento: true,
        status_validacao: 'aprovado',
      },
    });

    // Vincular categorias ao Ecoponto 1
    await prisma.ecopontoCategoria.createMany({
      data: [
        { id_ecoponto: ecoponto1.id_ecoponto, id_categoria: categorias['plastico'].id_categoria },
        { id_ecoponto: ecoponto1.id_ecoponto, id_categoria: categorias['papel-papelao'].id_categoria },
        { id_ecoponto: ecoponto1.id_ecoponto, id_categoria: categorias['vidro'].id_categoria },
        { id_ecoponto: ecoponto1.id_ecoponto, id_categoria: categorias['metal'].id_categoria },
        { id_ecoponto: ecoponto1.id_ecoponto, id_categoria: categorias['eletronicos'].id_categoria },
      ],
    });
  }

  // 5. Criar Benefícios Parceiros para Resgate
  const beneficiosCount = await prisma.parceiroBeneficio.count();
  if (beneficiosCount === 0) {
    await prisma.parceiroBeneficio.createMany({
      data: [
        {
          titulo: '15% de Desconto em Produtos Orgânicos',
          instituicao_parceira: 'Feira Verde Valinhos',
          descricao: 'Voucher válido para compras acima de R$ 40,00 na barraca oficial da Feira Verde.',
          custo_creditos: 150,
          estoque_disponivel: 50,
        },
        {
          titulo: 'Muda de Árvore Nativa Grátis',
          instituicao_parceira: 'Viveiro Municipal Sustentável',
          descricao: 'Retire uma muda nativa (Ipê, Pitangueira ou Manacá) para plantio.',
          custo_creditos: 100,
          estoque_disponivel: 100,
        },
      ],
    });
  }

  console.log('Seed concluído com sucesso! Login admin: admin@ecoloop.com.br | Senha: admin123');
}

main()
  .catch((e) => {
    console.error('Erro ao executar seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });