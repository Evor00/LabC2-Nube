// routes/auth.routes.js
const r1 = require('express').Router();
const ac = require('../controllers/auth.controller');
const { autenticar } = require('../middlewares/auth.middleware');

// GET solo para documentación: el navegador no puede hacer login/registro aquí (eso es POST + JSON).
r1.get('/', (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  res.json({
    recurso: '/api/auth',
    aviso:
      'Los métodos útiles son POST con Content-Type: application/json. Si ves "Cannot GET", antes no existía esta ruta GET.',
    endpoints: [
      { metodo: 'POST', path: '/api/auth/registro', body: { email: 'string', password: 'string', nombre_completo: 'string', tienda_id: 'number opcional' } },
      { metodo: 'POST', path: '/api/auth/login', body: { email: 'string', password: 'string' } },
      { metodo: 'POST', path: '/api/auth/mfa/verificar', body: { userId: 'number', codigo: 'string', metodo: 'email | totp opcional' } },
      { metodo: 'POST', path: '/api/auth/mfa/activar', headers: { Authorization: 'Bearer <JWT>' } },
      { metodo: 'GET', path: '/api/auth/me', headers: { Authorization: 'Bearer <JWT>' } },
    ],
    indice_api: `${base}/api`,
  });
});

r1.post('/registro', ac.registro);
r1.post('/login', ac.login);
r1.post('/mfa/verificar', ac.verificarMFA);
r1.post('/mfa/activar', autenticar, ac.activarMFA);
r1.get('/me', autenticar, ac.perfil);
module.exports = r1;
