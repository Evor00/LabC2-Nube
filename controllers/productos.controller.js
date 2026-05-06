const pool = require('../config/db');

/** Columnas que un PUT puede tocar (evita claves arbitrarias en el SET). */
const CAMPOS_PRODUCTO_EDITABLES = ['nombre', 'descripcion', 'precio', 'stock', 'categoria', 'tienda_id', 'es_premium'];

async function listar(req, res) {
  try {
    const { rol, tienda_id } = req.usuario;
    let query, params;
    if (rol === 'Admin' || rol === 'Auditor') {
      query = `SELECT p.*, t.nombre AS tienda_nombre FROM productos p JOIN tiendas t ON t.id=p.tienda_id ORDER BY p.id`;
      params = [];
    } else {
      query = `SELECT p.*, t.nombre AS tienda_nombre FROM productos p JOIN tiendas t ON t.id=p.tienda_id WHERE p.tienda_id=$1 ORDER BY p.id`;
      params = [tienda_id];
    }
    const { rows } = await pool.query(query, params);
    return res.json({ data: rows, total: rows.length });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function obtener(req, res) {
  try {
    const { rows } = await pool.query(
      'SELECT p.*, t.nombre AS tienda_nombre FROM productos p JOIN tiendas t ON t.id=p.tienda_id WHERE p.id=$1', [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
    return res.json({ data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function crear(req, res) {
  try {
    const { nombre, descripcion, precio, stock, categoria, tienda_id, es_premium } = req.body;
    if (!nombre || precio === undefined || !tienda_id) return res.status(400).json({ error: 'nombre, precio y tienda_id son obligatorios' });
    const { rows } = await pool.query(
      'INSERT INTO productos (nombre, descripcion, precio, stock, categoria, tienda_id, es_premium, creado_por) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
      [nombre, descripcion||null, precio, stock||0, categoria||null, tienda_id, es_premium||false, req.usuario.id]
    );
    return res.status(201).json({ mensaje: 'Producto creado', data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function actualizar(req, res) {
  try {
    const { rol } = req.usuario;
    let keys = Object.keys(req.body || {}).filter((k) => CAMPOS_PRODUCTO_EDITABLES.includes(k));
    if (rol === 'Empleado') keys = keys.filter((k) => k === 'stock');
    else if (rol === 'Gerente') keys = keys.filter((k) => k !== 'categoria');
    if (!keys.length) return res.status(400).json({ error: 'No hay campos para actualizar' });
    const vals = keys.map((k) => req.body[k]);
    const set = keys.map((c, i) => `${c}=$${i + 1}`).join(', ');
    const { rows } = await pool.query(
      `UPDATE productos SET ${set}, fecha_actualizacion=NOW() WHERE id=$${keys.length + 1} RETURNING *`,
      [...vals, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
    return res.json({ mensaje: 'Producto actualizado', data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function eliminar(req, res) {
  try {
    const { rows } = await pool.query('DELETE FROM productos WHERE id=$1 RETURNING id, nombre', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
    return res.json({ mensaje: 'Producto eliminado', data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function listarTiendas(req, res) {
  try {
    const { rows } = await pool.query('SELECT * FROM tiendas ORDER BY id');
    return res.json({ data: rows });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function listarAudit(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT al.*, u.nombre_completo, u.email FROM audit_log al
       LEFT JOIN usuarios u ON u.id=al.usuario_id
       ORDER BY al.fecha DESC LIMIT 100`
    );
    return res.json({ data: rows });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

module.exports = { listar, obtener, crear, actualizar, eliminar, listarTiendas, listarAudit };
