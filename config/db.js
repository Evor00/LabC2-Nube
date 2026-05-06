const { Pool } = require('pg');
require('dotenv').config();

// pg ignora password vacío ('') y usa null → SCRAM falla con "client password must be a string"
const rawPwd = process.env.DB_PASSWORD;
const password =
  rawPwd !== undefined && rawPwd !== null && String(rawPwd).trim() !== ''
    ? String(rawPwd).trim()
    : null;

if (!password) {
  console.error(
    '\n[TechStore] DB_PASSWORD no está definida o está vacía en .env.\n' +
      'Con PostgreSQL (SCRAM) debes indicar la contraseña del usuario, por ejemplo:\n' +
      '  DB_PASSWORD=la_contraseña_que_pusiste_al_instalar_PostgreSQL\n\n'
  );
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'techstore_db',
  user: process.env.DB_USER || 'postgres',
  ...(password ? { password } : {}),
  max: 10,
});
pool.on('error', (err) => console.error('[DB Error]', err.message));
module.exports = pool;
