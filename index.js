require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const path      = require('path');
const rateLimit = require('express-rate-limit');
const pool      = require('./config/db');
const { autenticar } = require('./middlewares/auth.middleware');
const { rbac }       = require('./middlewares/rbac.middleware');

const app = express();

// ── Middlewares globales ──────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Rate limiting
app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000, max: 20,
  message: { error: 'Demasiados intentos. Espera 15 minutos.' }
}));
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, max: 200,
  message: { error: 'Demasiadas peticiones.' }
}));

// Punto de entrada GET /api y /api/ (evita "Cannot GET /api")
const apiInfo = (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  res.json({
    app: 'TechStore API',
    version: '1.0.0',
    descripcion: 'Inventario con JWT, MFA, RBAC y ABAC',
    salud: `${base}/health`,
    interfaz: `${base}/`,
    rutas: {
      auth: {
        base: `${base}/api/auth`,
        metodos: ['POST /registro', 'POST /login', 'POST /mfa/verificar', 'POST /mfa/activar (JWT)', 'GET /me (JWT)']
      },
      roles: { base: `${base}/api/roles`, notas: 'GET público autenticado; crear/editar/borrar solo Admin' },
      usuarios: { base: `${base}/api/usuarios`, notas: 'Mayoría de operaciones solo Admin' },
      productos: { base: `${base}/api/productos`, auditLog: `${base}/api/productos/audit-log (Admin/Auditor)` }
    }
  });
};
app.get('/api', apiInfo);
app.get('/api/', apiInfo);

// ── API Routes ────────────────────────────────────────────────
app.use('/api/auth',     require('./routes/auth.routes'));
app.use('/api/roles',    require('./routes/roles.routes'));
app.use('/api/usuarios', require('./routes/usuarios.routes'));

// Audit log endpoint (Admin only)
app.get('/api/productos/audit-log', autenticar, rbac('Admin','Auditor'), async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT al.*, u.nombre_completo, u.email FROM audit_log al
       LEFT JOIN usuarios u ON u.id=al.usuario_id
       ORDER BY al.fecha DESC LIMIT 100`
    );
    res.json({ data: rows });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

app.use('/api/productos', require('./routes/productos.routes'));

// ── Páginas HTML ──────────────────────────────────────────────
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/dashboard.html', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));

// Health check
app.get('/health', (req, res) => res.json({ estado: 'OK', app: 'TechStore API', fecha: new Date() }));

// ── Error handler ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ── Servidor ──────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 TechStore corriendo en http://localhost:${PORT}`);
  console.log(`📋 Interfaz web: http://localhost:${PORT}`);
  console.log(`🔐 API base:     http://localhost:${PORT}/api\n`);
});

module.exports = app;
