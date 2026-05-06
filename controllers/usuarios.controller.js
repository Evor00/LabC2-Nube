const pool = require('../config/db');

async function listar(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.nombre_completo, u.tienda_id, t.nombre AS tienda,
              u.mfa_habilitado, u.activo, u.bloqueado, u.fecha_creacion,
              COALESCE(json_agg(r.nombre) FILTER (WHERE r.nombre IS NOT NULL), '[]') AS roles
       FROM usuarios u
       LEFT JOIN tiendas t ON t.id = u.tienda_id
       LEFT JOIN usuario_roles ur ON ur.usuario_id = u.id
       LEFT JOIN roles r ON r.id = ur.rol_id
       GROUP BY u.id, t.nombre ORDER BY u.id`
    );
    return res.json({ data: rows });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function obtener(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.nombre_completo, u.tienda_id, t.nombre AS tienda,
              u.mfa_habilitado, u.activo, u.bloqueado, u.fecha_creacion,
              COALESCE(json_agg(r.nombre) FILTER (WHERE r.nombre IS NOT NULL), '[]') AS roles
       FROM usuarios u
       LEFT JOIN tiendas t ON t.id = u.tienda_id
       LEFT JOIN usuario_roles ur ON ur.usuario_id = u.id
       LEFT JOIN roles r ON r.id = ur.rol_id
       WHERE u.id=$1 GROUP BY u.id, t.nombre`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    return res.json({ data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function actualizar(req, res) {
  try {
    const { nombre_completo, tienda_id, activo, bloqueado } = req.body;
    const { rows } = await pool.query(
      `UPDATE usuarios SET nombre_completo=COALESCE($1,nombre_completo), tienda_id=COALESCE($2,tienda_id),
       activo=COALESCE($3,activo), bloqueado=COALESCE($4,bloqueado) WHERE id=$5 RETURNING id,email,nombre_completo,tienda_id,activo,bloqueado`,
      [nombre_completo||null, tienda_id||null, activo??null, bloqueado??null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    return res.json({ mensaje: 'Usuario actualizado', data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function asignarRol(req, res) {
  try {
    const { rol_id } = req.body;
    if (!rol_id) return res.status(400).json({ error: 'rol_id requerido' });
    const { rows } = await pool.query(
      'INSERT INTO usuario_roles (usuario_id, rol_id, asignado_por) VALUES ($1,$2,$3) ON CONFLICT (usuario_id,rol_id) DO NOTHING RETURNING *',
      [req.params.id, rol_id, req.usuario.id]
    );
    return res.status(201).json({ mensaje: 'Rol asignado', data: rows[0] || null });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function quitarRol(req, res) {
  try {
    const { rows } = await pool.query('DELETE FROM usuario_roles WHERE usuario_id=$1 AND rol_id=$2 RETURNING *', [req.params.id, req.params.rolId]);
    if (!rows.length) return res.status(404).json({ error: 'Asignación no encontrada' });
    return res.json({ mensaje: 'Rol removido' });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

module.exports = { listar, obtener, actualizar, asignarRol, quitarRol };
