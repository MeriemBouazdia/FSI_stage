// All modules use the same database pool. No schema or data initialization.
const { Pool } = require('pg');
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env'), quiet: true });
if (!process.env.UPLOAD_DIR) process.env.UPLOAD_DIR = path.resolve(__dirname,'../../uploads');
else if (!path.isAbsolute(process.env.UPLOAD_DIR)) process.env.UPLOAD_DIR = path.resolve(__dirname,'../..',process.env.UPLOAD_DIR);
const name = process.env.PGDATABASE || process.env.DB_NAME || 'gestion_stages';
const connectionString = process.env.DATABASE_URL;
if (name !== 'gestion_stages' || (connectionString && decodeURIComponent(new URL(connectionString).pathname.slice(1)) !== 'gestion_stages')) {
  throw new Error('Only the existing gestion_stages database is supported.');
}
const pool = new Pool({
  ...(connectionString ? { connectionString } : {
    host: process.env.PGHOST || process.env.DB_HOST || 'localhost',
    port: Number(process.env.PGPORT || process.env.DB_PORT || 5432),
    database: name, user: process.env.PGUSER || process.env.DB_USER,
    password: process.env.PGPASSWORD || process.env.DB_PASSWORD,
  }),
  ...(process.env.PGSSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
  connectionTimeoutMillis: 5000,
  max: 15,
});
pool.on('error', err => console.error('PostgreSQL pool error:', err.code || err.name));
module.exports = pool;
