const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
module.exports = {
  db: { query: (text, params) => pool.query(text, params) },
  pool
};
