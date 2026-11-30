-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "usuario" (
    "id_usuario" UUID NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "senha_hash" VARCHAR(255) NOT NULL,
    "cpf_cnpj" VARCHAR(18),
    "tipo_perfil" VARCHAR(20) NOT NULL DEFAULT 'cidadao',
    "cidade" VARCHAR(100),
    "uf" CHAR(2),
    "saldo_creditos_verdes" INTEGER NOT NULL DEFAULT 0,
    "total_co2_evitado_kg" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateTable
CREATE TABLE "ecoponto" (
    "id_ecoponto" UUID NOT NULL,
    "id_gestor" UUID NOT NULL,
    "nome_fantasia" VARCHAR(150) NOT NULL,
    "razao_social" VARCHAR(150),
    "cnpj" VARCHAR(18),
    "tipo_entidade" VARCHAR(30) NOT NULL,
    "telefone" VARCHAR(20),
    "email_contato" VARCHAR(150),
    "cep" VARCHAR(9) NOT NULL,
    "logradouro" VARCHAR(150) NOT NULL,
    "numero" VARCHAR(20),
    "bairro" VARCHAR(100),
    "cidade" VARCHAR(100) NOT NULL,
    "uf" CHAR(2) NOT NULL,
    "latitude" DECIMAL(10,8) NOT NULL,
    "longitude" DECIMAL(11,8) NOT NULL,
    "horario_funcionamento" VARCHAR(150),
    "regras_acesso" TEXT,
    "aceita_agendamento" BOOLEAN NOT NULL DEFAULT false,
    "status_validacao" VARCHAR(20) NOT NULL DEFAULT 'pendente',
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ecoponto_pkey" PRIMARY KEY ("id_ecoponto")
);

-- CreateTable
CREATE TABLE "categoria_material" (
    "id_categoria" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "icone_url" VARCHAR(255),
    "descricao_curta" TEXT,
    "pontos_por_kg" INTEGER NOT NULL,
    "fator_co2_por_kg" DECIMAL(6,2) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "categoria_material_pkey" PRIMARY KEY ("id_categoria")
);

-- CreateTable
CREATE TABLE "ecoponto_categoria" (
    "id_ecoponto" UUID NOT NULL,
    "id_categoria" INTEGER NOT NULL,
    "observacao_especifica" VARCHAR(150),

    CONSTRAINT "ecoponto_categoria_pkey" PRIMARY KEY ("id_ecoponto","id_categoria")
);

-- CreateTable
CREATE TABLE "descartes_registrados" (
    "id_descarte" UUID NOT NULL,
    "id_usuario" UUID NOT NULL,
    "id_ecoponto" UUID NOT NULL,
    "id_categoria" INTEGER NOT NULL,
    "peso_estimado_kg" DECIMAL(8,2) NOT NULL,
    "creditos_gerados" INTEGER NOT NULL,
    "co2_evitado_kg" DECIMAL(8,2) NOT NULL,
    "codigo_validacao" VARCHAR(30) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pendente',
    "observacao_usuario" TEXT,
    "data_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_validacao" TIMESTAMP(3),

    CONSTRAINT "descartes_registrados_pkey" PRIMARY KEY ("id_descarte")
);

-- CreateTable
CREATE TABLE "guia_descarte" (
    "id_guia" SERIAL NOT NULL,
    "id_categoria" INTEGER NOT NULL,
    "titulo_item" VARCHAR(150) NOT NULL,
    "como_preparar" TEXT NOT NULL,
    "o_que_nao_fazer" TEXT,
    "nivel_cuidado" VARCHAR(20) NOT NULL,
    "imagem_url" VARCHAR(255),

    CONSTRAINT "guia_descarte_pkey" PRIMARY KEY ("id_guia")
);

-- CreateTable
CREATE TABLE "parceiro_beneficio" (
    "id_beneficio" UUID NOT NULL,
    "titulo" VARCHAR(150) NOT NULL,
    "instituicao_parceira" VARCHAR(150) NOT NULL,
    "descricao" TEXT NOT NULL,
    "custo_creditos" INTEGER NOT NULL,
    "estoque_disponivel" INTEGER NOT NULL,
    "validade_ate" TIMESTAMP(3),
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "parceiro_beneficio_pkey" PRIMARY KEY ("id_beneficio")
);

-- CreateTable
CREATE TABLE "resgate_beneficio" (
    "id_resgate" UUID NOT NULL,
    "id_usuario" UUID NOT NULL,
    "id_beneficio" UUID NOT NULL,
    "creditos_debitados" INTEGER NOT NULL,
    "voucher_codigo" VARCHAR(30) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'ativo',
    "data_resgate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resgate_beneficio_pkey" PRIMARY KEY ("id_resgate")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_material_slug_key" ON "categoria_material"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "descartes_registrados_codigo_validacao_key" ON "descartes_registrados"("codigo_validacao");

-- CreateIndex
CREATE UNIQUE INDEX "resgate_beneficio_voucher_codigo_key" ON "resgate_beneficio"("voucher_codigo");

-- AddForeignKey
ALTER TABLE "ecoponto" ADD CONSTRAINT "ecoponto_id_gestor_fkey" FOREIGN KEY ("id_gestor") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ecoponto_categoria" ADD CONSTRAINT "ecoponto_categoria_id_ecoponto_fkey" FOREIGN KEY ("id_ecoponto") REFERENCES "ecoponto"("id_ecoponto") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ecoponto_categoria" ADD CONSTRAINT "ecoponto_categoria_id_categoria_fkey" FOREIGN KEY ("id_categoria") REFERENCES "categoria_material"("id_categoria") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "descartes_registrados" ADD CONSTRAINT "descartes_registrados_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "descartes_registrados" ADD CONSTRAINT "descartes_registrados_id_ecoponto_fkey" FOREIGN KEY ("id_ecoponto") REFERENCES "ecoponto"("id_ecoponto") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "descartes_registrados" ADD CONSTRAINT "descartes_registrados_id_categoria_fkey" FOREIGN KEY ("id_categoria") REFERENCES "categoria_material"("id_categoria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guia_descarte" ADD CONSTRAINT "guia_descarte_id_categoria_fkey" FOREIGN KEY ("id_categoria") REFERENCES "categoria_material"("id_categoria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resgate_beneficio" ADD CONSTRAINT "resgate_beneficio_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resgate_beneficio" ADD CONSTRAINT "resgate_beneficio_id_beneficio_fkey" FOREIGN KEY ("id_beneficio") REFERENCES "parceiro_beneficio"("id_beneficio") ON DELETE RESTRICT ON UPDATE CASCADE;

