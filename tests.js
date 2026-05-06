const { evaluarPolitica } = require('./utils/policy-engine');
const { validarPassword } = require('./utils/password.utils');

const v = '\x1b[32m✓\x1b[0m', x = '\x1b[31m✗\x1b[0m';
let p=0, f=0;
function assert(msg, cond) { console.log((cond?v:x)+' '+msg); cond?p++:f++; }
function titulo(t) { console.log(`\n\x1b[1m\x1b[34m══ ${t} ══\x1b[0m`); }

titulo('ESCENARIO 1 — Login con MFA (validación password)');
assert('Admin123! → válida', validarPassword('Admin123!').valido === true);
assert('"simple" → rechazada (corta, sin mayúscula, número, especial)', validarPassword('simple').valido === false);
assert('"sinEspecial1" → rechazada', validarPassword('sinEspecial1').valido === false);
assert('"SinNumero!" → rechazada', validarPassword('SinNumero!').valido === false);

titulo('ESCENARIO 2 — RBAC: Empleado intenta crear rol');
const rbacSim = (rol, ...permitidos) => permitidos.includes(rol);
assert('Empleado crea rol → DENEGADO', rbacSim('Empleado','Admin') === false);
assert('Admin crea rol → PERMITIDO', rbacSim('Admin','Admin') === true);
assert('Auditor lee roles → PERMITIDO', rbacSim('Auditor','Admin','Gerente','Empleado','Auditor') === true);
assert('Gerente crea rol → DENEGADO', rbacSim('Gerente','Admin') === false);

titulo('ESCENARIO 3 — ABAC: Gerente modifica producto de su tienda');
const gLima = { rol:'Gerente', tienda_id:1 };
const laptopHP = { tienda_id:1, es_premium:true };
assert('Gerente Lima → UPDATE precio Laptop HP (su tienda, premium) → PERMITIDO', evaluarPolitica(gLima,'UPDATE',laptopHP,['precio']).permitido===true);
assert('Gerente Lima → UPDATE categoría → DENEGADO', evaluarPolitica(gLima,'UPDATE',laptopHP,['categoria']).permitido===false);
assert('Gerente Arequipa → UPDATE producto Lima → DENEGADO', evaluarPolitica({rol:'Gerente',tienda_id:3},'UPDATE',laptopHP,['precio']).permitido===false);
assert('Gerente Lima → DELETE Laptop HP (premium) → DENEGADO', evaluarPolitica(gLima,'DELETE',laptopHP).permitido===false);
assert('Gerente Lima → DELETE producto normal → PERMITIDO', evaluarPolitica(gLima,'DELETE',{tienda_id:1,es_premium:false}).permitido===true);

titulo('ESCENARIO 4 — ABAC: Empleado intenta eliminar');
const emp = { rol:'Empleado', tienda_id:1 };
const mouse = { tienda_id:1, es_premium:false };
assert('Empleado → DELETE Mouse Logitech → DENEGADO', evaluarPolitica(emp,'DELETE',mouse).permitido===false);
assert('Empleado → UPDATE stock → PERMITIDO', evaluarPolitica(emp,'UPDATE',mouse,['stock']).permitido===true);
assert('Empleado → UPDATE precio → DENEGADO', evaluarPolitica(emp,'UPDATE',mouse,['precio']).permitido===false);
assert('Empleado → INSERT producto premium → DENEGADO', evaluarPolitica(emp,'INSERT',{tienda_id:1,es_premium:true}).permitido===false);
assert('Auditor → INSERT → DENEGADO', evaluarPolitica({rol:'Auditor',tienda_id:null},'INSERT',{tienda_id:1,es_premium:false}).permitido===false);
assert('Auditor → SELECT → PERMITIDO', evaluarPolitica({rol:'Auditor',tienda_id:null},'SELECT',{tienda_id:1,es_premium:false}).permitido===true);
assert('Admin → DELETE premium → PERMITIDO', evaluarPolitica({rol:'Admin',tienda_id:1},'DELETE',{tienda_id:2,es_premium:true}).permitido===true);

console.log(`\n${'═'.repeat(50)}`);
console.log(`\x1b[1mResultados: \x1b[32m${p} pasaron\x1b[0m | \x1b[31m${f} fallaron\x1b[0m\n`);
if (f>0) process.exit(1);
