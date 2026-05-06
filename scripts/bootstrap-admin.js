/**
 * Crea un usuario admin o promociona uno existente (sin pasar por la API RBAC).
 *
 * Uso:
 *   node scripts/bootstrap-admin.js promote tu@email.com
 *   node scripts/bootstrap-admin.js create admin@ejemplo.com "TuPasswordSegura" "Nombre Completo" [tienda_id]
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const ROUNDS = 12;

async function rolAdminId(client) {
  const { rows } = await client.query(`SELECT id FROM roles WHERE nombre = 'Admin' LIMIT 1`);
  if (!rows.length) throw new Error('No existe el rol "Admin" en la tabla roles. Ejecuta db/schema.sql primero.');
  return rows[0].id;
}

async function asignarAdmin(client, usuarioId) {
  const rid = await rolAdminId(client);
  await client.query(
    `INSERT INTO usuario_roles (usuario_id, rol_id, asignado_por) VALUES ($1, $2, NULL)
     ON CONFLICT (usuario_id, rol_id) DO NOTHING`,
    [usuarioId, rid]
  );
}

async function promote(email) {
  const client = await pool.connect();
  try {
    const { rows } = await client.query('SELECT id, email FROM usuarios WHERE email = $1', [email.trim()]);
    if (!rows.length) throw new Error(`No hay usuario con email: ${email}`);
    await asignarAdmin(client, rows[0].id);
    console.log(`OK — ${email} ahora tiene rol Admin. Cierra sesión en la app y vuelve a entrar.`);
  } finally {
    client.release();
    await pool.end();
  }
}

async function create(email, password, nombreCompleto, tiendaId) {
  if (!email || !password || !nombreCompleto) throw new Error('Faltan email, contraseña o nombre.');
  const hash = await bcrypt.hash(password, ROUNDS);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO usuarios (email, password_hash, nombre_completo, tienda_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email`,
      [email.trim(), hash, nombreCompleto.trim(), tiendaId != null ? parseInt(tiendaId, 10) : null]
    );
    let id;
    if (rows.length) {
      id = rows[0].id;
      console.log(`Usuario creado: ${email} (id=${id})`);
    } else {
      const r2 = await client.query('SELECT id FROM usuarios WHERE email = $1', [email.trim()]);
      id = r2.rows[0].id;
      console.log(`El email ya existía (id=${id}). Se asigna Admin si faltaba.`);
    }
    await asignarAdmin(client, id);
    await client.query('COMMIT');
    console.log('OK — Rol Admin asignado. Inicia sesión con ese usuario.');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

async function main() {
  const [cmd, a, b, c, d] = process.argv.slice(2);
  if (cmd === 'promote' && a) return promote(a);
  if (cmd === 'create' && a && b && c) return create(a, b, c, d);
  console.log(`
Uso:
  node scripts/bootstrap-admin.js promote <email>
  node scripts/bootstrap-admin.js create <email> <password> <nombre_completo> [tienda_id]

Ejemplos:
  node scripts/bootstrap-admin.js promote kevin@mail.com
  node scripts/bootstrap-admin.js create admin@local.dev "MiClave123!" "Admin Principal"
`);
  process.exit(1);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
