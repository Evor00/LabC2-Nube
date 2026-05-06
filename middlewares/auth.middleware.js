const jwt  = require('jsonwebtoken');
const pool = require('../config/db');

async function autenticar(req, res, next) {
  try {
    const h = req.headers.authorization;
    if (!h || !h.startsWith('Bearer ')) return res.status(401).json({ error: 'Token requerido' });
    const payload = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET);
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.nombre_completo, u.tienda_id, u.activo, u.bloqueado, r.nombre AS rol
       FROM usuarios u
       LEFT JOIN usuario_roles ur ON ur.usuario_id = u.id
       LEFT JOIN roles r ON r.id = ur.rol_id
       WHERE u.id = $1
       LIMIT 1`,
      [payload.userId]
    );
    if (!rows.length || !rows[0].activo) return res.status(401).json({ error: 'Usuario inactivo' });
    if (rows[0].bloqueado) return res.status(403).json({ error: 'Cuenta bloqueada' });
    req.usuario = {
      id: rows[0].id,
      email: rows[0].email,
      nombre_completo: rows[0].nombre_completo,
      tienda_id: rows[0].tienda_id,
      activo: rows[0].activo,
      bloqueado: rows[0].bloqueado,
      rol: rows[0].rol,
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') return res.status(401).json({ error: 'Token expirado' });
    return res.status(401).json({ error: 'Token inválido' });
  }
}

module.exports = { autenticar };
