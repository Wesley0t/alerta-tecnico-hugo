-- Migration aplicada no projeto Supabase: BD-Alerta-Tecnico (cgompcmqvkxswkjixgfi)
-- Nome da migration no Supabase: create_alerta_tecnico_schema

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.technicians (
  id bigint generated always as identity primary key,
  name text not null check (char_length(trim(name)) between 2 and 120),
  role text not null default 'Técnico' check (role in ('Técnico', 'Auxiliar')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_technicians_updated_at
  before update on public.technicians
  for each row
  execute function public.set_updated_at();

create index idx_technicians_active_name
  on public.technicians (active, lower(name));

create table public.notifications (
  id bigint generated always as identity primary key,
  technician_id bigint not null references public.technicians(id) on delete cascade,
  service_order_id text not null check (char_length(trim(service_order_id)) between 1 and 80),
  notification_date date not null,
  description text not null check (char_length(trim(description)) >= 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_notifications_updated_at
  before update on public.notifications
  for each row
  execute function public.set_updated_at();

create index idx_notifications_technician_date
  on public.notifications (technician_id, notification_date desc, id desc);

create index idx_notifications_date_id
  on public.notifications (notification_date desc, id desc);

create index idx_notifications_os_id
  on public.notifications (service_order_id);

create view public.vw_technicians_summary
with (security_invoker = true) as
select
  t.id,
  t.name,
  t.role,
  t.active,
  t.created_at,
  t.updated_at,
  count(n.id)::integer as notification_count,
  max(n.notification_date) as last_notification_date
from public.technicians t
left join public.notifications n on n.technician_id = t.id
group by t.id;

create view public.vw_notifications_detailed
with (security_invoker = true) as
select
  n.id,
  n.technician_id,
  t.name as technician_name,
  t.role as technician_role,
  t.active as technician_active,
  n.service_order_id,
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

alter table public.technicians enable row level security;
alter table public.notifications enable row level security;

revoke all on public.technicians from anon;
revoke all on public.notifications from anon;
revoke all on public.vw_technicians_summary from anon;
revoke all on public.vw_notifications_detailed from anon;

create policy "managers_select_technicians"
  on public.technicians for select
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager');

create policy "managers_insert_technicians"
  on public.technicians for insert
  to authenticated
  with check (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager');

create policy "managers_update_technicians"
  on public.technicians for update
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager')
  with check (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager');

create policy "managers_delete_technicians"
  on public.technicians for delete
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager');

create policy "managers_select_notifications"
  on public.notifications for select
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager');

create policy "managers_insert_notifications"
  on public.notifications for insert
  to authenticated
  with check (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager');

create policy "managers_update_notifications"
  on public.notifications for update
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager')
  with check (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager');

create policy "managers_delete_notifications"
  on public.notifications for delete
  to authenticated
  using (coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'manager');
