// Conecta el diseño con Supabase: todo el dinero se calcula en el servidor
const db=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const MAX_CAB=18; // caballos por carrera
let perfil=null,carr={},ultimo='';
const vacio=()=>({u:{},me:null,bets:[],req:[],races:{},prog:{},house:0,id:1,age:localStorage.getItem('exg-edad')?1:0});
S=vacio();
save=()=>{if(S.age)localStorage.setItem('exg-edad','1')};
seed=()=>{};vence=()=>0;
const error=e=>{const m=/una_por_hora/.test(e.message)?'Ya hay una carrera a esa hora en ese hipódromo.':e.message;say(m);aviso(esc(m))};
let guardando=false;
async function rpc(fn,args,ok){const r=await db.rpc(fn,args);if(r.error){error(r.error);return false}await traer(true);if(ok)say(ok);return true}

async function leer(t){const r=await db.from(t).select('*').order('id').limit(1000);if(r.error)throw r.error;return r.data}
// lee las filas más nuevas primero para no perder las recientes
async function recientes(t){const r=await db.from(t).select('*').order('id',{ascending:false}).limit(1000);if(r.error)throw r.error;return r.data.reverse()}
async function traer(forzar){
 const {data:{session}}=await db.auth.getSession(),yo=session&&session.user.id;
 let c=[],o=[],a=[],p=[],s=[];
 if(yo)try{[c,o,a,p,s]=await Promise.all([recientes('carreras'),leer('ofertas'),recientes('apuestas'),leer('perfiles'),recientes('solicitudes')])}catch(e){return error(e)}
 const firmaDatos=JSON.stringify([yo,c,o,a,p,s]);if(!forzar&&firmaDatos==ultimo)return;ultimo=firmaDatos;
 const n=vacio();n.me=yo||null;carr={};
 for(const x of p)n.u[x.id]={n:x.nombre+' '+x.apellido,ci:x.cedula,t:x.telefono,s:+x.saldo};
 perfil=p.find(x=>x.id==yo)||null;adm=!!(perfil&&perfil.es_admin);
 const porId={},usadas={};
 for(const x of [...c].reverse()){const t=T.indexOf(x.hipodromo);if(t<0)continue;
  let k=t+'-'+x.numero;if(usadas[k])k+='-'+x.id;usadas[k]=1;porId[x.id]=k;carr[k]=x;
  const d=new Date(x.salida);
  n.prog[k]={fecha:d.toLocaleDateString('en-CA'),hora:d.toTimeString().slice(0,5),h:x.caballos,ret:x.retirados,pista:x.pista||'',oculta:x.oculta};
  if(x.estado!='abierta')n.races[k]=x.estado=='anulada'?'Anulada':x.llegada.map(g=>g.join('=')).join('-')}
 const otro=id=>{if(id&&!n.u[id])n.u[id]={n:'Otro jugador',s:0};return id};
 const poner=(x,u,v)=>{const k=porId[x.carrera];if(!k)return;const d=n.prog[k],t=+k.split('-')[0];
  n.bets.push({id:x.id,k,m:x.tipo,h:x.caballo,h2:x.caballo2,p:x.modalidad,a:+x.monto,lado:x.lado=='banquea'?'da':'juega',u:otro(u),v:otro(v),st:x.estado||'abierta',
   win:x.ganador,pago:+x.pago,vuelve:+x.devuelto,com:+x.comision||0,nini:x.estado=='devuelta'&&v?1:0,res:carr[k].llegada?n.races[k]:null,
   race:{t,r:+k.split('-')[1]},tk:{f:x.creada||Date.now(),fecha:d.fecha,hora:d.hora,c1:d.h[x.caballo-1],c2:x.caballo2?d.h[x.caballo2-1]:null}})};
 for(const x of a)poner(x,x.usuario,x.contrario);
 const ids=new Set(a.map(x=>x.id));
 for(const x of o)if(!ids.has(x.id))poner(x,x.es_mia?yo:'otro',null);
 n.house=n.bets.reduce((t,b)=>t+b.com,0);
 n.req=s.filter(x=>x.estado=='pendiente').map(x=>{const q=n.u[x.usuario]||{};return {id:x.id,u:otro(x.usuario),a:+x.monto,tipo:x.tipo=='recarga'?'Recarga':'Retiro',
  ref:`${x.banco}. Teléfono ${q.t}, cédula ${q.ci}${x.referencia?'. Ref. '+x.referencia:''}`}});
 // aviso cuando emparejan una jugada mía
 const llave='exg-vistas-'+yo,antes=localStorage.getItem(llave),casadas=n.bets.filter(b=>b.u==yo&&b.st=='casada');
 if(antes)for(const b of casadas)if(!JSON.parse(antes).includes(b.id))b.aviso=1;
 if(yo)localStorage.setItem(llave,JSON.stringify(casadas.map(b=>b.id)));
 const escribiendo=['INPUT','SELECT','TEXTAREA'].includes((document.activeElement||{}).tagName)||[...document.querySelectorAll('#app input')].some(i=>i.value!=i.defaultValue);
 S=n;if(forzar||!escribiendo)draw();else ultimo=''}

