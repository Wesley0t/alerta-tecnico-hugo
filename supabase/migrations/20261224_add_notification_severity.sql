-- Migration aplicada no projeto Supabase: BD-Alerta-Tecnico (cgompcmqvkxswkjixgfi)
-- Nome da migration no Supabase: add_notification_severity

alter table public.notifications
  add column if not exists severity text not null default 'moderado';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'notifications_severity_check'
      and conrelid = 'public.notifications'::regclass
  ) then
    alter table public.notifications
      add constraint notifications_severity_check
      check (severity in ('moderado', 'grave'));
  end if;
end $$;

create or replace view public.vw_notifications_detailed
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
  )::integer as technician_total_alerts,
  n.created_by_id,
  n.created_by_name,
  n.created_by_email,
  n.severity
from public.notifications n
inner join public.technicians t on t.id = n.technician_id;

revoke all on public.vw_notifications_detailed from anon;
