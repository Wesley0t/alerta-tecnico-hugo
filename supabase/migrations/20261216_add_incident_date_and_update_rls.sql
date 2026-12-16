-- Migration aplicada no projeto Supabase: BD-Alerta-Tecnico (cgompcmqvkxswkjixgfi)
-- Nome da migration no Supabase: add_incident_date_and_update_rls

alter table public.notifications
  add column if not exists incident_date date;

update public.notifications
  set incident_date = notification_date
  where incident_date is null;

alter table public.notifications
  alter column incident_date set not null;

create index if not exists idx_notifications_incident_date
  on public.notifications (incident_date desc, id desc);

drop view if exists public.vw_notifications_detailed;

create view public.vw_notifications_detailed
with (security_invoker = true) as
select
  n.id,
  n.technician_id,
  t.name as technician_name,
  t.role as technician_role,
  t.active as technician_active,
  n.service_order_id,
  n.incident_date,
  to_char(n.incident_date, 'DD/MM/YYYY') as incident_date_br,
  n.notification_date,
  to_char(n.notification_date, 'DD/MM/YYYY') as notification_date_br,
  n.description,
  n.created_at,
  n.updated_at,
  row_number() over (
    partition by n.technician_id
    order by n.notification_date asc, n.id asc
  )::integer as alert_sequence,
  count(*) over (
    partition by n.technician_id
  )::integer as technician_total_alerts
from public.notifications n
inner join public.technicians t on t.id = n.technician_id;

revoke all on public.vw_notifications_detailed from anon;

drop policy if exists "managers_select_technicians" on public.technicians;
drop policy if exists "managers_insert_technicians" on public.technicians;
drop policy if exists "managers_update_technicians" on public.technicians;
drop policy if exists "managers_delete_technicians" on public.technicians;

drop policy if exists "managers_select_notifications" on public.notifications;
drop policy if exists "managers_insert_notifications" on public.notifications;
drop policy if exists "managers_update_notifications" on public.notifications;
drop policy if exists "managers_delete_notifications" on public.notifications;

create policy "authenticated_roles_select_technicians"
  on public.technicians for select
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'));

create policy "admins_insert_technicians"
  on public.technicians for insert
  to authenticated
  with check (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin');

create policy "authenticated_roles_update_technicians"
  on public.technicians for update
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'))
  with check (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'));

create policy "authenticated_roles_delete_technicians"
  on public.technicians for delete
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'));

create policy "authenticated_roles_select_notifications"
  on public.notifications for select
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'));

create policy "authenticated_roles_insert_notifications"
  on public.notifications for insert
  to authenticated
  with check (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'));

create policy "authenticated_roles_update_notifications"
  on public.notifications for update
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'))
  with check (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'));

create policy "authenticated_roles_delete_notifications"
  on public.notifications for delete
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') in ('admin', 'user'));
