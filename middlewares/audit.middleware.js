const pool = require('../config/db');
function auditLog(accion, recurso) {
  return (req, res, next) => {
    const orig = res.json.bind(res);
    res.json = async (body) => {
      if (res.statusCode < 400 && req.usuario) {
        try {
          await pool.query(
            'INSERT INTO audit_log (usuario_id, accion, recurso, recurso_id, detalle, ip) VALUES ($1,$2,$3,$4,$5,$6)',
            [req.usuario.id, accion, recurso, body?.data?.id || req.params?.id || null, JSON.stringify({ body: req.body }), req.ip]
          );
        } catch (_) {}
      }
      return orig(body);
    };
    next();
  };
}
module.exports = { auditLog };
