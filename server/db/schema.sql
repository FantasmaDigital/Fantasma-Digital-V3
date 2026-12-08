-- Inferido de la consulta INSERT de la V2. Si la tabla ya existe, no se modifica.
CREATE TABLE IF NOT EXISTS project_forms (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(120) NOT NULL,
  email        VARCHAR(160) NOT NULL,
  company      VARCHAR(120) NULL,
  project_type JSON         NOT NULL,
  description  TEXT         NULL,
  budget_range VARCHAR(40)  NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4;
