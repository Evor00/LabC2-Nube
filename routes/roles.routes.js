const router = require('express').Router();
const ctrl = require('../controllers/roles.controller');
const { autenticar } = require('../middlewares/auth.middleware');
const { rbac } = require('../middlewares/rbac.middleware');
const { auditLog } = require('../middlewares/audit.middleware');

router.get('/',     autenticar, ctrl.listar);
router.get('/:id',  autenticar, ctrl.obtener);
router.post('/',    autenticar, rbac('Admin'), auditLog('CREATE_ROL','roles'),  ctrl.crear);
router.put('/:id',  autenticar, rbac('Admin'), auditLog('UPDATE_ROL','roles'),  ctrl.actualizar);
router.delete('/:id', autenticar, rbac('Admin'), auditLog('DELETE_ROL','roles'), ctrl.eliminar);
module.exports = router;
