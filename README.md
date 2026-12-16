# AlertaTécnico — Painel de Notificações de Campo (ISP)

Aplicação web para o gerente de um provedor de internet gerenciar o **cadastro de técnicos e auxiliares de campo**, registrar **notificações (alertas)** vinculadas ao **ID da ordem de serviço**, acompanhar o **contador acumulado de alertas** e emitir **relatórios gerais ou individuais**.

## Banco de Dados no Supabase (`BD-Alerta-Tecnico`)

O schema completo já foi aplicado no projeto Supabase **`BD-Alerta-Tecnico`** (`https://cgompcmqvkxswkjixgfi.supabase.co`), incluindo:
- Tabelas `public.technicians` (`name`, `role` `Técnico`/`Auxiliar`, `active`) e `public.notifications` (`technician_id`, `service_order_id`, `notification_date`, `description`)
- Views `public.vw_technicians_summary` e `public.vw_notifications_detailed` (`security_invoker = true`)
- Índices de consulta/FK e **Row-Level Security (RLS)** habilitado com zero alertas de segurança
- Cópia versionada da migration em `supabase/migrations/20261216_create_alerta_tecnico_schema.sql`

### Como ativar a conexão com o Supabase

1. Copie `.env.example` para `.env`:
   ```bash
   cp .env.example .env
   ```
2. No painel do Supabase (`BD-Alerta-Tecnico` → **Settings → API Keys**), copie a **Secret key** (`sb_secret_...`) e cole em `SUPABASE_SECRET_KEY` no arquivo `.env`.
3. Inicie o servidor:
   ```bash
   npm start
   ```
   O terminal exibirá:
   `Painel de Notificações rodando em http://127.0.0.1:3000 [Banco: Supabase (BD-Alerta-Tecnico)]`

> Sem `.env` configurado, o sistema continua funcionando normalmente em modo local usando SQLite (`data/database.sqlite`).

## Testes automatizados

```bash
npm test
```
