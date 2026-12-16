# Guia de Configuração do Banco de Dados Dedicado na Oracle Cloud (OCI)

Este diretório deixa toda a estrutura do banco de dados **PostgreSQL** pronta para rodar em uma VM dedicada na **Oracle Cloud (OCI)** para o sistema **AlertaTécnico**.

## Arquivos criados

- `01_schema.sql` — cria as tabelas (`technicians`, `notifications`), restrições de cargo (`Técnico` / `Auxiliar`), índices, triggers de `updated_at` e views prontas para relatórios (`vw_technicians_summary` e `vw_notifications_detailed`).
- `02_create_db_and_user.sql` — cria o banco `alerta_tecnico` e o usuário dedicado `alerta_app` com timezone `America/Sao_Paulo`.
- `setup_ubuntu_vm.sh` — script automatizado para configurar tudo em uma VM Ubuntu na Oracle Cloud (PostgreSQL + SSL + firewall + backup diário).
- `../.env.example` — modelo das variáveis de ambiente que usaremos quando conectarmos a aplicação ao banco remoto.

---

## Modelo de Dados

| Tabela | Colunas principais | Finalidade |
|---|---|---|
| `technicians` | `id`, `name`, `role` (`Técnico` \| `Auxiliar`), `active`, `created_at`, `updated_at` | Cadastro simplificado da equipe de campo |
| `notifications` | `id`, `technician_id` (FK), `service_order_id`, `notification_date` (`DATE`), `description`, `created_at`, `updated_at` | Registro de cada alerta vinculado ao ID da OS externa |

Views incluídas no banco:
- `vw_technicians_summary`: retorna cada profissional com `notification_count` (contador acumulado) e `last_notification_date`.
- `vw_notifications_detailed`: retorna cada notificação com nome, cargo, data formatada `DD/MM/YYYY`, `alert_sequence` (`1º`, `2º`, `3º` alerta...) e `technician_total_alerts`.

---

## Passo a passo na VM da Oracle Cloud

### 1. Criar a VM (Ubuntu 22.04 ou 24.04) na Oracle Cloud
- No painel da OCI, crie uma instância **Ubuntu** (pode usar `VM.Standard.E2.1.Micro` ou `VM.Standard.A1.Flex` do Always Free).
- Anote o **IP público** da VM (ou o **IP privado**, se a aplicação também ficar na mesma VCN).

### 2. Liberar a porta `5432` na Rede da Oracle Cloud (VCN)
1. No painel da OCI, abra a instância criada → clique em **Subnet** → clique na **Security List** (ou no **Network Security Group**).
2. Clique em **Add Ingress Rules**:
   - **Source CIDR:** coloque `IP_DO_SERVIDOR_DA_APLICACAO/32` (evite abrir `0.0.0.0/0` para a internet).
   - **IP Protocol:** `TCP`
   - **Destination Port Range:** `5432`
   - **Description:** `PostgreSQL AlertaTecnico`
3. Salve a regra.

### 3. Copiar a pasta `database/` para a VM
Do seu computador, envie os scripts para a VM via `scp`:

```bash
scp -i sua-chave.key -r database ubuntu@IP_DA_VM_ORACLE:~/alerta-db
```

### 4. Executar o script automatizado (recomendado)
Conecte na VM via SSH e execute:

```bash
ssh -i sua-chave.key ubuntu@IP_DA_VM_ORACLE
cd ~/alerta-db
chmod +x setup_ubuntu_vm.sh

sudo DB_PASSWORD='COLOQUE_UMA_SENHA_FORTE_AQUI' \
     ALLOWED_CIDR='IP_DO_SEU_APP/32' \
     ./setup_ubuntu_vm.sh
```

O script faz automaticamente:
1. Instala o **PostgreSQL**.
2. Cria o banco `alerta_tecnico` e o usuário dedicado `alerta_app` com timezone `America/Sao_Paulo`.
3. Executa o `01_schema.sql` (tabelas, índices, triggers e views).
4. Ativa **SSL obrigatório (`hostssl`)** e autenticação **`scram-sha-256`** no `pg_hba.conf`.
5. Libera a porta `5432` no **`iptables` / `ufw`** da VM Ubuntu (importante: imagens Ubuntu da Oracle Cloud bloqueiam portas no `iptables` mesmo quando liberadas na Security List).
6. Configura **backup automático diário** às 03:00 em `/var/backups/alerta_tecnico/` (retendo os últimos 14 dias).

> **Prefere rodar manualmente em vez do script?**
> 1. `sudo apt update && sudo apt install -y postgresql postgresql-contrib`
> 2. Edite a senha dentro de `02_create_db_and_user.sql` e rode `sudo -u postgres psql -f 02_create_db_and_user.sql`
> 3. Aplique o schema: `sudo -u postgres psql -d alerta_tecnico -f 01_schema.sql`
> 4. Ajuste `listen_addresses = '*'` e `ssl = on` em `/etc/postgresql/*/main/postgresql.conf`
> 5. Adicione `hostssl alerta_tecnico alerta_app IP_DO_SEU_APP/32 scram-sha-256` em `/etc/postgresql/*/main/pg_hba.conf` e reinicie com `sudo systemctl restart postgresql`
> 6. Libere a porta `5432` no `iptables` e salve com `sudo netfilter-persistent save`.

### 5. Testar a conexão na VM e de fora
Dentro da VM, verifique se as tabelas e views foram criadas:

```bash
sudo -u postgres psql -d alerta_tecnico -c "\dt" -c "\dv"
```

Do computador/servidor onde vai rodar a aplicação, teste a conexão remota:

```bash
psql "postgresql://alerta_app:SUA_SENHA@IP_DA_VM_ORACLE:5432/alerta_tecnico?sslmode=require" -c "SELECT now();"
```

### 6. Próximo passo (quando for conectar a aplicação)
Quando o banco estiver no ar na VM da Oracle Cloud:
1. Copie `.env.example` para `.env` e preencha `PGHOST`, `PGPASSWORD`, `PGUSER` e `PGDATABASE`.
2. Avisando aqui, eu conecto o backend da aplicação (`src/db.js`) ao PostgreSQL (mantendo a opção de alternar via `DB_CLIENT=postgres` ou `sqlite`) e já podemos migrar qualquer dado que estiver no SQLite local.

---

## Como restaurar um backup (se precisar um dia)

```bash
sudo -u postgres pg_restore -d alerta_tecnico --clean --if-exists /var/backups/alerta_tecnico/alerta_tecnico_AAAA-MM-DD.dump
```
