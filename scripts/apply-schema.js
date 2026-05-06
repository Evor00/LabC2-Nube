/**
 * Aplica db/schema.sql contra la base indicada en .env (DB_*).
 * El servidor NO ejecuta esto al arrancar; hay que lanzarlo una vez (o tras borrar tablas).
 *
 *   npm run db:init
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

function splitSql(sql) {
  const noComments = sql.replace(/--[^\n]*/g, '');
  return noComments
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function main() {
  const file = path.join(__dirname, '..', 'db', 'schema.sql');
  if (!fs.existsSync(file)) {
    console.error('No se encuentra:', file);
    process.exit(1);
  }
  const sql = fs.readFileSync(file, 'utf8');
  const statements = splitSql(sql);
  const client = await pool.connect();
  try {
    for (const st of statements) {
      await client.query(st + ';');
    }
    console.log(`OK — ${statements.length} sentencias ejecutadas en "${process.env.DB_NAME || 'techstore_db'}".`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
