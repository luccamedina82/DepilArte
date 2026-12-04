-- Estructura de la base de DepilArte.
-- Se pega y ejecuta completo en Supabase → SQL Editor. Se puede ejecutar más de una vez.

-- Quiénes pueden entrar. Tener usuario en Supabase no alcanza: hay que estar en esta tabla.
create table if not exists public.miembros (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- Cada cliente, turno, paquete, pago, etc. es una fila.
create table if not exists public.registros (
  coleccion text not null check (coleccion in ('config', 'clientes', 'servicios', 'paquetes', 'turnos', 'pagos', 'gastos')),
  id text not null,
  datos jsonb not null,
  borrado boolean not null default false, -- no se elimina nada de verdad: se puede recuperar
  creado timestamptz not null default clock_timestamp(),
  actualizado timestamptz not null default clock_timestamp(),
  primary key (coleccion, id)
);
create index if not exists registros_actualizado on public.registros (actualizado);

create or replace function public.marcar_actualizado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado := clock_timestamp();
  return new;
end $$;

drop trigger if exists registros_actualizado on public.registros;
create trigger registros_actualizado before insert or update on public.registros
  for each row execute function public.marcar_actualizado();

-- Permisos
alter table public.miembros enable row level security;
alter table public.registros enable row level security;

revoke all on public.miembros, public.registros from anon, authenticated;
grant select on public.miembros to authenticated;
grant select, insert, update on public.registros to authenticated;

drop policy if exists "ver mi acceso" on public.miembros;
create policy "ver mi acceso" on public.miembros
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "solo miembros" on public.registros;
create policy "solo miembros" on public.registros
  for all to authenticated
  using (exists (select 1 from public.miembros m where m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.miembros m where m.user_id = (select auth.uid())));

-- Consulta mínima, sin datos, para que Supabase no pause la base por falta de uso.
create or replace function public.latido() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;
grant execute on function public.latido() to anon;

-- Para dar acceso a alguien:
--   1. Authentication → Users → Add user (email y contraseña).
--   2. Ejecutar esto con su email:
-- insert into public.miembros select id from auth.users where email = 'EMAIL' on conflict do nothing;
