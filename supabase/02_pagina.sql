-- ejecutar DESPUÉS de esquema.sql
alter table carreras add column oculta boolean not null default false;
create function ocultar_carrera(p_carrera bigint) returns void language plpgsql security definer set search_path=public as $$
begin perform solo_admin(); update carreras set oculta=true where id=p_carrera and estado<>'abierta'; end $$;
revoke execute on function ocultar_carrera from public,anon,authenticated;
grant execute on function ocultar_carrera to authenticated;
