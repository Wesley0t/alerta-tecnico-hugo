-- ============================================================================
-- AlertaTécnico (ISP) — Schema Dedicado PostgreSQL
-- ============================================================================
-- Execute conectado ao banco `alerta_tecnico`:
--   psql -U alerta_app -d alerta_tecnico -f 01_schema.sql
-- ============================================================================

BEGIN;

-- 1. Função automática para atualizar updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Tabela de técnicos e auxiliares de campo
CREATE TABLE IF NOT EXISTS technicians (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL CHECK (char_length(trim(name)) >= 2),
  role VARCHAR(20) NOT NULL DEFAULT 'Técnico'
    CHECK (role IN ('Técnico', 'Auxiliar')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_technicians_updated_at ON technicians;
CREATE TRIGGER trg_technicians_updated_at
  BEFORE UPDATE ON technicians
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_technicians_name
  ON technicians (lower(name));
CREATE INDEX IF NOT EXISTS idx_technicians_active
  ON technicians (active);

-- 3. Tabela de notificações (alertas vinculados ao ID da OS externa)
CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  technician_id BIGINT NOT NULL
    REFERENCES technicians(id) ON DELETE CASCADE,
  service_order_id VARCHAR(80) NOT NULL CHECK (char_length(trim(service_order_id)) >= 1),
  notification_date DATE NOT NULL,
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 3),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_notifications_updated_at ON notifications;
CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_notifications_technician_id
  ON notifications (technician_id);
CREATE INDEX IF NOT EXISTS idx_notifications_date
  ON notifications (notification_date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_os_id
  ON notifications (service_order_id);

-- 4. View: resumo por profissional com contador acumulado de alertas
CREATE OR REPLACE VIEW vw_technicians_summary AS
SELECT
  t.id,
  t.name,
  t.role,
  t.active,
  t.created_at,
  t.updated_at,
  COUNT(n.id)::INTEGER AS notification_count,
  MAX(n.notification_date) AS last_notification_date
FROM technicians t
LEFT JOIN notifications n ON n.technician_id = t.id
GROUP BY t.id;

-- 5. View: notificações detalhadas com sequência do alerta (1º, 2º, 3º...) e total
CREATE OR REPLACE VIEW vw_notifications_detailed AS
SELECT
  n.id,
  n.technician_id,
  t.name AS technician_name,
  t.role AS technician_role,
  t.active AS technician_active,
  n.service_order_id,
  n.notification_date,
  to_char(n.notification_date, 'DD/MM/YYYY') AS notification_date_br,
  n.description,
  n.created_at,
  n.updated_at,
  ROW_NUMBER() OVER (
    PARTITION BY n.technician_id
    ORDER BY n.notification_date ASC, n.id ASC
  )::INTEGER AS alert_sequence,
  COUNT(*) OVER (
    PARTITION BY n.technician_id
  )::INTEGER AS technician_total_alerts
FROM notifications n
INNER JOIN technicians t ON t.id = n.technician_id;

COMMIT;
