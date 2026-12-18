const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testDbConnection } = require('./config/db');
const notificationRoutes = require('./routes/notificationRoutes');
const adminApiProxy = require('./middleware/adminApiProxy');

const app = express();
const PORT = Number(process.env.PORT) || 5001;

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET doit correspondre à celui du backend Admin.');
}

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use('/api/admin', adminApiProxy);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'OK', service: 'FSI Stage Student API' });
});

app.use('/api/notifications', notificationRoutes);

app.use((err, _req, res, _next) => {
  const status = Number.isInteger(err?.status) ? err.status : 500;
  if (status >= 500) {
    console.error('Unhandled server error:', err);
  }
  return res
    .status(status)
    .json({ message: status >= 500 ? 'Erreur interne du serveur.' : err.message });
});

async function startServer() {
  try {
    await testDbConnection();
  } catch (err) {
    console.warn('Avertissement : connexion PostgreSQL non vérifiée au démarrage :', err.message);
  }

  app.listen(PORT, () => {
    console.log(`API Étudiant démarrée sur http://localhost:${PORT}`);
  });
}

startServer();