-- Ejecutar UNA VEZ en la base techstore_db (después de schema.sql).
-- Contraseña del admin: Admin1!TechStore
-- Luego en Postman: POST /api/auth/login con ese email y contraseña.

INSERT INTO usuarios (email, password_hash, nombre_completo, tienda_id, activo)
VALUES (
  'admin@techstore.com',
  '$2b$12$zOnc9pYb4yyN2dfbTV2VWOpaqFwB.pmG.tza7vynyN/b8q30MOTXa',
  'Administrador TechStore',
  1,
  TRUE
)
ON CONFLICT (email) DO UPDATE SET
  password_hash = EXCLUDED.password_hash,
  nombre_completo = EXCLUDED.nombre_completo,
  tienda_id = EXCLUDED.tienda_id,
  activo = TRUE;

INSERT INTO usuario_roles (usuario_id, rol_id, asignado_por)
SELECT u.id, r.id, NULL
FROM usuarios u
CROSS JOIN roles r
WHERE u.email = 'admin@techstore.com' AND r.nombre = 'Admin'
ON CONFLICT (usuario_id, rol_id) DO NOTHING;
