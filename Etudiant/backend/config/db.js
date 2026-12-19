const pool = require('../../../admin/backend/src/config/pool.cjs');
async function testDbConnection() { await pool.query('SELECT current_database()'); }
module.exports = { pool, testDbConnection };
