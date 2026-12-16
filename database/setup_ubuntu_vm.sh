#!/usr/bin/env bash
# ============================================================================
# Provisionamento Automático do PostgreSQL — VM Ubuntu (Oracle Cloud / OCI)
# ============================================================================
# Uso na VM Ubuntu:
#   chmod +x setup_ubuntu_vm.sh
#   sudo DB_PASSWORD='SuaSenhaForteAqui' ALLOWED_CIDR='IP_DO_SEU_APP/32' ./setup_ubuntu_vm.sh
#
# Exemplo permitindo acesso apenas do IP 203.0.113.10:
#   sudo DB_PASSWORD='S3nha!Forte#2026' ALLOWED_CIDR='203.0.113.10/32' ./setup_ubuntu_vm.sh
# ============================================================================

set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Execute este script com sudo: sudo DB_PASSWORD='...' ALLOWED_CIDR='IP/32' ./setup_ubuntu_vm.sh"
  exit 1
fi

DB_NAME="${DB_NAME:-alerta_tecnico}"
DB_USER="${DB_USER:-alerta_app}"
DB_PASSWORD="${DB_PASSWORD:-}"
ALLOWED_CIDR="${ALLOWED_CIDR:-}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ -z "${DB_PASSWORD}" ]]; then
  echo "ERRO: Defina uma senha forte via DB_PASSWORD='...'."
  exit 1
fi

if [[ -z "${ALLOWED_CIDR}" ]]; then
  echo "ERRO: Informe o IP/CIDR autorizado via ALLOWED_CIDR='SEU_IP/32' (evite 0.0.0.0/0)."
  exit 1
fi

echo "==> 1. Atualizando pacotes e instalando PostgreSQL..."
apt-get update -y
apt-get install -y postgresql postgresql-contrib

PG_VERSION="$(ls /etc/postgresql | sort -V | tail -n 1)"
PG_CONF="/etc/postgresql/${PG_VERSION}/main/postgresql.conf"
PG_HBA="/etc/postgresql/${PG_VERSION}/main/pg_hba.conf"

echo "==> 2. Criando usuário '${DB_USER}' e banco '${DB_NAME}'..."
ESCAPED_PASS="${DB_PASSWORD//\'/\'\'}"
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${DB_USER}') THEN
    CREATE ROLE ${DB_USER} LOGIN PASSWORD '${ESCAPED_PASS}';
  ELSE
    ALTER ROLE ${DB_USER} WITH PASSWORD '${ESCAPED_PASS}';
  END IF;
END
\$\$;
SQL

if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1; then
  sudo -u postgres createdb -O "${DB_USER}" -E UTF8 "${DB_NAME}"
fi

sudo -u postgres psql -d "${DB_NAME}" -v ON_ERROR_STOP=1 <<SQL
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO ${DB_USER};
ALTER DATABASE ${DB_NAME} SET timezone TO 'America/Sao_Paulo';
ALTER ROLE ${DB_USER} SET timezone TO 'America/Sao_Paulo';
SQL

echo "==> 3. Aplicando schema (tabelas, índices, triggers e views)..."
if [[ -f "${SCRIPT_DIR}/01_schema.sql" ]]; then
  sudo -u postgres psql -d "${DB_NAME}" -v ON_ERROR_STOP=1 -f "${SCRIPT_DIR}/01_schema.sql"
  sudo -u postgres psql -d "${DB_NAME}" -v ON_ERROR_STOP=1 <<SQL
ALTER TABLE technicians OWNER TO ${DB_USER};
ALTER TABLE notifications OWNER TO ${DB_USER};
ALTER SEQUENCE technicians_id_seq OWNER TO ${DB_USER};
ALTER SEQUENCE notifications_id_seq OWNER TO ${DB_USER};
ALTER VIEW vw_technicians_summary OWNER TO ${DB_USER};
ALTER VIEW vw_notifications_detailed OWNER TO ${DB_USER};
SQL
else
  echo "AVISO: 01_schema.sql não encontrado em ${SCRIPT_DIR}. Aplique-o manualmente."
fi

echo "==> 4. Configurando acesso remoto com SSL e SCRAM-SHA-256..."
sed -i "s/^#\?listen_addresses\s*=.*/listen_addresses = '*'/" "${PG_CONF}"
sed -i "s/^#\?password_encryption\s*=.*/password_encryption = scram-sha-256/" "${PG_CONF}"
sed -i "s/^#\?ssl\s*=.*/ssl = on/" "${PG_CONF}"

HBA_LINE="hostssl ${DB_NAME} ${DB_USER} ${ALLOWED_CIDR} scram-sha-256"
if ! grep -Fq "${HBA_LINE}" "${PG_HBA}"; then
  echo "# AlertaTécnico app access" >> "${PG_HBA}"
  echo "${HBA_LINE}" >> "${PG_HBA}"
fi

systemctl enable postgresql
systemctl restart postgresql

echo "==> 5. Liberando porta 5432 no firewall da VM (somente para ${ALLOWED_CIDR})..."
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow from "${ALLOWED_CIDR}" to any port 5432 proto tcp
fi

# Imagens Ubuntu da Oracle Cloud usam regras iptables padrão com REJECT no final do INPUT
if command -v iptables >/dev/null 2>&1; then
  if ! iptables -C INPUT -p tcp -s "${ALLOWED_CIDR}" --dport 5432 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT 2>/dev/null; then
    iptables -I INPUT 6 -p tcp -s "${ALLOWED_CIDR}" --dport 5432 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT || \
      iptables -I INPUT 1 -p tcp -s "${ALLOWED_CIDR}" --dport 5432 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT
  fi
  if command -v netfilter-persistent >/dev/null 2>&1; then
    netfilter-persistent save
  fi
fi

echo "==> 6. Configurando backup diário automático em /var/backups/alerta_tecnico..."
mkdir -p /var/backups/alerta_tecnico
chown postgres:postgres /var/backups/alerta_tecnico
chmod 700 /var/backups/alerta_tecnico

cat > /etc/cron.d/alerta-tecnico-backup <<CRON
# Backup diário às 03:00 (mantém últimos 14 dias)
0 3 * * * postgres pg_dump -Fc ${DB_NAME} > /var/backups/alerta_tecnico/${DB_NAME}_\$(date +\%F).dump && find /var/backups/alerta_tecnico -type f -name '*.dump' -mtime +14 -delete
CRON
chmod 644 /etc/cron.d/alerta-tecnico-backup

echo ""
echo "============================================================================"
echo "PostgreSQL configurado com sucesso!"
echo "Banco:    ${DB_NAME}"
echo "Usuário:  ${DB_USER}"
echo "Porta:    5432 (SSL obrigatório)"
echo "Liberado: ${ALLOWED_CIDR}"
echo ""
echo "Lembre-se de liberar também a porta TCP 5432 na Security List / NSG"
echo "da sua VCN na Oracle Cloud para o mesmo IP (${ALLOWED_CIDR})."
echo "============================================================================"
