require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');

const indexRoutes = require('./src/routes/indexRoutes');
const authRoutes = require('./src/routes/authRoutes');
const ecopontoRoutes = require('./src/routes/ecopontoRoutes');
const descarteRoutes = require('./src/routes/descarteRoutes');
const beneficioRoutes = require('./src/routes/beneficioRoutes');

const app = express();

// Configuração do Template Engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src', 'views'));

// Middlewares para leitura de formulários HTML, JSON e arquivos estáticos (CSS/JS/Imagens)
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configuração de Sessão (Autenticação)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'ecoloop_senai_valinhos_2026_chave_secreta',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // 24 horas
    },
  })
);

// Disponibiliza o usuário logado globalmente para todas as views (.ejs)
app.use((req, res, next) => {
  res.locals.usuarioLogado = req.session.usuario || null;
  next();
});

// Registro das Rotas
app.use('/', indexRoutes);
app.use('/auth', authRoutes);
app.use('/ecopontos', ecopontoRoutes);
app.use('/descartes', descarteRoutes);
app.use('/beneficios', beneficioRoutes);

// Rota 404 para páginas não encontradas
app.use((req, res) => {
  res.status(404).send('Página não encontrada no Ecoloop.');
});

// Inicialização do Servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor Ecoloop rodando em http://localhost:${PORT}`);
});