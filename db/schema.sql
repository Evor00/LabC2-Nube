-- TechStore - Esquema completo
CREATE TABLE IF NOT EXISTS tiendas (
  id             SERIAL PRIMARY KEY,
  nombre         VARCHAR(100) NOT NULL,
  ciudad         VARCHAR(100) NOT NULL,
  fecha_creacion TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roles (
  id             SERIAL PRIMARY KEY,
  nombre         VARCHAR(50) UNIQUE NOT NULL,
  descripcion    TEXT,
  fecha_creacion TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usuarios (
  id                SERIAL PRIMARY KEY,
  email             VARCHAR(255) UNIQUE NOT NULL,
  password_hash     VARCHAR(255) NOT NULL,
  nombre_completo   VARCHAR(150) NOT NULL,
  tienda_id         INT REFERENCES tiendas(id),
  mfa_habilitado    BOOLEAN DEFAULT FALSE,
  mfa_secret        VARCHAR(255),
  intentos_fallidos INT DEFAULT 0,
  bloqueado         BOOLEAN DEFAULT FALSE,
  activo            BOOLEAN DEFAULT TRUE,
  fecha_creacion    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usuario_roles (
  id               SERIAL PRIMARY KEY,
  usuario_id       INT REFERENCES usuarios(id) ON DELETE CASCADE,
  rol_id           INT REFERENCES roles(id) ON DELETE CASCADE,
  asignado_por     INT REFERENCES usuarios(id),
  fecha_asignacion TIMESTAMP DEFAULT NOW(),
  UNIQUE(usuario_id, rol_id)
);

CREATE TABLE IF NOT EXISTS productos (
  id                  SERIAL PRIMARY KEY,
  nombre              VARCHAR(200) NOT NULL,
  descripcion         TEXT,
  precio              NUMERIC(10,2) NOT NULL,
  stock               INT DEFAULT 0,
  categoria           VARCHAR(100),
  tienda_id           INT REFERENCES tiendas(id) NOT NULL,
  es_premium          BOOLEAN DEFAULT FALSE,
  creado_por          INT REFERENCES usuarios(id),
  fecha_creacion      TIMESTAMP DEFAULT NOW(),
  fecha_actualizacion TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id         SERIAL PRIMARY KEY,
  usuario_id INT REFERENCES usuarios(id),
  accion     VARCHAR(100),
  recurso    VARCHAR(100),
  recurso_id INT,
  detalle    JSONB,
  ip         VARCHAR(45),
  fecha      TIMESTAMP DEFAULT NOW()
);

-- Datos iniciales
INSERT INTO tiendas (nombre, ciudad) VALUES
  ('TechStore Lima Centro', 'Lima'),
  ('TechStore Miraflores',  'Lima'),
  ('TechStore Arequipa',    'Arequipa')
ON CONFLICT DO NOTHING;

INSERT INTO roles (nombre, descripcion) VALUES
  ('Admin',    'Acceso total al sistema'),
  ('Gerente',  'Gestiona productos de su tienda'),
  ('Empleado', 'Consulta y actualiza stock'),
  ('Auditor',  'Solo lectura, genera reportes')
ON CONFLICT DO NOTHING;
