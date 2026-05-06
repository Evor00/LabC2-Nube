const router = require('express').Router();
const ctrl = require('../controllers/usuarios.controller');
const { autenticar } = require('../middlewares/auth.middleware');
const { rbac } = require('../middlewares/rbac.middleware');
const { auditLog } = require('../middlewares/audit.middleware');

router.get('/',    autenticar, rbac('Admin'), ctrl.listar);
router.get('/:id', autenticar, ctrl.obtener);
router.put('/:id', autenticar, rbac('Admin'), auditLog('UPDATE_USUARIO','usuarios'), ctrl.actualizar);
router.post('/:id/roles',          autenticar, rbac('Admin'), auditLog('ASIGNAR_ROL','usuario_roles'), ctrl.asignarRol);
router.delete('/:id/roles/:rolId', autenticar, rbac('Admin'), auditLog('QUITAR_ROL','usuario_roles'),  ctrl.quitarRol);
module.exports = router;
