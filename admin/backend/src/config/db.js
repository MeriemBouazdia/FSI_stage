import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();
const { Pool } = pg;
const databaseConfig = process.env.PGDATABASE
  ? {
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      database: process.env.PGDATABASE,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
    }
  : { connectionString: process.env.DATABASE_URL };

export const pool = new Pool({
  ...databaseConfig,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
});
