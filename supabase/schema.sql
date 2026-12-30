create table if not exists public.app_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.set_app_state_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_state_updated_at on public.app_state;
create trigger app_state_updated_at
before update on public.app_state
for each row execute function public.set_app_state_updated_at();

alter table public.app_state enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.app_state to service_role;

create policy "Users can read own app state"
on public.app_state for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can insert own app state"
on public.app_state for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update own app state"
on public.app_state for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
