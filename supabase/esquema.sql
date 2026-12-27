-- Exaggerator: base de datos. Montos en CÉNTIMOS (1.000 Bs = 100000).
create table perfiles(id uuid primary key references auth.users on delete restrict,
 nombre text not null, apellido text not null,
 cedula text not null unique check(cedula ~ '^\d{6,9}$'),
 telefono text not null unique check(telefono ~ '^04\d{9}$'),
 saldo bigint not null default 0 check(saldo>=0), es_admin boolean not null default false);
create table carreras(id bigint generated always as identity primary key, hipodromo text not null,
 numero int not null, salida timestamptz not null, caballos jsonb not null, retirados int[] not null default '{}',
 estado text not null default 'abierta' check(estado in('abierta','pagada','anulada')), llegada jsonb);
create table apuestas(id bigint generated always as identity primary key, carrera bigint not null references carreras,
 tipo text not null check(tipo in('p','c')), usuario uuid not null references perfiles, contrario uuid references perfiles,
 lado text not null check(lado in('juega','banquea')), caballo int not null, caballo2 int,
 modalidad int check(modalidad between 1 and 17), monto bigint not null check(monto>0),
 estado text not null default 'abierta' check(estado in('abierta','casada','pagada','devuelta','eliminada')),
 ganador uuid, comision bigint not null default 0, pago bigint, devuelto bigint, creada timestamptz not null default now());
create table solicitudes(id bigint generated always as identity primary key, usuario uuid not null references perfiles,
 tipo text not null check(tipo in('recarga','retiro')), monto bigint not null check(monto>0), banco text not null,
 referencia text unique check(referencia ~ '^\d{6}$'), estado text not null default 'pendiente', creada timestamptz not null default now());

create function nuevo_usuario() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb:=new.raw_user_meta_data; begin
 if coalesce(m->>'mayor','')<>'true' then raise exception 'Debes ser mayor de edad'; end if;
 insert into perfiles(id,nombre,apellido,cedula,telefono) values(new.id,m->>'nombre',m->>'apellido',m->>'cedula',m->>'telefono');
 return new; end $$;
create trigger al_registrar after insert on auth.users for each row execute function nuevo_usuario();

create function es_admin() returns boolean language sql stable security definer set search_path=public as
$$ select coalesce((select es_admin from perfiles where id=auth.uid()),false) $$;
create function solo_admin() returns void language plpgsql as $$ begin if not es_admin() then raise exception 'Solo administrador'; end if; end $$;
create function cobrar(u uuid,m bigint) returns void language plpgsql security definer set search_path=public as $$ begin
 update perfiles set saldo=saldo-m where id=u and saldo>=m;
 if not found then raise exception 'Saldo insuficiente'; end if; end $$;
create function abonar(u uuid,m bigint) returns void language sql security definer set search_path=public as
$$ update perfiles set saldo=saldo+m where id=u $$;
-- bloquea la carrera para que dos jugadas no se crucen
create function carrera_abierta(c bigint) returns carreras language plpgsql security definer set search_path=public as $$
declare r carreras; begin
 select * into r from carreras where id=c for update;
 if r.id is null or r.estado<>'abierta' or r.salida<=clock_timestamp() then raise exception 'Carrera cerrada'; end if;
 return r; end $$;
create function casar(a bigint,u uuid,m bigint) returns void language plpgsql security definer set search_path=public as $$
declare x apuestas; begin
 select * into x from apuestas where id=a;
 perform cobrar(u,m);
 if m<x.monto then
  update apuestas set monto=monto-m where id=a;
  insert into apuestas(carrera,tipo,usuario,contrario,lado,caballo,caballo2,modalidad,monto,estado)
  values(x.carrera,x.tipo,x.usuario,u,x.lado,x.caballo,x.caballo2,x.modalidad,m,'casada');
 else update apuestas set contrario=u,estado='casada' where id=a; end if; end $$;

