const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const qrcode = require('qrcode');
const pool   = require('../config/db');
const { validarPassword } = require('../utils/password.utils');
const { generarSecretoTOTP, verificarTOTP, generarCodigoEmail, guardarCodigoEmail, verificarCodigoEmail, enviarCodigoPorEmail } = require('../utils/mfa.utils');

const sesionesMFA = new Map();

function generarJWT(u) {
  return jwt.sign({ userId: u.id, rol: u.rol || null }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
}

async function registro(req, res) {
  try {
    const { email, password, nombre_completo, tienda_id } = req.body;
    if (!email || !password || !nombre_completo) return res.status(400).json({ error: 'Email, password y nombre son obligatorios' });
    const { valido, errores } = validarPassword(password);
    if (!valido) return res.status(400).json({ error: 'Contraseña insegura', errores });
    const existe = await pool.query('SELECT id FROM usuarios WHERE email = $1', [email]);
    if (existe.rows.length) return res.status(409).json({ error: 'El email ya está registrado' });
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(
      'INSERT INTO usuarios (email, password_hash, nombre_completo, tienda_id) VALUES ($1,$2,$3,$4) RETURNING id, email, nombre_completo, tienda_id',
      [email, hash, nombre_completo, tienda_id || null]
    );
    return res.status(201).json({ mensaje: 'Usuario registrado exitosamente', data: rows[0] });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email y contraseña requeridos' });
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.password_hash, u.nombre_completo, u.tienda_id,
              u.mfa_habilitado, u.mfa_secret, u.intentos_fallidos, u.bloqueado, u.activo,
              r.nombre AS rol
       FROM usuarios u
       LEFT JOIN usuario_roles ur ON ur.usuario_id = u.id
       LEFT JOIN roles r ON r.id = ur.rol_id
       WHERE u.email = $1 LIMIT 1`, [email]
    );
    const u = rows[0];
    if (!u || !u.activo) return res.status(401).json({ error: 'Credenciales inválidas' });
    if (u.bloqueado) return res.status(403).json({ error: 'Cuenta bloqueada. Contacta al administrador' });
    const ok = await bcrypt.compare(password, u.password_hash);
    if (!ok) {
      const intentos = u.intentos_fallidos + 1;
      const bloquear = intentos >= 5;
      await pool.query('UPDATE usuarios SET intentos_fallidos=$1, bloqueado=$2 WHERE id=$3', [intentos, bloquear, u.id]);
      if (bloquear) return res.status(403).json({ error: 'Cuenta bloqueada tras 5 intentos fallidos' });
      return res.status(401).json({ error: 'Credenciales inválidas', intentos: `${intentos}/5` });
    }
    await pool.query('UPDATE usuarios SET intentos_fallidos=0 WHERE id=$1', [u.id]);
    if (!u.mfa_habilitado) {
      return res.json({ mensaje: 'Login exitoso', token: generarJWT(u), rol: u.rol, nombre: u.nombre_completo });
    }
    sesionesMFA.set(String(u.id), { userId: u.id, rol: u.rol });
    const codigo = generarCodigoEmail();
    guardarCodigoEmail(u.id, codigo);
    try { await enviarCodigoPorEmail(u.email, codigo); } catch (_) { console.warn('[MFA dev] Código:', codigo); }
    return res.json({ mensaje: 'Credenciales válidas. Se requiere MFA', mfa: true, userId: u.id });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function verificarMFA(req, res) {
  try {
    const { userId, codigo, metodo } = req.body;
    if (!userId || !codigo) return res.status(400).json({ error: 'userId y codigo requeridos' });
    const sesion = sesionesMFA.get(String(userId));
    if (!sesion) return res.status(401).json({ error: 'Sesión MFA no encontrada. Vuelve a hacer login' });
    const { rows } = await pool.query('SELECT id, email, nombre_completo, mfa_secret FROM usuarios WHERE id=$1', [userId]);
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    const u = rows[0];
    let valido = false;
    if (metodo === 'totp' && u.mfa_secret) {
      valido = verificarTOTP(u.mfa_secret, codigo);
    } else {
      const r = verificarCodigoEmail(userId, codigo);
      if (!r.valido) return res.status(401).json({ error: r.razon });
      valido = true;
    }
    if (!valido) return res.status(401).json({ error: 'Código MFA incorrecto' });
    sesionesMFA.delete(String(userId));
    const token = generarJWT({ ...u, rol: sesion.rol });
    return res.json({ mensaje: 'Acceso concedido', token, rol: sesion.rol, nombre: u.nombre_completo });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

async function activarMFA(req, res) {
  try {
    const { id, email } = req.usuario;
    const { secret, otpauthUrl } = generarSecretoTOTP(email);
    await pool.query('UPDATE usuarios SET mfa_habilitado=TRUE, mfa_secret=$1 WHERE id=$2', [secret, id]);
    const qr = await qrcode.toDataURL(otpauthUrl);
    return res.json({ mensaje: 'MFA activado', qr, secret });
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

/** Perfil actual (rol leído de BD; útil tras asignar rol sin volver a loguear). */
async function perfil(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.nombre_completo, u.tienda_id, u.mfa_habilitado, r.nombre AS rol
       FROM usuarios u
       LEFT JOIN usuario_roles ur ON ur.usuario_id = u.id
       LEFT JOIN roles r ON r.id = ur.rol_id
       WHERE u.id = $1
       LIMIT 1`,
      [req.usuario.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    return res.json({ data: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = { registro, login, verificarMFA, activarMFA, perfil };
