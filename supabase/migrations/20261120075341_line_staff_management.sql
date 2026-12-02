-- Private backend-only authorization bridge. Never expose LINE tables via REST.
begin;
create function nsysu_line.staff_allowed(p_user uuid,p_session uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select nsysu_staff.allowed_session(p_user,p_session) and exists(
  select 1 from nsysu_staff.sessions where user_id=p_user and session_id=p_session
   and (provider_expires is null or provider_expires>now()));
$$;
revoke all on function nsysu_line.staff_allowed(uuid,uuid) from public,anon,authenticated;
grant execute on function nsysu_line.staff_allowed(uuid,uuid) to nsysu_line_api;

create table nsysu_line.admin_unbindings(
 id uuid primary key default gen_random_uuid(),actor uuid not null,session_id uuid not null,
 line_user text not null,member text not null,bound_at timestamptz not null,
 performed_at timestamptz not null);
alter table nsysu_line.admin_unbindings enable row level security;
create policy backend_audit on nsysu_line.admin_unbindings for all to nsysu_line_api using(true) with check(true);
revoke all on nsysu_line.admin_unbindings from public,anon,authenticated;
grant select,insert on nsysu_line.admin_unbindings to nsysu_line_api;
commit;
