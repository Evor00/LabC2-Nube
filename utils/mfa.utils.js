const speakeasy  = require('speakeasy');
const nodemailer = require('nodemailer');

const codigosPendientes = new Map();

function generarSecretoTOTP(email) {
  const issuer = process.env.MFA_ISSUER || 'TechStore';
  const s = speakeasy.generateSecret({ name: `${issuer} (${email})`, issuer, length: 20 });
  return { secret: s.base32, otpauthUrl: s.otpauth_url };
}

function verificarTOTP(secret, token) {
  return speakeasy.totp.verify({ secret, encoding: 'base32', token: String(token), window: 1 });
}

function generarCodigoEmail() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function guardarCodigoEmail(userId, codigo) {
  codigosPendientes.set(String(userId), { codigo, expira: Date.now() + 5 * 60 * 1000, intentos: 0 });
}

function verificarCodigoEmail(userId, codigoIngresado) {
  const e = codigosPendientes.get(String(userId));
  if (!e) return { valido: false, razon: 'Código no encontrado o expirado' };
  if (Date.now() > e.expira) { codigosPendientes.delete(String(userId)); return { valido: false, razon: 'Código expirado' }; }
  e.intentos++;
  if (e.intentos > 3) { codigosPendientes.delete(String(userId)); return { valido: false, razon: 'Máximo 3 intentos superado' }; }
  if (e.codigo !== String(codigoIngresado)) return { valido: false, razon: `Código incorrecto (${e.intentos}/3)` };
  codigosPendientes.delete(String(userId));
  return { valido: true };
}

async function enviarCodigoPorEmail(email, codigo) {
  const t = nodemailer.createTransport({
    host: process.env.EMAIL_HOST, port: parseInt(process.env.EMAIL_PORT) || 587, secure: false,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  await t.sendMail({
    from: `"TechStore" <${process.env.EMAIL_USER}>`, to: email,
    subject: 'Código MFA - TechStore',
    html: `<div style="font-family:Arial;padding:20px"><h2>🔐 Código MFA</h2><p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#e63946">${codigo}</p><p>Válido por 5 minutos.</p></div>`,
  });
}

module.exports = { generarSecretoTOTP, verificarTOTP, generarCodigoEmail, guardarCodigoEmail, verificarCodigoEmail, enviarCodigoPorEmail };