create function publicar(p_carrera bigint,p_tipo text,p_caballo int,p_caballo2 int,p_modalidad int,p_lado text,p_monto bigint)
returns void language plpgsql security definer set search_path=public as $$
declare r carreras; x apuestas; yo uuid:=auth.uid(); resta bigint:=p_monto; k bigint; n int; begin
 r:=carrera_abierta(p_carrera); n:=jsonb_array_length(r.caballos);
 if yo is null or p_monto is null or p_monto<100000 then raise exception 'La entrada mínima es 1.000 Bs'; end if;
 if p_caballo is null or p_caballo not between 1 and n or p_caballo=any(r.retirados) then raise exception 'Caballo no válido'; end if;
 if p_tipo='c' then
  if p_caballo2 is null or p_caballo2 not between 1 and n or p_caballo2=p_caballo or p_caballo2=any(r.retirados) or p_lado is distinct from 'juega'
  then raise exception 'Versus no válido'; end if;
 elsif p_tipo='p' then
  if p_modalidad is null or p_lado is null then raise exception 'Faltan datos'; end if;
  -- si hay una jugada igual o mejor abierta, se empareja con ella
  for x in select * from apuestas where carrera=p_carrera and tipo='p' and caballo=p_caballo and estado='abierta'
    and usuario<>yo and lado<>p_lado
    and case when p_lado='juega' then modalidad>=p_modalidad else modalidad<=p_modalidad end
    order by case when p_lado='juega' then -modalidad else modalidad end, id loop
   exit when resta=0; k:=least(resta,x.monto); perform casar(x.id,yo,k); resta:=resta-k;
  end loop;
 else raise exception 'Tipo no válido'; end if;
 if resta>0 then
  perform cobrar(yo,resta);
  insert into apuestas(carrera,tipo,usuario,lado,caballo,caballo2,modalidad,monto)
  values(p_carrera,p_tipo,yo,p_lado,p_caballo,case when p_tipo='c' then p_caballo2 end,case when p_tipo='p' then p_modalidad end,resta);
 end if; end $$;

create function aceptar(p_id bigint,p_monto bigint) returns void language plpgsql security definer set search_path=public as $$
declare x apuestas; c bigint; begin
 select carrera into c from apuestas where id=p_id; perform carrera_abierta(c);
 select * into x from apuestas where id=p_id;
 if auth.uid() is null or x.estado<>'abierta' or x.usuario=auth.uid() then raise exception 'No disponible'; end if;
 if p_monto is null or p_monto<least(100000,x.monto) or p_monto>x.monto then raise exception 'Monto no válido'; end if;
 perform casar(p_id,auth.uid(),p_monto); end $$;

