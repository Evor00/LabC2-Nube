const router = require('express').Router();
const ctrl = require('../controllers/productos.controller');
const { autenticar } = require('../middlewares/auth.middleware');
const { rbac } = require('../middlewares/rbac.middleware');
const { abacProductos } = require('../middlewares/abac.middleware');
const { auditLog } = require('../middlewares/audit.middleware');

router.get('/',     autenticar, ctrl.listar);
router.get('/:id',  autenticar, abacProductos('SELECT'), ctrl.obtener);
router.post('/',    autenticar, rbac('Admin','Gerente','Empleado'), abacProductos('INSERT'), auditLog('CREATE_PRODUCTO','productos'), ctrl.crear);
router.put('/:id',  autenticar, rbac('Admin','Gerente','Empleado'), abacProductos('UPDATE'), auditLog('UPDATE_PRODUCTO','productos'), ctrl.actualizar);
router.delete('/:id', autenticar, rbac('Admin','Gerente'), abacProductos('DELETE'), auditLog('DELETE_PRODUCTO','productos'), ctrl.eliminar);
module.exports = router;
