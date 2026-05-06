/**
 * ABAC productos — alineado a reglas:
 * SELECT: Admin/Auditor todos; Gerente/Empleado solo su tienda.
 * INSERT: Admin cualquier tienda; Gerente solo su tienda; Empleado solo no premium en su tienda; Auditor no.
 * UPDATE: Admin todo; Gerente todo excepto categoría (misma tienda); Empleado solo stock (misma tienda); Auditor no.
 * DELETE: Admin cualquiera; Gerente solo no premium de su tienda; Empleado/Auditor no.
 */
function evaluarPolitica(usuario, accion, producto = null, campos = null) {
  const { rol, tienda_id } = usuario;
  const ok = (r = 'Acceso permitido') => ({ permitido: true, razon: r });
  const no = (r) => ({ permitido: false, razon: r });

  switch (accion) {
    case 'SELECT':
      if (rol === 'Admin' || rol === 'Auditor') return ok();
      if ((rol === 'Gerente' || rol === 'Empleado') && producto.tienda_id === tienda_id) return ok();
      return no('Solo puedes consultar productos de tu tienda');

    case 'INSERT':
      if (rol === 'Auditor') return no('Los auditores no pueden crear productos');
      if (rol === 'Admin') return ok();
      if (rol === 'Gerente') {
        if (producto.tienda_id !== tienda_id) return no('Solo puedes crear productos en tu tienda');
        return ok();
      }
      if (rol === 'Empleado') {
        if (producto.tienda_id !== tienda_id) return no('Solo puedes crear productos en tu tienda');
        if (producto.es_premium) return no('Los empleados solo pueden crear productos no premium en su tienda');
        return ok();
      }
      return no('Rol no autorizado');

    case 'UPDATE':
      if (rol === 'Auditor') return no('Los auditores no pueden modificar productos');
      if (rol === 'Admin') return ok();
      if (rol === 'Gerente') {
        if (producto.tienda_id !== tienda_id) return no('Solo puedes modificar productos de tu tienda');
        if (campos && campos.includes('categoria')) return no('Los gerentes no pueden modificar la categoría');
        return ok();
      }
      if (rol === 'Empleado') {
        if (producto.tienda_id !== tienda_id) return no('Solo puedes modificar productos de tu tienda');
        const noPermitidos = (campos || []).filter((c) => c !== 'stock');
        if (noPermitidos.length > 0) {
          return no(`Los empleados solo pueden modificar el stock. No permitido: ${noPermitidos.join(', ')}`);
        }
        return ok();
      }
      return no('Rol no autorizado');

    case 'DELETE':
      if (rol === 'Empleado') return no('Los empleados no pueden eliminar productos');
      if (rol === 'Auditor') return no('Los auditores no pueden eliminar productos');
      if (rol === 'Admin') return ok();
      if (rol === 'Gerente') {
        if (producto.tienda_id !== tienda_id) return no('Solo puedes eliminar productos de tu tienda');
        if (producto.es_premium) return no('Los gerentes no pueden eliminar productos premium');
        return ok();
      }
      return no('Rol no autorizado');

    default: return no(`Acción desconocida: ${accion}`);
  }
}

module.exports = { evaluarPolitica };
