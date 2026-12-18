const { Pool } = require('pg');
require('dotenv').config();

const databaseConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.PGHOST || process.env.DB_HOST,
      port: Number(process.env.PGPORT || process.env.DB_PORT || 5432),
      database: process.env.PGDATABASE || process.env.DB_NAME,
      user: process.env.PGUSER || process.env.DB_USER,
      password: process.env.PGPASSWORD || process.env.DB_PASSWORD,
    };

if (
  !databaseConfig.connectionString &&
  (!databaseConfig.host || !databaseConfig.database || !databaseConfig.user || !databaseConfig.password)
) {
  throw new Error('Configurez les paramètres PostgreSQL du backend Admin dans backend/.env.');
}

const pool = new Pool({
  ...databaseConfig,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

pool.on('error', (err) => {
  console.error('Erreur inattendue sur le client PostgreSQL :', err);
});

async function testDbConnection() {
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW()');
    console.log('Connexion PostgreSQL établie avec succès.');
  } finally {
    client.release();
  }
}

module.exports = {
  pool,
  testDbConnection,
};