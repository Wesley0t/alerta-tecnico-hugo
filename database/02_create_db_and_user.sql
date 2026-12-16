-- ============================================================================
-- AlertaTécnico (ISP) — Criação do Banco Dedicado e Usuário da Aplicação
-- ============================================================================
-- Execute como superusuário `postgres` na VM:
--   sudo -u postgres psql -f 02_create_db_and_user.sql
--
-- IMPORTANTE: Troque 'TROQUE_ESTA_SENHA_FORTE' antes de executar!
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'alerta_app') THEN
    CREATE ROLE alerta_app LOGIN PASSWORD 'TROQUE_ESTA_SENHA_FORTE';
  END IF;
END
$$;

SELECT 'CREATE DATABASE alerta_tecnico OWNER alerta_app ENCODING ''UTF8'''
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'alerta_tecnico')
\gexec

\connect alerta_tecnico

-- Garante permissões limpas apenas para o usuário da aplicação no schema public
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO alerta_app;
ALTER DATABASE alerta_tecnico SET timezone TO 'America/Sao_Paulo';
ALTER ROLE alerta_app SET timezone TO 'America/Sao_Paulo';
