function rbac(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.rol))
      return res.status(403).json({ error: `Acceso denegado. Se requiere: ${roles.join(' o ')}`, tuRol: req.usuario.rol });
    next();
  };
}
module.exports = { rbac };
