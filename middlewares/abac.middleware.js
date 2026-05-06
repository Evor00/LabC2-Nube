const pool = require('../config/db');
const { evaluarPolitica } = require('../utils/policy-engine');

/** Solo nombres de columnas que el PUT puede enviar y que existen en productos */
function camposRealmenteModificados(body, filaDb) {
  const modificados = [];
  for (const k of Object.keys(body)) {
    if (!Object.prototype.hasOwnProperty.call(filaDb, k)) continue;
    const viejo = filaDb[k];
    let nuevo = body[k];
    switch (k) {
      case 'es_premium':
        nuevo = nuevo === true || nuevo === 'true';
        if (!!viejo !== nuevo) modificados.push(k);
        break;
      case 'tienda_id':
      case 'stock': {
        const n = parseInt(nuevo, 10);
        const v = parseInt(viejo, 10);
        if (n !== v) modificados.push(k);
        break;
      }
      case 'precio': {
        const n = parseFloat(nuevo);
        const v = parseFloat(viejo);
        if (n !== v) modificados.push(k);
        break;
      }
      case 'nombre':
      case 'descripcion':
      case 'categoria': {
        const n = String(nuevo ?? '').trim();
        const v = String(viejo ?? '').trim();
        if (n !== v) modificados.push(k);
        break;
      }
      default:
        break;
    }
  }
  return modificados;
}

function abacProductos(accion) {
  return async (req, res, next) => {
    try {
      const { rol, tienda_id } = req.usuario;
      let producto = null;
      if (accion === 'INSERT') {
        producto = { tienda_id: parseInt(req.body.tienda_id), es_premium: req.body.es_premium === true || req.body.es_premium === 'true' };
      } else {
        const { rows } = await pool.query('SELECT * FROM productos WHERE id = $1', [req.params.id]);
        if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
        producto = { tienda_id: rows[0].tienda_id, es_premium: rows[0].es_premium };
        req.productoActual = rows[0];
      }
      const campos =
        accion === 'UPDATE' ? camposRealmenteModificados(req.body, req.productoActual) : null;
      const r = evaluarPolitica({ rol, tienda_id }, accion, producto, campos);
      if (!r.permitido) return res.status(403).json({ error: r.razon });
      next();
    } catch (err) { next(err); }
  };
}
module.exports = { abacProductos };