create function eliminar_apuesta(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
declare x apuestas; begin
 perform 1 from carreras where id=(select carrera from apuestas where id=p_id) for update;
 update apuestas set estado='eliminada' where id=p_id and usuario=auth.uid() and estado='abierta' returning * into x;
 if x.id is null then raise exception 'Ya no se puede eliminar'; end if;
 perform abonar(x.usuario,x.monto); end $$;

create function devolver(p_carrera bigint,p_caballo int,p_todo boolean) returns void language plpgsql security definer set search_path=public as $$
declare x apuestas; begin
 for x in update apuestas set estado='devuelta' where carrera=p_carrera
   and (estado='abierta' or (p_todo and estado='casada'))
   and (p_caballo is null or caballo=p_caballo or caballo2=p_caballo) returning * loop
  perform abonar(x.usuario,x.monto);
  if x.contrario is not null then perform abonar(x.contrario,x.monto); end if;
 end loop; end $$;
-- a la hora de salida se devuelve lo no emparejado (se programa con pg_cron)
create function vencer() returns void language plpgsql security definer set search_path=public as $$
declare c bigint; begin
 for c in select id from carreras where estado='abierta' and salida<=now() for update loop perform devolver(c,null,false); end loop; end $$;

create function guardar_carrera(p_id bigint,p_hipodromo text,p_numero int,p_salida timestamptz,p_caballos jsonb)
returns bigint language plpgsql security definer set search_path=public as $$
declare v bigint; begin
 perform solo_admin();
 if jsonb_array_length(p_caballos) not between 2 and 14 then raise exception 'De 2 a 14 caballos'; end if;
 if p_id is null then insert into carreras(hipodromo,numero,salida,caballos) values(p_hipodromo,p_numero,p_salida,p_caballos) returning id into v;
 else
  perform 1 from carreras where id=p_id for update;
  if exists(select 1 from apuestas where carrera=p_id and caballos_cambian(p_id,p_caballos)) then raise exception 'Ya tiene jugadas: solo puedes cambiar la hora'; end if;
  update carreras set hipodromo=p_hipodromo,numero=p_numero,salida=p_salida,caballos=p_caballos where id=p_id and estado='abierta' returning id into v;
 end if; return v; end $$;
create function caballos_cambian(p_id bigint,p jsonb) returns boolean language sql stable security definer set search_path=public as
$$ select caballos<>p from carreras where id=p_id $$;
create function retirar_caballo(p_carrera bigint,p_caballo int) returns void language plpgsql security definer set search_path=public as $$
begin perform solo_admin();
 update carreras set retirados=array_append(retirados,p_caballo) where id=p_carrera and estado='abierta'
  and not p_caballo=any(retirados) and p_caballo between 1 and jsonb_array_length(caballos);
 if not found then raise exception 'No se puede retirar'; end if;
 perform devolver(p_carrera,p_caballo,true); end $$;
create function anular_carrera(p_carrera bigint) returns void language plpgsql security definer set search_path=public as $$
begin perform solo_admin();
 update carreras set estado='anulada' where id=p_carrera and estado='abierta';
 if not found then raise exception 'La carrera ya está cerrada'; end if;
 perform devolver(p_carrera,null,true); end $$;

-- llegada: [[3],[1],[5,2]] (dos números juntos = empate). Incluye todos los que corrieron.
create function pagar_carrera(p_carrera bigint,p_llegada jsonb) returns void language plpgsql security definer set search_path=public as $$
declare r carreras; x apuestas; g jsonb; h int; pos jsonb:='{}'; cnt jsonb:='{}'; i int:=1; total int:=0;
 q int; n int; v numeric; res numeric; j uuid; b uuid; gana uuid; pierde uuid; amt bigint; com bigint; begin
 perform solo_admin();
 select * into r from carreras where id=p_carrera for update;
 if r.id is null or r.estado<>'abierta' then raise exception 'La carrera ya está cerrada'; end if;
 for g in select * from jsonb_array_elements(p_llegada) loop
  for h in select t::int from jsonb_array_elements_text(g) t loop
   if h not between 1 and jsonb_array_length(r.caballos) or h=any(r.retirados) or pos ? h::text then raise exception 'Llegada no válida'; end if;
   pos:=pos||jsonb_build_object(h,i); cnt:=cnt||jsonb_build_object(h,jsonb_array_length(g)); total:=total+1;
  end loop; i:=i+jsonb_array_length(g);
 end loop;
 if total<>jsonb_array_length(r.caballos)-cardinality(r.retirados) then raise exception 'Faltan caballos en la llegada'; end if;
 perform devolver(p_carrera,null,false);
 for x in select * from apuestas where carrera=p_carrera and estado='casada' loop
  q:=(pos->>x.caballo::text)::int;
  if x.tipo='c' then res:=sign((pos->>x.caballo2::text)::int-q);
  else
   n:=case when x.modalidad=1 then 1 else (x.modalidad-2)/4+2 end;
   v:=case when x.modalidad=1 then 1 else (array[-0.5,0,0.5,1])[(x.modalidad-2)%4+1] end;
   res:=case when (cnt->>x.caballo::text)::int>1 and q=n and v=1 then 0.5 when q<n then 1 when q=n then v else -1 end;
  end if;
  j:=case when x.lado='juega' then x.usuario else x.contrario end;
  b:=case when x.lado='juega' then x.contrario else x.usuario end;
  if res=0 then
   perform abonar(j,x.monto); perform abonar(b,x.monto);
   update apuestas set estado='devuelta' where id=x.id;
  else
   gana:=case when res>0 then j else b end; pierde:=case when res>0 then b else j end;
   amt:=round(x.monto*abs(res)); com:=round(amt*0.05);
   perform abonar(gana,x.monto+amt-com); perform abonar(pierde,x.monto-amt);
   update apuestas set estado='pagada',ganador=gana,comision=com,pago=x.monto+amt-com,devuelto=x.monto-amt where id=x.id;
  end if;
 end loop;
 update carreras set estado='pagada',llegada=p_llegada where id=p_carrera; end $$;

create function pedir_recarga(p_monto bigint,p_banco text,p_telefono text,p_referencia text) returns void language plpgsql security definer set search_path=public as $$
begin
 if p_monto is null or p_monto<100000 or p_referencia is null then raise exception 'Datos incompletos (mínimo 1.000 Bs)'; end if;
 if p_telefono is distinct from (select telefono from perfiles where id=auth.uid()) then raise exception 'No se aceptan cuentas de terceros'; end if;
 insert into solicitudes(usuario,tipo,monto,banco,referencia) values(auth.uid(),'recarga',p_monto,p_banco,p_referencia); end $$;
create function pedir_retiro(p_monto bigint,p_banco text) returns void language plpgsql security definer set search_path=public as $$
begin
 if p_monto is null or p_monto<=0 then raise exception 'Monto no válido'; end if;
 perform cobrar(auth.uid(),p_monto);
 insert into solicitudes(usuario,tipo,monto,banco) values(auth.uid(),'retiro',p_monto,p_banco); end $$;
create function resolver(p_id bigint,p_aprobar boolean) returns void language plpgsql security definer set search_path=public as $$
declare s solicitudes; begin perform solo_admin();
 update solicitudes set estado=case when p_aprobar then 'aprobada' else 'rechazada' end where id=p_id and estado='pendiente' returning * into s;
 if s.id is null then raise exception 'Ya fue resuelta'; end if;
 if (s.tipo='recarga' and p_aprobar) or (s.tipo='retiro' and not p_aprobar) then perform abonar(s.usuario,s.monto); end if; end $$;

-- Seguridad: cada quien ve lo suyo; nadie escribe directo en las tablas
alter table perfiles enable row level security; alter table carreras enable row level security;
alter table apuestas enable row level security; alter table solicitudes enable row level security;
create policy ver on perfiles for select to authenticated using(id=auth.uid() or es_admin());
create policy ver on carreras for select to authenticated using(true);
create policy ver on apuestas for select to authenticated using(usuario=auth.uid() or contrario=auth.uid() or es_admin());
create policy ver on solicitudes for select to authenticated using(usuario=auth.uid() or es_admin());
revoke insert,update,delete,truncate on perfiles,carreras,apuestas,solicitudes from anon,authenticated;
-- ofertas abiertas de todos, sin decir de quién son
create view ofertas as select a.id,a.carrera,a.tipo,a.lado,a.caballo,a.caballo2,a.modalidad,a.monto,a.usuario=auth.uid() as es_mia
 from apuestas a join carreras c on c.id=a.carrera where a.estado='abierta' and c.estado='abierta' and c.salida>now();
revoke all on ofertas from anon,authenticated; grant select on ofertas to authenticated;
revoke execute on all functions in schema public from public,anon,authenticated;
grant execute on function es_admin(),publicar,aceptar,eliminar_apuesta,pedir_recarga,pedir_retiro,
 guardar_carrera,retirar_caballo,anular_carrera,pagar_carrera,resolver to authenticated;
