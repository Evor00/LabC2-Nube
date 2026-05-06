const pool = require('../config/db');

async function listar(req, res) {
  try {
    const { rows } = await pool.query('SELECT id, nombre, descripcion, fecha_creacion FROM roles ORDER BY id');
    return res.json({ data: rows });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function obtener(req, res) {
  try {
    const { rows } = await pool.query('SELECT * FROM roles WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Rol no encontrado' });
    return res.json({ data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function crear(req, res) {
  try {
    const { nombre, descripcion } = req.body;
    if (!nombre) return res.status(400).json({ error: 'Nombre requerido' });
    const { rows } = await pool.query('INSERT INTO roles (nombre, descripcion) VALUES ($1,$2) RETURNING *', [nombre, descripcion || null]);
    return res.status(201).json({ mensaje: 'Rol creado', data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un rol con ese nombre' });
    return res.status(500).json({ error: err.message });
  }
}

async function actualizar(req, res) {
  try {
    const { nombre, descripcion } = req.body;
    const { rows } = await pool.query(
      'UPDATE roles SET nombre=COALESCE($1,nombre), descripcion=COALESCE($2,descripcion) WHERE id=$3 RETURNING *',
      [nombre || null, descripcion || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Rol no encontrado' });
    return res.json({ mensaje: 'Rol actualizado', data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function eliminar(req, res) {
  try {
    const { rows: asig } = await pool.query('SELECT COUNT(*) FROM usuario_roles WHERE rol_id=$1', [req.params.id]);
    if (parseInt(asig[0].count) > 0) return res.status(409).json({ error: 'No se puede eliminar: tiene usuarios asignados' });
    const { rows } = await pool.query('DELETE FROM roles WHERE id=$1 RETURNING id, nombre', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Rol no encontrado' });
    return res.json({ mensaje: 'Rol eliminado', data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

module.exports = { listar, obtener, crear, actualizar, eliminar };
