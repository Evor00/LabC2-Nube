function validarPassword(p) {
  const errores = [];
  if (!p || p.length < 8)          errores.push('Mínimo 8 caracteres');
  if (!/[A-Z]/.test(p))            errores.push('Al menos una mayúscula');
  if (!/[0-9]/.test(p))            errores.push('Al menos un número');
  if (!/[!@#$%^&*()\-_=+\[\]{};:,.<>/?]/.test(p)) errores.push('Al menos un carácter especial');
  return { valido: errores.length === 0, errores };
}
module.exports = { validarPassword };