// cuentas: el cliente usa cédula y contraseña. Supabase exige un correo, así que se arma uno interno que no recibe mensajes.
// No cambies DOMINIO después de tener clientes.
const DOMINIO='exaggerator.vercel.app';
const correo=ced=>ced+'@'+DOMINIO;
const cuentaBase=P.cuenta,ofiBase=P.ofi;
let modo='entrar';
const ir=m=>{modo=m;go('cuenta')};
P.cuenta=()=>perfil?cuentaBase().replace('S.me=null;save();draw()','salir()'):modo=='entrar'?`<div class="box"><h2>Ingresar</h2><input id="em" inputmode="numeric" placeholder="Cédula"><input id="cl1" type="password" placeholder="Contraseña"><button class="go" onclick="entrar()">Ingresar</button></div>`:`<div class="box"><h2>Regístrate</h2><input id="rn" placeholder="Nombre"><input id="ra" placeholder="Apellido"><input id="rc" inputmode="numeric" placeholder="Cédula"><input id="rt" inputmode="tel" placeholder="Teléfono (04XX...)"><input id="rp" type="password" placeholder="Contraseña (8 o más)"><button class="go" onclick="reg()">Crear cuenta</button></div>`;
P.ofi=()=>adm?ofiBase():'<div class="box"><h2>Administrador</h2><p>Entra con la cuenta de administrador.</p></div>';
async function entrar(){const r=await db.auth.signInWithPassword({email:correo(V('em').replace(/\D/g,'')),password:V('cl1')});if(r.error)return say('Cédula o contraseña incorrecta.');await traer(true);go('home')}
reg=async()=>{const nombre=V('rn'),apellido=V('ra'),cedula=V('rc').replace(/\D/g,''),telefono=V('rt').replace(/\D/g,''),password=V('rp');
 if(!nombre||!apellido||!/^\d{6,9}$/.test(cedula)||!/^04\d{9}$/.test(telefono)||password.length<8)return say('Revisa nombre, apellido, cédula, teléfono y contraseña de 8 o más.');
 const r=await db.auth.signUp({email:correo(cedula),password,options:{data:{nombre,apellido,cedula,telefono,mayor:'true'}}});
 if(r.error)return error(r.error);if(!r.data.session)return say('Falta apagar Confirm email en Supabase.');await traer(true);go('home')};
async function salir(){await db.auth.signOut();await traer(true);go('home')}

async function avisarTelegram(){const {data:{session}}=await db.auth.getSession();
 if(session)fetch('/api/telegram',{method:'POST',headers:{Authorization:'Bearer '+session.access_token}}).catch(()=>{})}

// jugadas
const enviar_=(tipo,h,h2,mod,lado,monto)=>rpc('publicar',{p_carrera:carr[rk(race)].id,p_tipo:tipo,p_caballo:h,p_caballo2:h2,p_modalidad:mod,p_lado:lado=='da'?'banquea':lado,p_monto:monto},'Jugada recibida.');
publicar=()=>{if(!me())return go('cuenta');const c=mode=='c';enviar_(mode,c?ca:sel.h,c?cb:null,c?null:+V('x'),c?'juega':sel.col,Math.round(+V('st')*100))};
tomar=p=>{if(!me())return go('cuenta');const tot=suma(de(sel.h,sel.col).filter(b=>b.st=='abierta'&&b.p==p&&b.u!=S.me)),q=Math.round(+V('q'+p)*100);
 if(!(q>=Math.min(100000,tot)))return say('La entrada mínima es 1.000 Bs.');enviar_('p',sel.h,null,p,sel.col,q)};
aceptar=id=>{if(!me())return go('cuenta');rpc('aceptar',{p_id:id,p_monto:Math.round(+V('q'+id)*100)},'Emparejada.')};
borrar=id=>rpc('eliminar_apuesta',{p_id:id},'Apuesta eliminada.');
recargar=()=>{const tel=V('tel').replace(/\D/g,''),ref=V('ref'),b=V('bco'),m=Math.round(+V('amt')*100);
 if(!b||!/^\d{6}$/.test(ref))return say('Elige el banco y escribe los 6 números de referencia.');
 rpc('pedir_recarga',{p_monto:m,p_banco:`Desde ${b} a ${PM[pm][0]}`,p_telefono:tel,p_referencia:ref},'Recarga enviada. Será verificada y aprobada en los próximos 3 minutos.').then(ok=>{if(ok){aviso('Recarga enviada. Será verificada y aprobada en los próximos 3 minutos.');avisarTelegram()}})};
retirar=()=>{const b=V('bco2');if(!b)return say('Elige el banco.');rpc('pedir_retiro',{p_monto:Math.round(+V('ret')*100),p_banco:b},'Retiro enviado. Será verificado y aprobado en los próximos 3 minutos.').then(ok=>{if(ok){aviso('Retiro enviado. Será verificado y aprobado en los próximos 3 minutos.');avisarTelegram()}})};

// administrador
resolver=(id,ok)=>rpc('resolver',{p_id:id,p_aprobar:!!ok},'Listo.');
const guardar=(c,salida,caballos,id)=>rpc('guardar_carrera',{p_id:id,p_hipodromo:c.hipodromo,p_numero:c.numero,p_salida:salida,p_caballos:caballos},'Carrera guardada.');
cargar=()=>{const t=+V('ct'),r=+V('cr'),f=V('cf'),h=V('ch'),lista=[];
 for(let i=0;i<MAX_CAB;i++){const c=['n','j','e'].map(x=>V(x+i).replace(/[<>&"]/g,''));if(c[0]){if(lista.length!=i)return say('No dejes números vacíos en el medio.');lista.push(c)}}
 if(!f||!h||lista.length<2)return say('Indica fecha, hora y al menos 2 caballos.');
 const c=editando?carr[editando]:carr[t+'-'+r],sigue=c&&c.estado=='abierta'&&(!!editando||new Date(c.salida)>new Date());
 const dist=V('cd'),sup=V('cs');
 if(!(+dist>0)||!sup)return say('Indica la distancia y la superficie.');
 const salida=+new Date(f+'T'+h);
 // no deja repetir el mismo número de carrera el mismo día
 if(Object.values(carr).some(x=>x.estado=='abierta'&&!x.oculta&&x.hipodromo==T[t]&&+x.numero==r&&new Date(x.salida).toLocaleDateString('en-CA')==f&&!(sigue&&x.id==c.id)))return say('Esa carrera ya está cargada. Edítala o elimínala primero.');
 if(Object.values(carr).some(x=>x.estado=='abierta'&&x.hipodromo==T[t]&&+new Date(x.salida)==salida&&!(sigue&&x.id==c.id)))return say('Ya hay una carrera a esa hora en ese hipódromo.');
 if(guardando)return;guardando=true;
 db.rpc('guardar_carrera',{p_id:sigue?c.id:null,p_hipodromo:T[t],p_numero:r,p_salida:new Date(f+'T'+h).toISOString(),p_caballos:lista}).then(g=>g.error?error(g.error):rpc('poner_pista',{p_carrera:g.data,p_pista:dist+' mts '+sup.toLowerCase()},'Carrera guardada.')).finally(()=>{guardando=false;editando=null})};
mover=min=>{const c=carr[V('ht')+'-'+V('hr')];if(!c||c.estado!='abierta')return say('Esa carrera no está abierta.');
 let d=new Date(c.salida);if(min)d=new Date(+d+min*60000);else{if(!V('hh'))return say('Indica la hora.');const [H_,M_]=V('hh').split(':');d.setHours(+H_,+M_,0,0)}
 guardar(c,d.toISOString(),c.caballos,c.id)};
let seguro='';
const confirmar=(x,t)=>{if(seguro==x){seguro='';return true}seguro=x;say(t);aviso(t);return false};
eliminar=async k=>{const c=carr[k];if(!c||!confirmar('e'+k,'Toca Eliminar otra vez. Las jugadas activas se devuelven.'))return;
 if(c.estado=='abierta'&&!await rpc('anular_carrera',{p_carrera:c.id}))return;rpc('ocultar_carrera',{p_carrera:c.id},'Carrera eliminada.')};
quitar=()=>eliminar(V('ht')+'-'+V('hr'));
retirarCab=()=>{const c=carr[V('ct')+'-'+V('cr')],n=+V('cn');if(!c)return say('Esa carrera no está cargada.');
 if(confirmar('r'+c.id+n,'Toca Retirar otra vez para confirmar el retiro del '+n+'.'))rpc('retirar_caballo',{p_carrera:c.id,p_caballo:n},'Caballo retirado.')};
liquidar=(k,tipo)=>{const c=carr[k];if(!tipo){if(confirmar('a'+k,'Toca Anular otra vez para confirmar.'))rpc('anular_carrera',{p_carrera:c.id},'Carrera anulada.');return}
 const t=V('orden').replace(/\s/g,'');if(!/^\d+([-=]\d+)*$/.test(t))return say('Escribe la llegada así: 3-1-5=2');
 if(confirmar(k+t,'Llegada '+t+'. Toca Pagar otra vez para confirmar.'))rpc('pagar_carrera',{p_carrera:c.id,p_llegada:t.split('-').map(g=>g.split('=').map(Number))},'Carrera pagada.')};

db.auth.onAuthStateChange(()=>setTimeout(()=>traer(false),0));
// mientras el cliente escribe no se consulta ni se anima nada, para que no se trabe el teclado
const tecleando=()=>['INPUT','TEXTAREA','SELECT'].includes((document.activeElement||{}).tagName);
const quieto=document.createElement('style');
quieto.textContent='body:has(input:focus)::after{display:none}body:has(input:focus) *,body:has(input:focus) *::before,body:has(input:focus) *::after{animation:none!important}';
document.head.appendChild(quieto);
draw();setInterval(()=>{if(!tecleando()&&!document.hidden)traer(false)},5000);

// botón admin al pie: solo aparece en la cuenta de administrador
const dibujar=draw;
draw=()=>{dibujar();$('foot').hidden=!adm;
 if($('orden'))$('orden').placeholder='Primeros 5, ej: 3-1-5-2-4';
 // el botón "Registrarme" del menú abre el registro, no el ingreso
 if(!perfil)for(const b of document.querySelectorAll('#nav button'))if(b.textContent.trim()=='Registrarme')b.onclick=()=>ir('registro');
 // sin sesión: dos botones separados arriba
 if(S.age&&!perfil)$('who').innerHTML='<div class="row"><button class="go brillo" onclick="ir(\'entrar\')">Ingresar</button><button class="go brillo" onclick="ir(\'registro\')">Registrarme</button></div>'};
draw();


// lápiz para editar una carrera ya cargada
let editando=null;
const listaBase=carreras,irBase=go;
carreras=()=>listaBase().replace(/<button onclick="eliminar\('([^']+)'\)">/g,(m,k)=>(carr[k]&&carr[k].estado=='abierta'?`<button onclick="editar('${k}')">✏️ Editar</button> `:'')+m);
go=v=>{editando=null;irBase(v)};
function editar(k){const x=carr[k],d=new Date(x.salida),pista=(x.pista||'').split(' mts ');
 $('ct').value=T.indexOf(x.hipodromo);$('cr').value=x.numero;$('cf').value=d.toLocaleDateString('en-CA');$('ch').value=d.toTimeString().slice(0,5);
 $('cd').value=pista[0]||'';$('cs').value=[...$('cs').options].map(o=>o.value).find(o=>o.toLowerCase()==pista[1])||'';
 for(let i=0;i<MAX_CAB;i++)['n','j','e'].forEach((l,j)=>$(l+i).value=(x.caballos[i]||[])[j]||'');
 editando=k;$('ct').scrollIntoView();say('Editando. Cambia lo que necesites y toca Cargar carrera para guardar.');aviso('✏️ Editando la carrera. Toca Cargar carrera para guardar.')}

// olvidé mi contraseña (por WhatsApp) y cambio de clave
const WHATSAPP='584146009235'; // número del administrador
let temporal=null;
function olvide(){const c=V('em').replace(/\D/g,'');
 location.href='https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent('Hola, olvidé mi contraseña de Exaggerator.'+(c?' Mi cédula es '+c+'.':''))}
async function cambiarClave(){const p=V('nueva');if(p.length<8)return say('La clave debe tener 8 caracteres o más.');
 const r=await db.auth.updateUser({password:p});if(r.error)return error(r.error);$('nueva').value='';say('Contraseña cambiada.');aviso('✅ Contraseña cambiada.')}
async function darClave(){const ced=V('rced').replace(/\D/g,''),u=Object.values(S.u).find(x=>x.ci==ced);
 if(!u)return say('No hay un cliente con esa cédula.');
 if(!confirmar('k'+ced,u.n+', teléfono '+u.t+'. Confirma que te escribió desde ese número y toca otra vez.'))return;
 const clave=[...crypto.getRandomValues(new Uint32Array(8))].map(n=>'abcdefghjkmnpqrstuvwxyz23456789'[n%31]).join('');
 const r=await db.rpc('clave_temporal',{p_cedula:ced,p_clave:clave});if(r.error)return error(r.error);
 temporal={n:u.n,t:u.t,clave};draw()}
const cuentaPrevia=P.cuenta,ofiPrevia=P.ofi;
P.cuenta=()=>cuentaPrevia()+(perfil?'<div class="box"><h3>Cambiar contraseña</h3><input id="nueva" type="password" placeholder="Nueva contraseña (8 o más)"><button class="go" onclick="cambiarClave()">Cambiar</button></div>'
 :modo=='entrar'?'<button onclick="olvide()">Olvidé mi contraseña</button>':'');
P.ofi=()=>ofiPrevia()+(adm?`<div class="box"><h3>Clave temporal para un cliente</h3><input id="rced" inputmode="numeric" placeholder="Cédula del cliente"><button class="go" onclick="darClave()">Generar clave</button>${temporal?`<p>${esc(temporal.n)}: <b>${temporal.clave}</b></p><a style="color:var(--sun)" target="_blank" href="https://wa.me/58${temporal.t.slice(1)}?text=${encodeURIComponent('Tu clave temporal de Exaggerator es '+temporal.clave+'. Entra y cámbiala en Mi cuenta.')}">Enviar por WhatsApp</a>`:''}</div>`:'');

// pegar gaceta: saca solo número, ejemplar, jinete y entrenador
T.push('🇺🇸 Turf Paradise','🇺🇸 Delta Downs','🇺🇸 Mahoning Valley','🇺🇸 Parx Racing');
function leerGaceta(texto){
 const l=texto.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),res=[];
 l.forEach((x,i)=>{if(!/^(AE\s+)?Stud\s*:/i.test(x))return;
  // número: la primera línea de solo dígitos antes de "Stud:"
  const num=[l[i-1],l[i-2],l[i-3]].find(v=>/^\d{1,2}[A-Z]?$/.test(v||''));
  let p=i+2;while(p<l.length&&p<i+10&&!/^\d{2},\d$/.test(l[p]))p++;
  if(!/^\d{2},\d$/.test(l[p]||''))return;
  res.push({num:parseInt(num)||res.length+1,caballo:l[i+1],jinete:l[p-1],entrenador:(l[p+1]||'').split(/\s+\d{2}\/\d{2}\s/)[0]})});
 return res}
function usarGaceta(){const t=$('gac').value,h=leerGaceta(t).filter(c=>c.num>=1&&c.num<=MAX_CAB);
 if(!h.length)return say('No encontré caballos. Copia desde el número del primero, incluyendo las líneas "Stud:".');
 for(let i=0;i<MAX_CAB;i++)for(const x of ['n','j','e'])$(x+i).value='';
 for(const c of h){$('n'+(c.num-1)).value=c.caballo;$('j'+(c.num-1)).value=c.jinete;$('e'+(c.num-1)).value=c.entrenador}
 const m=t.match(/(\d{3,4})\s*metros/i),s=t.match(/\b(Arena|Grama)\b/i);
 if(m)$('cd').value=m[1];if(s)$('cs').value=s[1][0].toUpperCase()+s[1].slice(1).toLowerCase();
 const max=Math.max(...h.map(c=>c.num)),faltan=[...Array(max)].map((_,i)=>i+1).filter(n=>!h.some(c=>c.num==n));
 const msg=h.length+' caballos copiados.'+(faltan.length?' Faltan los números: '+faltan.join(', ')+'.':'')+' Revisa antes de guardar.';say(msg);aviso(msg)}
const dibujar2=draw;
draw=()=>{dibujar2();
 // completa la tabla del admin hasta MAX_CAB filas
 if($('n0'))for(let i=0;i<MAX_CAB;i++)if(!$('n'+i))$('n0').parentNode.insertAdjacentHTML('beforeend',`<b>${i+1}</b>`+['n','j','e'].map((c,x)=>`<input id="${c}${i}" aria-label="${['Ejemplar','Jinete','Entrenador'][x]} ${i+1}">`).join(''));
if($('cs')&&!$('gac'))$('cs').insertAdjacentHTML('afterend','<textarea id="gac" rows="5" placeholder="Pega aquí el texto de la gaceta (una carrera)"></textarea><button class="go" onclick="usarGaceta()">Sacar datos de la gaceta</button> <button onclick="borrarCasillas()">🗑️ Borrar casillas</button>')};
function borrarCasillas(){for(let i=0;i<MAX_CAB;i++)for(const x of ['n','j','e'])$(x+i).value='';$('gac').value='';editando=null;say('Casillas borradas.')}
draw();

// hipódromos ordenados por la carrera que sale primero
const dibujar3=draw;
draw=()=>{dibujar3();
 const cajas=[...document.querySelectorAll('#app > .box')].filter(b=>b.querySelector('h3')&&T.includes(b.querySelector('h3').textContent.trim()));
 if(cajas.length<2)return;
 const primera=b=>{const n=b.querySelector('h3').textContent.trim();
  return Math.min(...Object.values(carr).filter(x=>x.hipodromo==n&&x.estado=='abierta'&&!x.oculta&&new Date(x.salida)>new Date()).map(x=>+new Date(x.salida)),Number.MAX_SAFE_INTEGER)};
 const marca=document.createComment('');cajas[0].before(marca);
 for(const b of cajas.sort((a,b)=>primera(a)-primera(b)))marca.before(b);marca.remove()};
draw();

// ===== detalles visuales =====
const estilo=document.createElement('style');
estilo.textContent=`
.saldo,#bar,.box button,td button{font-variant-numeric:tabular-nums}
header #who{gap:12px!important}
header .saldo{border:1px solid #c9a93e!important}
header .rec summary{background:linear-gradient(180deg,#f7d46a,#d9a92b)!important;border:1px solid #ffe59a;box-shadow:0 2px 8px #0006}
.contador{display:inline-block;margin-left:8px;padding:1px 8px;border:1px solid #8a7a2e;border-radius:99px;color:var(--sun);font-size:.68rem}
body[data-v=pistas] #app>.box{padding:10px!important;margin:9px 0!important;border-top:2px solid #c9a93e;background:linear-gradient(180deg,#17553f,#10412f)}
body[data-v=pistas] #app>.box h3{display:flex;justify-content:space-between;align-items:center;margin:0 0 8px!important}
.estado{font-size:.62rem;font-weight:600;padding:2px 8px;border-radius:99px;border:1px solid #ffffff55;color:#e8f2ec}
.estado.ya{background:#f0b429;border-color:#f0b429;color:#10241d}
body[data-v=pistas] #app>.box .row{display:grid!important;grid-template-columns:repeat(4,1fr);gap:6px}
body[data-v=pistas] #app>.box .row button{margin:0;width:100%;min-width:0;line-height:1.25;background:#ffffff0a;border:1px solid #ffffff22;box-shadow:none;color:#cfe0d6;animation:none}
body[data-v=pistas] #app>.box .row button.prox{background:linear-gradient(180deg,#f7d46a,#d9a92b);border-color:#ffe59a;color:#10241d;font-weight:700;box-shadow:0 0 10px #f0c14b99}
#bar svg *{stroke-width:1.6px!important;vector-effect:non-scaling-stroke}
#bar button{position:relative}
#bar button.activo{color:var(--sun)}
#bar button.activo::before{content:'';position:absolute;top:0;left:22%;right:22%;height:3px;border-radius:0 0 3px 3px;background:var(--sun)}
`;
document.head.appendChild(estilo);
const falta=ms=>{const m=Math.ceil((ms-Date.now())/60000);return m<60?m+' min':m<1440?Math.floor(m/60)+' h '+(m%60)+' min':Math.floor(m/1440)+' d'};
function etiquetas(){
 const cajas=[...document.querySelectorAll('#app > .box')].filter(b=>b.querySelector('h3'));
 if(view!='pistas')return;
 let activos=0;
 for(const b of cajas){const h=b.querySelector('h3'),n=h.dataset.n||(h.dataset.n=h.textContent.trim());if(!T.includes(n))continue;
  const s=Object.values(carr).filter(x=>x.hipodromo==n&&x.estado=='abierta'&&!x.oculta&&new Date(x.salida)>new Date()).map(x=>+new Date(x.salida));
  if(!s.length)continue;activos++;const t=Math.min(...s),pronto=t-Date.now()<=15*60000;
  let e=h.querySelector('.estado');if(!e){e=document.createElement('span');h.appendChild(e)}
  e.className='estado'+(pronto?' ya':'');e.textContent=(pronto?'POR CERRAR · ':activos==1?'PRÓXIMA · ':'En ')+falta(t)}
 const sub=document.querySelector('#app > small');
 if(sub&&activos){let c=sub.querySelector('.contador');if(!c){c=document.createElement('span');c.className='contador';sub.appendChild(c)}
  c.textContent=activos+(activos==1?' hipódromo activo':' hipódromos activos')}}
const dibujar4=draw;
draw=()=>{dibujar4();
 if(view=='pistas')for(const x of document.querySelectorAll('#app > .box .row button')){const p=x.textContent.trim().split(/\s+/);if(p.length==2&&!x.querySelector('br'))x.innerHTML=p[0]+'<br>'+p[1]}
 etiquetas();
 const i={mis:2,his:3,cuenta:4}[view]; // el botón VS/Puestos cambia de modo, no es una pestaña activa
 document.querySelectorAll('#bar button').forEach((x,j)=>x.classList.toggle('activo',j===i))};
draw();setInterval(etiquetas,30000);

// bordes dorados brillantes
const brillo=document.createElement('style');
brillo.textContent=`
body[data-v=pistas] #app>.box{border:1.5px solid #ffd966!important;border-top-width:3px!important;box-shadow:0 0 8px #ffcf4d99,0 0 18px #ffcf4d40,inset 0 0 10px #ffcf4d26!important}
header .saldo{border:1.5px solid #ffd966!important;box-shadow:0 0 8px #ffcf4d80}
header .rec summary{box-shadow:0 0 12px #ffd966cc!important}
`;
document.head.appendChild(brillo);

// dorado metálico como el del logo
const metal=document.createElement('style');
metal.textContent=`
:root{--oro:linear-gradient(115deg,#b08a2e 0%,#f3d775 18%,#fff6c4 30%,#d9b348 45%,#b9922f 60%,#ffe58f 76%,#fff3b8 84%,#bd9532 100%)}
.estado,.estado.ya,.contador,header .rec summary,.go,body[data-v=pistas] #app>.box .row button.prox{
 background:var(--oro) 0 0/220% 100%!important;color:#22190a!important;border:1px solid #fff0a8!important;font-weight:700;
 box-shadow:0 0 9px #ffd966aa,inset 0 1px 0 #fffbe0!important;animation:destello 3.5s ease-in-out infinite alternate!important}
body[data-v=pistas] #app>.box{border:2px solid transparent!important;
 background:linear-gradient(180deg,#17553f,#10412f) padding-box,var(--oro) border-box!important;
 box-shadow:0 0 10px #ffd966aa,0 0 22px #ffcf4d44!important}
header .saldo{border:2px solid transparent!important;background:linear-gradient(#0f3b2b,#0f3b2b) padding-box,var(--oro) border-box!important}
#bar{border-top:2px solid transparent!important;border-image:var(--oro) 1}
#bar button.activo::before{background:var(--oro)}
@keyframes destello{from{background-position:0 0}to{background-position:100% 0}}
`;
document.head.appendChild(metal);

// nombre del cliente arriba del saldo
const nombreCss=document.createElement('style');
nombreCss.textContent=`header #who{flex-wrap:wrap!important;row-gap:4px!important}
.cliente{width:100%;text-align:right;font-size:.75rem;font-weight:700;color:#f7dc7a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;
document.head.appendChild(nombreCss);
const dibujar5=draw;
draw=()=>{dibujar5();
 if(!perfil||!$('who').querySelector('.saldo'))return;
 const e=document.createElement('div');e.className='cliente';
 e.textContent='👤 '+perfil.nombre+' '+perfil.apellido;$('who').prepend(e)};
draw();

// ===== diseño propio para caballo contra caballo =====
const vsCss=document.createElement('style');
vsCss.textContent=`
.vs-tit{display:flex;gap:9px;align-items:center;margin:4px 0}.vs-tit h2{margin:0!important}.vs-tit small{display:block;opacity:.75;font-size:.7rem}
.escudo{display:grid;place-items:center;flex:none;width:36px;height:40px;background:var(--oro);color:#22190a;font-weight:800;font-style:italic;font-size:.9rem;clip-path:polygon(0 0,100% 0,100% 62%,50% 100%,0 62%);filter:drop-shadow(0 0 5px #ffd966)}
.fichas{display:flex;gap:6px;overflow-x:auto;padding:4px 2px}.fichas button{flex:none;margin:0!important;border-radius:99px;font-size:.74rem!important;padding:5px 11px!important;min-height:0!important}
.fichas button.on{background:var(--oro)!important;color:#22190a!important;font-weight:700}
.duelo-c{border:2px solid transparent;border-radius:14px;background:linear-gradient(#10412f,#10412f) padding-box,var(--oro) border-box;box-shadow:0 0 10px #ffd96677;margin:10px 0}
.duelo-c header,.duelo-c .cab{display:block;font-size:.72rem;font-weight:700;padding:6px 10px;border:0}
.lados{display:grid;grid-template-columns:1fr 1fr;position:relative}.lados>.escudo{position:absolute;left:50%;top:22px;transform:translateX(-50%);z-index:2}
.lado{padding:8px 9px;min-width:0;color:#fff;text-shadow:0 1px 2px #000;background-image:linear-gradient(#0000008c,#000000a6)}
.lado.der{text-align:right}.lado b{display:block;font-size:.8rem;line-height:1.2}.lado small{display:block;font-size:.62rem;opacity:.85}
.seda{display:flex;gap:6px;align-items:center;margin-bottom:3px}.lado.der .seda{flex-direction:row-reverse}.seda svg{width:38px;height:36px}
.seda i{font-style:normal;font-weight:800;border-radius:6px;padding:1px 8px;border:1px solid #fff8;text-shadow:none}
.elige{padding:6px 8px 0}.elige summary{list-style:none;cursor:pointer;text-align:center;border-radius:9px;padding:8px 4px;font-weight:800;font-size:.76rem;background:var(--oro);color:#22190a}
.elige summary::-webkit-details-marker{display:none}
.elige .op{display:flex;gap:7px;align-items:center;width:100%;margin:3px 0 0!important;padding:4px 6px!important;font-size:.7rem!important;text-align:left;min-height:0!important}
.op i{font-style:normal;font-weight:800;width:21px;height:23px;display:grid;place-items:center;border-radius:4px;flex:none}
.dos{display:grid;grid-template-columns:1fr 1fr;align-items:start}
.pon{display:flex;gap:6px;padding:8px}.pon input{flex:1;min-width:0;margin:0!important;padding:7px 9px!important;font-size:.85rem!important}.pon button{margin:0!important;padding:7px 18px!important;min-height:0!important}
`;
document.head.appendChild(vsCss);
const colorDe=n=>C[(n-1)%C.length];
const tintaDe=n=>{const h=colorDe(n).slice(1),f=h.length==3?[...h].map(x=>x+x).join(''):h,[r,g,b]=[0,2,4].map(i=>parseInt(f.substr(i,2),16));return r*.3+g*.6+b*.1>150?'#111':'#fff'};
const seda=n=>`<svg viewBox="0 0 40 38" aria-hidden="true"><path d="M13 9 3 16l4 8 5-3v15h16V21l5 3 4-8-10-7q-7 5-14 0z" fill="${colorDe(n)}" stroke="#fff" stroke-width="1.5"/><path d="M20 17l1.8 4h4.2l-3.4 2.7 1.3 4.3-3.9-2.6-3.9 2.6 1.3-4.3-3.4-2.7h4.2z" fill="${tintaDe(n)}"/><path d="M14 7q6-9 12 0z" fill="${colorDe(n)}" stroke="#fff"/></svg>`;
const numero=n=>`<i style="background:${colorDe(n)};color:${tintaDe(n)}">${n}</i>`;
const lado=(n,arriba,der)=>{const c=hs(rk(race))[n-1];return `<div class="lado${der?' der':''}" style="background-color:${colorDe(n)}"><div class="seda">${seda(n)}${numero(n)}</div><small>${arriba}</small><b>${esc(c[0])}</b><small>J: ${esc(c[1]||'-')}</small></div>`};
const elegir=(n,v)=>`<details class="elige" id="el-${v}"><summary>#${n} ${esc(hs(rk(race))[n-1][0])} ▾</summary>${vivos(rk(race)).map(x=>`<button class="op" onclick="escogerVS('${v}',${x})">${numero(x)}<span>${esc(hs(rk(race))[x-1][0])}</span></button>`).join('')}</details>`;
let montoVS='';
function escogerVS(v,n){if(v=='ca'){if(n==cb)cb=ca;ca=n}else{if(n==ca)ca=cb;cb=n}$('el-'+v).open=false;draw()}
function apostarVS(){if(!(+V('st')>0))return say('Escribe el monto de tu apuesta.');publicar()}
function irCarrera(t,r){race={t,r};sel=null;montoVS='';draw()}
function vistaVS(){
 const k=rk(race),d=ficha(k);
 const abiertas_=Object.entries(carr).filter(([q,x])=>q.split('-').length==2&&x.estado=='abierta'&&!x.oculta&&new Date(x.salida)>new Date()).sort((a,b)=>new Date(a[1].salida)-new Date(b[1].salida)).map(([q])=>q.split('-').map(Number));
 const pistas=[...new Set(abiertas_.map(a=>a[0]))],carreras_=abiertas_.filter(a=>a[0]==race.t);
 const vv=vivos(k);if(!vv.includes(ca))ca=vv[0];if(!vv.includes(cb)||cb==ca)cb=vv.find(n=>n!=ca);
 const l=S.bets.filter(b=>b.k==k&&b.m=='c'&&b.st=='abierta'&&b.u!=S.me);
 const titulo=`${T[race.t]} • ${race.r}ª carrera - ${d.hora}`;
 return `<button onclick="go('pistas')">Volver a hipódromos</button><div class="vs-tit"><span class="escudo">VS</span><div><h2>Caballo contra caballo</h2><small>Duelos directos • ${pistas.length} hipódromos activos</small></div></div>
 <div class="fichas">${pistas.map(t=>`<button class="${t==race.t?'on':''}" onclick="irCarrera(${t},${abiertas_.find(a=>a[0]==t)[1]})">${T[t]}</button>`).join('')}</div>
 <div class="fichas">${carreras_.map(([t,r])=>`<button class="${r==race.r?'on':''}" onclick="irCarrera(${t},${r})">${r}ª ${ficha(t+'-'+r).hora}</button>`).join('')}</div>
 <div class="duelo-c"><div class="cab">${titulo} • Arma tu duelo</div><div class="lados">${lado(ca,'Tú juegas a')}<span class="escudo">VS</span>${lado(cb,'Contra',1)}</div>
  <div class="dos">${elegir(ca,'ca')}${elegir(cb,'cb')}</div>
  <div class="pon"><input id="st" type="number" inputmode="decimal" placeholder="Monto en Bs" aria-label="Monto en Bs" oninput="montoVS=this.value"><button class="go" onclick="apostarVS()">Apostar</button></div></div>
 <h3>Duelos esperando rival</h3>${l.map((b,i)=>`<div class="duelo-c"><div class="cab">${titulo} • Duelo ${i+1} • ${bs(b.a)}</div><div class="lados">${lado(b.h,'El rival juega')}<span class="escudo">VS</span>${lado(b.h2,'Tú juegas',1)}</div><div class="pon"><input id="q${b.id}" type="number" inputmode="decimal" placeholder="Monto en Bs" aria-label="Monto en Bs"><button class="go" onclick="aceptar(${b.id})">Apostar</button></div></div>`).join('')||'<p class="m">Todavía no hay duelos. Arma el primero arriba.</p>'}`}
const jugarBase=P.jugar;
P.jugar=()=>mode=='c'?vistaVS():jugarBase();
const dibujar6=draw;
draw=()=>{const abiertos=[...document.querySelectorAll('details.elige[open]')].map(x=>x.id);dibujar6();
 if(view!='jugar'||mode!='c')return;
 for(const id of abiertos)if($(id))$(id).open=true;
 if($('st'))$('st').value=montoVS};
draw();

// ===== entrada de VS: cartelera de duelos =====
const carCss=document.createElement('style');
carCss.textContent=`
.franja{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px}
.franja button{flex:none;margin:0!important;text-align:left;font-size:.7rem!important;padding:6px 10px!important;border:1px solid #ffd966!important;border-radius:10px;background:#0c3526!important;color:#fff}
.franja b{display:block;color:#f7dc7a;font-size:.8rem}
.cartel{margin:12px 0;border:2px solid transparent;border-radius:16px;overflow:hidden;background:linear-gradient(#0c3526,#0c3526) padding-box,var(--oro) border-box;box-shadow:0 0 12px #ffd96688}
.cartel .frente{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;width:100%;margin:0!important;border:0!important;border-radius:0;padding:14px 12px!important;color:#fff;text-align:left;text-shadow:0 1px 3px #000;background:linear-gradient(112deg,var(--a) 0 49.5%,#f7dc7a 49.5% 50.5%,var(--b) 50.5%)!important;box-shadow:none!important;animation:none!important}
.cartel .frente>span:last-child{text-align:right;font-size:.7rem}
.cartel .frente b{display:block;font-size:.95rem;line-height:1.2}
.cartel .frente>span:last-child b{color:#f7dc7a;font-size:1.25rem}
.cartel .escudo{width:44px;height:50px;font-size:1.1rem;text-shadow:none}
.cartel .fichas{padding:8px}
`;
document.head.appendChild(carCss);
const fondos=[['#163f7a','#7a1f27'],['#5a1d5e','#14563d'],['#7a4310','#1b2f63'],['#0f5960','#5c1f38']];
const porCorrer=()=>Object.entries(carr).filter(([k,x])=>k.split('-').length==2&&x.estado=='abierta'&&!x.oculta&&new Date(x.salida)>new Date()).sort((a,b)=>new Date(a[1].salida)-new Date(b[1].salida));
function irVS(t,r){mode='c';race={t,r};sel=null;montoVS='';go('jugar')}
function cartelera(){
 const lista=porCorrer(),claves=lista.map(a=>a[0]),pistas=[...new Set(claves.map(k=>+k.split('-')[0]))];
 const duelos=S.bets.filter(b=>b.m=='c'&&b.st=='abierta'&&b.u!=S.me&&claves.includes(b.k));
 return portada("Caballo contra caballo","Escoge tu pelea")+
 (duelos.length?`<h3>Duelos esperando rival</h3><div class="franja">${duelos.map(b=>{const [t,r]=b.k.split('-');return `<button onclick="irVS(${t},${r})"><b>#${b.h2} vs #${b.h} • ${bs(b.a)}</b>${T[t]} • ${r}ª</button>`}).join('')}</div>`:'')+
 (pistas.map((t,i)=>{const suyas=lista.filter(a=>+a[0].split('-')[0]==t),r=+suyas[0][0].split('-')[1],n=duelos.filter(b=>+b.k.split('-')[0]==t).length;
  return `<div class="cartel"><button class="frente" style="--a:${fondos[t%4][0]};--b:${fondos[t%4][1]}" onclick="irVS(${t},${r})"><span><b>${T[t]}</b><small class="cuenta" data-t="${+new Date(suyas[0][1].salida)}">Faltan ${falta(+new Date(suyas[0][1].salida))}</small></span><span class="escudo">VS</span><span><b>${n}</b>${n==1?'duelo esperando':'duelos esperando'}</span></button><div class="fichas">${suyas.map(([k])=>{const q=+k.split('-')[1];return `<button onclick="irVS(${t},${q})">${q}ª ${ficha(k).hora}</button>`}).join('')}</div></div>`}).join('')||'<p class="m">No hay carreras abiertas en este momento.</p>')}
const pistasBase=P.pistas;
P.pistas=()=>mode=='c'?cartelera():pistasBase();
setInterval(()=>{for(const e of document.querySelectorAll('.cuenta'))e.textContent='Faltan '+falta(+e.dataset.t)},30000);

// ===== admin: borrar cualquier carrera abierta, también las repetidas =====
const ofiAntes=P.ofi;
P.ofi=()=>ofiAntes()+(adm?`<div class="box"><h3>Borrar carreras abiertas</h3>${Object.entries(carr).filter(([k,x])=>x.estado=='abierta'&&!x.oculta).sort((a,b)=>a[1].hipodromo.localeCompare(b[1].hipodromo)||a[1].numero-b[1].numero).map(([k,x],i,todas)=>{const d=new Date(x.salida),rep=todas.filter(([,y])=>y.hipodromo==x.hipodromo&&y.numero==x.numero&&new Date(y.salida).toDateString()==d.toDateString()).length>1,j=S.bets.filter(b=>b.k==k&&['abierta','casada'].includes(b.st)).length;
 return `<p>${x.hipodromo}, ${x.numero}ª, ${d.toLocaleDateString('es-VE')} ${d.toTimeString().slice(0,5)}${rep?' <b style="color:var(--sun)">REPETIDA</b>':''}<br><small>${x.caballos.length} caballos, 1º: ${esc((x.caballos[0]||[])[0]||'-')}. Jugadas activas: ${j}</small> <button onclick="eliminar('${k}')">Eliminar</button></p>`}).join('')||'<p class="m">No hay carreras abiertas.</p>'}</div>`:'');
draw();

// ===== caballo con jinete galopando, y los mismos colores en puestos =====
const galopeCss=document.createElement('style');
galopeCss.textContent=`
.portada{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:4px 0 8px;padding:6px 10px;border:2px solid transparent;border-radius:14px;overflow:hidden;background:linear-gradient(112deg,#163f7a 0 57%,#f7dc7a 57% 57.8%,#7a1f27 57.8%) padding-box,var(--oro) border-box;box-shadow:0 0 12px #ffd96688;text-shadow:0 1px 3px #000}
.portada h2{margin:0!important;font-size:1.05rem!important;line-height:1.15;color:#fff}.portada small{font-size:.68rem;color:#f7dc7a}
.galope{width:128px;height:88px;flex:none;filter:drop-shadow(0 0 4px #ffd96699)}
.galope .cuerpo{animation:brinco .5s ease-in-out infinite alternate}
.galope .pata{animation:pata .5s ease-in-out infinite alternate}
.galope .p2{animation-delay:-.12s}.galope .p3{animation-direction:alternate-reverse}.galope .p4{animation-direction:alternate-reverse;animation-delay:-.12s}
.galope .suelo{stroke-dasharray:12 10;animation:suelo .35s linear infinite}
@keyframes pata{from{transform:rotate(34deg)}to{transform:rotate(-34deg)}}
@keyframes brinco{from{transform:translateY(1px)}to{transform:translateY(-3px)}}
@keyframes suelo{to{stroke-dashoffset:22}}
@media (prefers-reduced-motion:reduce){.galope *{animation:none!important}}
body[data-v=pistas] #app>.box{overflow:hidden}
body[data-v=pistas] #app>.box h3{margin:-10px -10px 9px!important;padding:10px;color:#fff;text-shadow:0 1px 3px #000;background:linear-gradient(112deg,var(--a) 0 56%,#f7dc7a 56% 56.8%,var(--b) 56.8%)}
body[data-v=pistas] #app>.box .estado{text-shadow:none}
`;
document.head.appendChild(galopeCss);
const pata=(n,x,y,c)=>`<g class="pata p${n}" style="transform-origin:${x}px ${y}px"><path d="M${x} ${y}l${n<3?-5:5} 15 ${n<3?-2:2} 14" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const galope=()=>`<svg class="galope" viewBox="0 0 128 88" aria-hidden="true">
<path class="suelo" d="M4 84h120" stroke="#f7dc7a" stroke-width="2" fill="none"/>
<g class="cuerpo">${pata(2,42,52,'#8a6420')}${pata(4,82,52,'#8a6420')}
<path d="M34 42C22 38 14 44 5 56c11-4 16-7 27-5z" fill="#b98c2c"/>
<path d="M32 40c9-7 24-4 36-4 7 0 11-6 17-14 4-6 9-9 13-9l1-7 5 7 13 13c2 3 0 7-4 7l-12-4c-4 8-7 20-15 27-7 6-18 3-30 4-13 1-26-1-28-9-1-5 1-9 4-11z" fill="#e2bb4e" stroke="#fff3b8" stroke-width="1"/>
<circle cx="103" cy="18" r="1.6" fill="#22190a"/>
${pata(1,36,52,'#d4a93c')}${pata(3,76,54,'#d4a93c')}
<path d="M55 37h19v8H58z" fill="#fff"/>
<path d="M62 40l-4-13 13 2 2 9-4 12" fill="none" stroke="#f2f2f2" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M57 29c3-11 12-16 23-14l-3 10-11 7z" fill="#e11" stroke="#fff" stroke-width="1"/>
<path d="M75 19l11 6 9-2" fill="none" stroke="#e11" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="84" cy="11" r="5.5" fill="#f1c7a0"/><path d="M78 10c0-9 13-9 13 0l4 1H78z" fill="#e11" stroke="#fff" stroke-width=".8"/>
<path d="M95 23l13 2" stroke="#3a2a10" stroke-width="1.2" fill="none"/></g></svg>`;
function portada(t,s){return `<div class="portada"><div><h2>${t}</h2><small>${s}</small></div>${galope()}</div>`}
const dibujar7=draw;
draw=()=>{dibujar7();
 if(view!='pistas')return;
 if(mode!='c'){const h=document.querySelector('#app > h2');if(h)h.outerHTML=portada('Juega tus puestos','Escoge tu carrera');
  for(const x of document.querySelectorAll('#app > .box h3')){const t=T.indexOf(x.dataset.n||x.textContent.trim());if(t>=0){x.style.setProperty('--a',fondos[t%4][0]);x.style.setProperty('--b',fondos[t%4][1])}}}};
draw();
