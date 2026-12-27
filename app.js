
const T=['🇻🇪 La Rinconada','🇻🇪 Valencia','🇺🇸 Gulfstream Park','🇺🇸 Santa Anita','🇺🇸 Aqueduct','🇺🇸 Turfway Park','🇺🇸 Los Alamitos','🇺🇸 Northfield Park','🇺🇸 Tampa Bay Downs'];
const K='exg-sin-uso';let S={u:{},me:null,bets:[],req:[],races:{},house:0,id:1};
try{S=JSON.parse(localStorage.getItem(K))||S}catch(e){}
let view='home',mode='p',race=null,adm=false;
const $=i=>document.getElementById(i),V=i=>$(i).value.trim();
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const bs=c=>(c/100).toLocaleString('es-VE',{minimumFractionDigits:2})+' Bs';
const nm=id=>esc(S.u[id]?S.u[id].n:'?');
const me=()=>S.u[S.me];
function save(){for(const b of S.bets)if(!b.tk){const c=hs(b.k),d=ficha(b.k);b.tk={f:Date.now(),fecha:d.fecha,hora:d.hora,c1:c[b.h-1],c2:b.m=='c'?c[b.h2-1]:null}}
 try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
function say(t){$('msg').textContent=t;if(t){aviso(t);clearTimeout(say.t);say.t=setTimeout(()=>$('aviso').hidden=true,6000)}}
function go(v){view=v;sel=null;say('');draw()}
// modalidad i (1..17) -> [puesto límite, resultado si llega ahí]
const M=i=>i==1?[1,1]:[Math.floor((i-2)/4)+2,[-.5,0,.5,1][(i-2)%4]];
const ML=i=>{const [n,v]=M(i);return v==1?n+'P':v==0?n+'N':v>0?n+'y'+n+'N':(n-1)+'y'+n+'N'};
// r: resultado para quien juega (1 gana, .5 gana mitad, 0 nini, -.5 pierde mitad, -1 pierde)
function res(b,pos,cnt){if(b.m=='c')return Math.sign(pos(b.h2)-pos(b.h));const [n,v]=M(b.p),x=pos(b.h),k=cnt(b.h),r=y=>y<n?1:y==n?v:-1;return k>1&&x==n&&v==1?.5:r(x)}
const rk=r=>r.t+'-'+r.r,rname=r=>T[r.t]+', carrera '+r.r;
const opts=(n,f)=>Array.from({length:n},(_,i)=>`<option value="${i+1}">${f(i+1)}</option>`).join('');
const desc=b=>b.m=='p'?`Caballo #${b.h} a ${ML(b.p)}`:`${num(b.h)} contra ${num(b.h2)}`;

const BK=['Banco de Venezuela','Banesco','Mercantil','Provincial','BNC','Bancamiga','BDT','Banco del Tesoro'];
const bancos=()=>`<select id="bco"><option value="">Banco</option>${BK.map(b=>`<option>${b}</option>`).join('')}</select>`;
// Pago móvil de la empresa: [nombre, banco, teléfono, cédula]
const PM=[['Mercantil','Mercantil (0105)','04146009235','18402617'],['BDT','Banco Digital de los Trabajadores (0175)','04146009235','18402617']];
async function copiarPago(boton){const p=PM[pm],t=p[1].match(/\d{4}/)[0]+' '+p[2]+' '+p[3];let ok=true;
 try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();ok=document.execCommand('copy');a.remove()}
 boton.textContent=ok?'✅ Datos copiados':'No se pudo copiar, cópialos a mano'}
let pm=0;
function reg(){const n=V('rn'),ap=V('ra'),ci=V('rc').replace(/\D/g,''),t=V('rt').replace(/\D/g,'');
 if(!n||!ap||ci.length<6||ci.length>9||!/^04\d{9}$/.test(t))return say('Completa nombre, apellido, cédula y un teléfono móvil (04XX y 7 números).');
 const u=S.u[ci];
 if(u&&u.t!=t)return say('Esa cédula ya está registrada con otro teléfono.');
 if(!u&&Object.values(S.u).some(x=>x.t==t))return say('Ese teléfono ya está registrado con otra cédula.');
 if(!u)S.u[ci]={n:n+' '+ap,ci,t,s:0};S.me=ci;save();go('home')}
function enviar(tipo,a,info){S.req.push({id:S.id++,u:S.me,a,ref:info,tipo});save();draw();say(tipo+' enviado. Espera la aprobación del administrador.')}
function recargar(){const t=V('tel').replace(/\D/g,''),a=Math.round(+V('amt')*100),ref=V('ref'),b=V('bco');
 if(t!=me().t)return say('Debes pagar desde tu teléfono registrado. No se aceptan cuentas de terceros.');
 if(!b||!(a>=100000)||!/^\d{6}$/.test(ref))return say('Elige el banco, un monto desde 1.000 Bs y los 6 números de la referencia.');
 if(S.req.some(q=>q.ref.endsWith('Ref. '+ref)))return say('Esa referencia ya está en espera.');
 enviar('Recarga',a,`A ${PM[pm][0]}. Desde ${t}, ${b}, cédula ${me().ci}. Ref. ${ref}`)}
function retirar(){const a=Math.round(+V('ret')*100),b=V('bco2');
 if(!b||!(a>0))return say('Indica el monto y el banco.');
 if(a>me().s)return say('No tienes saldo suficiente para ese retiro.');
 me().s-=a;enviar('Retiro',a,`Pagar a ${b}, teléfono ${me().t}, cédula ${me().ci}`)}
function resolver(id,ok){const i=S.req.findIndex(x=>x.id==id),q=S.req[i];
 if(q.tipo=='Recarga'&&ok)S.u[q.u].s+=q.a;
 if(q.tipo=='Retiro'&&!ok)S.u[q.u].s+=q.a;
 S.req.splice(i,1);save();draw()}
function publicar(){if(!me())return go('cuenta');
 const c=mode=='c',h=c?ca:sel.h,x=c?cb:+V('x'),a=Math.round(+V('st')*100),lado=c?'juega':sel.col;
 if(cerrada(rk(race)))return say('Esta carrera ya cerró.');
 if(!(a>=100000))return say('La entrada mínima es 1.000 Bs.');
 if(a>me().s)return say('Saldo insuficiente. Recarga antes de jugar.');
 if(mode=='c'&&h==x)return say('Elige dos caballos distintos.');
 let resta=a;const hechas=[];
 if(!c)for(const b of orden(de(h,lado).filter(b=>b.st=='abierta'&&b.u!=S.me&&(lado=='juega'?b.p>=x:b.p<=x)).sort((m,n)=>m.p-n.p),lado)){
  if(!resta)break;const k=Math.min(resta,b.a),parte=k<b.a;casar(b,S.me,k);hechas.push(parte?S.bets.at(-1):b);resta-=k}
 if(resta){me().s-=resta;S.bets.push({id:S.id++,k:rk(race),race,m:mode,h,h2:x,p:x,a:resta,lado,u:S.me,v:null,st:'abierta'})}
 save();draw();
 if(hechas.length){say('Había una jugada mejor o igual abierta y te emparejamos con ella.');aviso('✅ Emparejada. Vas jugando '+hechas.map(txt).join(' y ')+(resta?'. Quedan '+bs(resta)+' sin emparejar':''))}
 else say('Jugada no emparejada aún. Te avisaremos cuando la emparejen.')}
function casar(b,v,amt){S.u[v].s-=amt;
 if(amt<b.a){b.a-=amt;S.bets.push({...b,id:S.id++,a:amt,v,vt:Date.now(),st:'casada',aviso:1})}else{b.vt=Date.now();b.v=v;b.st='casada';b.aviso=1}}
function rival(){S.u.bot=S.u.bot||{n:'Rival de prueba',s:1e9};return 'bot'}
function aceptar(id,bot){const b=S.bets.find(x=>x.id==id);
 if(b.st!='abierta'||cerrada(b.k))return;
 const v=bot?rival():S.me;if(!v)return go('cuenta');
 const amt=bot?b.a:Math.round(+V('q'+id)*100),min=Math.min(100000,b.a);
 if(v==b.u)return say('No puedes aceptar tu propia apuesta.');
 if(!(amt>=min))return say('Puedes apostar desde '+bs(min)+'.');
 if(S.u[v].s<amt)return say('Saldo insuficiente. Recarga antes de jugar.');
 const resta=Math.max(0,amt-b.a),va=amt-resta,parte=va<b.a;casar(b,v,va);const m=parte?S.bets.at(-1):b;
 if(resta){S.u[v].s-=resta;S.bets.push({id:S.id++,k:b.k,race:b.race,m:'c',h:b.h2,h2:b.h,p:b.h,a:resta,lado:'juega',u:v,v:null,st:'abierta'})}save();draw();if(resta)say('Quedan '+bs(resta)+' esperando que los emparejen.');if(!bot)aviso('✅ Emparejada. Vas jugando '+txt(m))}
function tomar(p){if(!me())return go('cuenta');if(cerrada(rk(race)))return;
 const l=de(sel.h,sel.col).filter(b=>b.st=='abierta'&&b.p==p&&b.u!=S.me),tot=suma(l),min=Math.min(100000,tot);
 let q=Math.round(+V('q'+p)*100);
 if(!tot)return say('Esa jugada ya no está disponible.');
 if(!(q>=min))return say('Puedes apostar desde '+bs(min)+'.');
 if(q>me().s)return say('Saldo insuficiente. Recarga antes de jugar.');
 const total=q;for(const b of l){if(!q)break;const a=Math.min(q,b.a);q-=a;casar(b,S.me,a)}
 if(q){me().s-=q;S.bets.push({id:S.id++,k:rk(race),race,m:'p',h:sel.h,h2:0,p,x:p,a:q,lado:sel.col,u:S.me,v:null,st:'abierta'})}
 save();draw();say('Emparejada por '+bs(total-q)+(q?'. Quedan '+bs(q)+' esperando que los emparejen.':'.'))}
function cerrar(k,orden){
 for(const b of S.bets){if(b.k!=k||(b.st!='abierta'&&b.st!='casada'))continue;
  b.res=orden?orden.map(g=>g.join('=')).join('-'):'Anulada';
  if(b.st=='abierta'||!orden){S.u[b.u].s+=b.a;if(b.v)S.u[b.v].s+=b.a;b.st='devuelta';continue}
  const gr=h=>orden.findIndex(g=>g.includes(h)),cnt=h=>orden[gr(h)].length,pos=h=>orden.slice(0,gr(h)).flat().length+1;
  const r=res(b,pos,cnt),j=b.lado=='juega'?b.u:b.v,q=j==b.u?b.v:b.u;
  if(!r){S.u[j].s+=b.a;S.u[q].s+=b.a;b.st='devuelta';b.nini=1;continue}
  const win=r>0?j:q,lose=r>0?q:j,amt=Math.round(b.a*Math.abs(r)),com=Math.round(amt*.05);
  S.u[win].s+=b.a+amt-com;S.u[lose].s+=b.a-amt;S.house+=com;b.com=com;b.st='pagada';b.win=win;b.pago=b.a+amt-com;b.vuelve=b.a-amt}
 S.races[k]=orden?orden.map(g=>g.join('=')).join('-'):'Anulada';save();draw()}
let porPagar='';
function liquidar(k,tipo){let o=null;const vv=vivos(k);
 if(tipo=='azar')o=vv.map(n=>[Math.random(),n]).sort((a,b)=>a[0]-b[0]).map(a=>[a[1]]);
 if(tipo=='manual'){const t=V('orden').replace(/\s/g,'');o=t.split('-').map(g=>g.split('=').map(Number));const all=o.flat();
  if(all.length!=vv.length||new Set(all).size!=all.length||all.some(n=>!vv.includes(n)))return say('Escribe los '+vv.length+' caballos que corrieron: '+vv.join(', ')+'. Separa con - y usa = para empate.');
  if(porPagar!=k+':'+t){porPagar=k+':'+t;return say('Revisa: '+o.map((g,i)=>(o.slice(0,i).flat().length+1)+'º '+g.join(' y ')).join(', ')+'. Toca Pagar otra vez para confirmar.')}}
 porPagar='';cerrar(k,o)}
// a la hora de la carrera se devuelve lo no emparejado
function vence(){let n=0;for(const b of S.bets)if(b.st=='abierta'&&cerrada(b.k)){S.u[b.u].s+=b.a;b.st='devuelta';n++}if(n)save();return n}
function mover(min){const k=V('ht')+'-'+V('hr');if(S.races[k])return say('Esa carrera ya tiene resultado.');
 const d=ficha(k);let w=new Date(d.fecha+'T'+d.hora);
 if(min)w=new Date(w.getTime()+min*60000);else{if(!V('hh'))return say('Indica la nueva hora.');w=new Date(d.fecha+'T'+V('hh'))}
 const hora=w.toTimeString().slice(0,5),fecha=w.toLocaleDateString('en-CA');
 S.prog=S.prog||{};S.prog[k]={...d,fecha,hora};for(const b of S.bets)if(b.k==k&&b.tk){b.tk.hora=hora;b.tk.fecha=fecha}
 vence();save();draw();say(T[k.split('-')[0]]+', carrera '+k.split('-')[1]+': ahora corre a las '+hora+'.')}
function cardC(b){const mia=b.u==S.me;return `<div class="box"><p class="duelo">Juegan ${num(b.h)} vs ${num(b.h2)} por <b>${(b.a/100).toLocaleString('es-VE')} Bs</b></p>${datos(b.k)}${det(b.h,b.k)}${det(b.h2,b.k)}${mia?(`<small>Tu apuesta</small><div class="row"></div>`):`<div class="row"><input id="q${b.id}" type="number" inputmode="numeric" placeholder="Monto a apostar" aria-label="Monto a apostar"><button class="go" onclick="aceptar(${b.id})">Apostar</button></div>`}</div>`}

const C=['#e11','#fff','#1565c0','#fdea00','#00a651','#333','#f47c30','#f8b4c4','#00b3b3','#6a1b9a','#9e9e9e','#aeea00','#6d4c41','#800020'];
const H=[['Relámpago Azul','J. Pérez','N. Salas'],['Doña Victoria','M. Rojas','O. Ferrer'],['Gran Cacique','L. Medina','P. Guerra'],['Sol Llanero','C. Díaz','R. Ibarra'],['Brisa Marina','A. Suárez','E. Mora'],['Señor Justicia','R. Blanco','F. León'],['Bailarina Real','S. Torres','H. Rivas'],['Regla de Oro','E. Castillo','V. Paredes']];
let sel=null,ca=1,cb=2,vista='';
const num=i=>`<i class="n" style="background:${C[i-1]};color:${[2,4,8,12].includes(i)?'#000':'#fff'}">${i}</i>`;
const info=i=>{const c=hs(rk(race))[i-1];return `${num(i)}<span><b>${c[0]}</b><small>Jinete: ${c[1]}. Entrenador: ${c[2]}</small></span>`};
const lista=(titulo,val,v)=>`<p>${titulo}</p><details><summary class="h">${info(val)}</summary>${vivos(rk(race)).map(n=>`<button class="h" onclick="${v}=${n};draw()">${info(n)}</button>`).join('')}</details>`;
const pozo=(k,m)=>S.bets.filter(b=>b.k==k&&b.m==m&&['abierta','casada','pagada'].includes(b.st)).reduce((t,b)=>t+b.a*(b.v?2:1),0);
function jc(){const vv=vivos(rk(race));if(!vv.includes(ca))ca=vv[0];if(!vv.includes(cb)||cb==ca)cb=vv.find(n=>n!=ca);const l=S.bets.filter(b=>b.k==rk(race)&&b.m=='c'&&b.st=='abierta'&&b.u!=S.me);return `<button onclick="go('pistas')">Volver a hipódromos</button><h2>${rname(race)}</h2><p>${ficha(rk(race)).fecha.split('-').reverse().join('/')}, ${ficha(rk(race)).hora}${ficha(rk(race)).pista?'. '+ficha(rk(race)).pista:''}</p><div class="box">${lista('Apuesto a',ca,'ca')}<h2 style="text-align:center">VS</h2>${lista('Contra',cb,'cb')}<label>Monto en Bs<input id="st" type="number" min="1000" value="10000"></label><button class="go" onclick="publicar()">Publicar apuesta</button></div><div class="pozo"><span>Pozo VS</span><b>${bs(pozo(rk(race),'c'))}</b></div>${estado()}<h3>Propuestas de otros jugadores</h3>${l.map(cardC).join('')||'<p class="m">No hay propuestas de otros por ahora.</p>'}`}
function seed(){const k=rk(race),id=k+mode;S.seed=S.seed||{};if(S.seed[id]||cerrada(k))return;S.seed[id]=1;
 S.u.bot=S.u.bot||{n:'Rival de prueba',s:1e8};
 [[1,'da'],[4,'da'],[7,'juega']].forEach(([h,lado])=>{const a=mode=='c'?1000000:100000;S.u.bot.s-=a;S.bets.push({id:S.id++,k,race,m:mode,h,h2:h%8+1,p:5,a,lado:mode=='c'?'juega':lado,u:'bot',v:null,st:'abierta'})});save()}
const de=(h,col)=>S.bets.filter(b=>b.k==rk(race)&&b.m=='p'&&b.h==h&&b.lado!=col);
const suma=l=>l.reduce((t,b)=>t+b.a,0),grupos=l=>[...new Set(l.map(b=>b.p))].sort((a,b)=>a-b);
// quien juega quiere la modalidad más alta; quien banquea, la más baja
const orden=(l,col)=>col=='juega'?[...l].reverse():l;
function mejor(g,col){const p=orden(g,col)[0],l=de(sel_h,col).filter(b=>b.st=='abierta'&&b.p==p);return `<b>${ML(p)}</b>${bs(suma(l))}`}
let sel_h=1;
function cell(h,col){sel_h=h;const l=de(h,col),ab=l.filter(b=>b.st=='abierta'),ca=suma(l.filter(b=>b.st=='casada'));
 return `<td class="${col=='juega'?'j':'b'}"><button onclick="sel={h:${h},col:'${col}'};draw();$('pan').scrollIntoView()">${ab.length?mejor(grupos(ab),col):'Crear apuesta'}</button></td>`}
function panel(){const {h,col}=sel,t=col=='juega'?'Jugar':'Banquear',l=de(h,col).filter(b=>b.st=='abierta'&&b.u!=S.me);
 return `<div class="box" id="pan"><h3>${t} el <span class="chip">${num(h)}</span> ${hs(rk(race))[h-1][0]}</h3>${datos(rk(race))}${det(h,rk(race))}${orden(grupos(l),col).map(p=>`<p><b>${ML(p)}</b>: disponible ${bs(suma(l.filter(b=>b.p==p)))}</p><div class="row"><input id="q${p}" type="number" placeholder="Monto a apostar" aria-label="Monto a apostar"><button class="go" onclick="tomar(${p})">${t}</button></div>`).join('')}
 <h3>Crear mi apuesta</h3><label>Puestos<select id="x">${opts(17,ML)}</select></label><label>Monto en Bs<input id="st" type="number" min="1000" value="10000"></label><button class="go" onclick="publicar()">Crear apuesta</button> <button onclick="sel=null;draw()">Cerrar</button>
 </div>`}
function veinte(h,col){S.u.bot=S.u.bot||{n:'Rival de prueba',s:1e9};
 for(let i=0;i<20;i++){S.u.bot.s-=500000;S.bets.push({id:S.id++,k:rk(race),race,m:'p',h,h2:0,p:5,a:500000,lado:col=='juega'?'da':'juega',u:'bot',v:null,st:'abierta'})}save();draw()}
// texto de la jugada según el lado de quien la mira
// datos de la carrera y de los caballos, en letra pequeña
const datos=k=>{const [t,r]=k.split('-'),d=ficha(k);return `<small class="dt">${T[t]}, carrera ${r}. ${d.fecha.split('-').reverse().join('/')}, hora ${d.hora}${d.pista?'. '+d.pista:''}</small>`};
const det=(n,k)=>{const c=hs(k)[n-1];return `<small class="dt">${n}. ${c[0]}. Jinete: ${c[1]}. Entrenador: ${c[2]}</small>`};
function txt(b){const j=(b.u==S.me)==(b.lado=='juega');return linea(b)+datos(b.k)+(b.m=='c'?det(j?b.h:b.h2,b.k)+det(j?b.h2:b.h,b.k):det(b.h,b.k))}
function linea(b){const juego=(b.u==S.me)==(b.lado=='juega'),n=i=>`<span class="chip">${num(i)}</span> ${hs(b.k)[i-1][0]}`;
 if(b.m=='c')return `${n(juego?b.h:b.h2)} contra ${n(juego?b.h2:b.h)} por ${bs(b.a)}`;
 return `${juego?'':'(banqueando) '}${ML(b.p)} del ${n(b.h)} por ${bs(b.a)}`}
function estado(){const l=S.bets.filter(b=>S.me&&b.k==rk(race)&&b.m==mode&&(b.u==S.me||b.v==S.me)&&(b.st=='abierta'||b.st=='casada')).reverse();
 return l.map(b=>b.st=='abierta'?`<div class="box espera">⏳ <b>Jugada no emparejada aún</b><br>${txt(b)}${hora(b)}<br> ${boton(b)}</div>`:`<div class="box lista">✅ <b>Emparejada. Vas jugando</b><br>${txt(b)}${hora(b)}</div>`).join('')}
function prueba(){S.u['99999999']=S.u['99999999']||{n:'Jugador de prueba',ci:'99999999',t:'04120000000',s:0};S.u['99999999'].s+=10000000;S.me='99999999';save();draw();say('Listo: tienes 100.000 Bs ficticios. Entra en cualquiera de los dos bloques.')}
const hoy=()=>new Date().toLocaleDateString('en-CA');
function ficha(k){const p=(S.prog||{})[k];if(p)return p;const [t,r]=k.split('-').map(Number),m=13*60+t*20+r*30;return {fecha:hoy(),hora:(m/60|0)+':'+String(m%60).padStart(2,'0'),h:H,ret:[]}}
const hs=k=>ficha(k).h,vivos=k=>hs(k).map((c,i)=>i+1).filter(n=>!ficha(k).ret.includes(n));
const cerrada=k=>!!(S.races[k]||Date.now()>=new Date(ficha(k).fecha+'T'+ficha(k).hora.padStart(5,'0')));
// carreras que siguen abiertas en un hipódromo
const abiertas=t=>Object.keys(S.prog||{}).filter(k=>k.startsWith(t+'-')).map(k=>+k.split('-')[1]).sort((a,b)=>a-b).filter(r=>!cerrada(t+'-'+r));
let porBorrar='';
function quitar(){const k=V('ht')+'-'+V('hr');if(S.races[k])return say('Esa carrera ya no está en el menú.');
 if(porBorrar!=k){porBorrar=k;return say('Se quitará del menú y se devolverán sus apuestas. Toca Eliminar otra vez para confirmar.')}
 porBorrar='';cerrar(k,null);say('Carrera eliminada. Las jugadas quedan en el registro.')}
function registro(l){const g={};for(const b of l){const id=b.tk.fecha+'|'+b.k;(g[id]=g[id]||[]).push(b)}
 return Object.entries(g).map(([id,x])=>{const [h,r]=x[0].k.split('-'),res=x.find(b=>b.res);return `<details class="box adm"><summary><b>${T[h]}, carrera ${r}</b>, ${id.split('|')[0].split('-').reverse().join('/')} a las ${x[0].tk.hora}. Jugadas: ${x.length}. Emparejado: ${bs(x.reduce((n,b)=>n+(b.v&&b.st!='eliminada'?b.a:0),0))} por lado. Casa: ${bs(x.reduce((n,b)=>n+(b.com||0),0))}${res?'. Llegada: '+res.res:''}</summary>${x.map(b=>`<p>#${String(b.id).padStart(5,'0')} ${nm(b.u)}${b.v?' contra '+nm(b.v):''}<br><small>${new Date(b.tk.f).toLocaleTimeString('es-VE')}. ${b.m=='c'?'Versus '+b.h+' vs '+b.h2:ML(b.p)+' del '+b.h}. ${bs(b.a)}, ${b.st}</small></p>`).join('')}</details>`}).join('')||'<p class="m">Sin jugadas todavía.</p>'}
// lista de carreras cargadas, con opción de eliminar
function carreras(){const l=Object.keys(S.prog||{}).filter(k=>!S.prog[k].oculta).sort((a,b)=>{const x=ficha(a),y=ficha(b);return (x.fecha+x.hora.padStart(5,'0')).localeCompare(y.fecha+y.hora.padStart(5,'0'))});
 return '<div class="box"><h3>Carreras cargadas</h3>'+(l.map(k=>{const [t,r]=k.split('-'),d=ficha(k),x=S.bets.filter(b=>b.k==k&&activa(b));
 const e=S.races[k]?'Cerrada':cerrada(k)?(x.length?'Ya salió, falta el resultado':'Ya salió'):'Por correr';
 return `<p><b>${T[t]}, carrera ${r}</b><br><small>${d.fecha.split('-').reverse().join('/')} a las ${d.hora}. ${e}. Jugadas activas: ${x.length}</small><br><button onclick="eliminar('${k}')">Eliminar</button></p>`}).join('')||'<p class="m">No hay carreras cargadas.</p>')+'</div>'}
function eliminar(k){const x=S.bets.some(b=>b.k==k&&activa(b));
 if(porBorrar!=k){porBorrar=k;return say(x?'Tiene jugadas activas: se anularán y se devolverá el dinero. Toca Eliminar otra vez.':'Toca Eliminar otra vez para confirmar.')}
 porBorrar='';S.prog[k].oculta=true;if(x)cerrar(k,null);else{S.races[k]=S.races[k]||'Eliminada';save();draw()}say('Carrera eliminada. Sus jugadas quedan en el registro.')}
const activa=b=>b.st=='abierta'||b.st=='casada';
function cargar(){const k=V('ct')+'-'+V('cr'),fecha=V('cf'),hora=V('ch');
 const h=Array.from({length:14},(_,i)=>['n','j','e'].map(c=>V(c+i).replace(/[<>&"]/g,'').trim()));
 while(h.length&&!h[h.length-1].join(''))h.pop();
 const falta=h.findIndex(c=>!c[0]);if(falta>=0)return say('Falta el nombre del ejemplar '+(falta+1)+'.');
 if(!fecha||!hora||h.length<2||h.length>14)return say('Indica fecha, hora y de 2 a 14 caballos.');
 const prueba=b=>b.u=='bot'&&b.st=='abierta';
 if(new Date(fecha+'T'+hora)<=Date.now())return say('Esa hora ya pasó. Pon una hora más adelante.');
 if(S.bets.some(b=>b.k==k&&activa(b)&&!prueba(b)))return say('Esa carrera tiene apuestas de clientes. Págala o anúlala antes de cambiarla.');
 for(const b of S.bets)if(b.k==k&&prueba(b)){S.u.bot.s+=b.a;b.st='devuelta'}
 S.prog=S.prog||{};S.prog[k]={fecha,hora,h,ret:[]};delete S.races[k];S.seed=S.seed||{};S.seed[k+'p']=S.seed[k+'c']=1;save();draw();say('Carrera cargada. Ya sale en puestos y en versus.')}
function retirarCab(){const k=V('ct')+'-'+V('cr'),n=+V('cn');
 if(!vivos(k).includes(n))return say('Ese número no está disponible en la carrera.');
 S.prog=S.prog||{};const p=S.prog[k]||(S.prog[k]={...ficha(k),ret:[]});p.ret.push(n);
 for(const b of S.bets)if(b.k==k&&activa(b)&&(b.h==n||(b.m=='c'&&b.h2==n))){S.u[b.u].s+=b.a;if(b.v)S.u[b.v].s+=b.a;b.st='devuelta'}
 save();draw();say('Caballo '+n+' retirado y sus apuestas devueltas.')}
function borrar(id){const b=S.bets.find(x=>x.id==id);if(!b||b.st!='abierta'||b.u!=S.me)return;me().s+=b.a;b.st='eliminada';save();draw();say('Apuesta eliminada. Se devolvió '+bs(b.a)+'.')}
const hora=b=>`<small class="dt">Hora de la apuesta: ${new Date(b.v==S.me&&b.vt?b.vt:b.tk.f).toLocaleTimeString('es-VE',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true})}</small>`;
const boton=b=>b.st=='abierta'&&b.u==S.me?`<button onclick="borrar(${b.id})">Eliminar apuesta</button>`:'';
const cab=(n,c)=>c?`<div><span class="chip">${num(n)}</span> <b>${c[0]}</b><br><small>Jinete: ${c[1]}. Entrenador: ${c[2]}</small></div>`:'';
function ticket(b){const t=b.tk,[h,r]=b.k.split('-'),mio=b.u==S.me,juega=mio==(b.lado=='juega');
 const est={abierta:'No emparejada',casada:'Emparejada',devuelta:'Devuelta',eliminada:'Eliminada',pagada:b.win==S.me?'Ganada':'Perdida'}[b.st];
 const cobro=b.st=='pagada'?(b.win==S.me?b.pago:b.vuelve||0):null;
 return `<div class="box tik"><b>Ticket #${String(b.id).padStart(5,'0')}</b>, ${est}<br><div class="hb">Hora de la apuesta: <b>${new Date(b.v==S.me&&b.vt?b.vt:t.f).toLocaleTimeString('es-VE',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true})}</b><br><small>Fecha: ${new Date(b.v==S.me&&b.vt?b.vt:t.f).toLocaleDateString('es-VE')}</small></div><small>${T[h]}, carrera ${r}. Corre el ${t.fecha.split('-').reverse().join('/')} a las ${t.hora}${ficha(b.k).pista?'. '+ficha(b.k).pista:''}</small>
 ${b.m!='c'?cab(b.h,t.c1):juega?cab(b.h,t.c1)+'contra'+cab(b.h2,t.c2):cab(b.h2,t.c2)+'contra'+cab(b.h,t.c1)}<p>${b.m=='c'?'Vas jugando '+(juega?b.h+' contra '+b.h2:b.h2+' contra '+b.h):ML(b.p)+', '+(juega?'jugando':'banqueando')}. Monto: <b>${bs(b.a)}</b>${cobro===null?'':'. Cobraste: <b>'+bs(cobro)+'</b>'}</p>${boton(b)}</div>`}
function admin(){const l=[...S.bets].reverse();
 return carreras()+`<div class="box"><h3>Cambiar hora</h3><select id="ht">${T.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select><select id="hr">${opts(14,i=>'Carrera '+i)}</select><div class="row"><button onclick="mover(5)">+5 min</button><button onclick="mover(10)">+10 min</button><button onclick="mover(15)">+15 min</button></div><input id="hh" type="time" aria-label="Nueva hora"><button class="go" onclick="mover()">Guardar hora</button><button onclick="quitar()">Eliminar carrera</button></div>
 <div class="box"><h3>Cargar carrera</h3><select id="ct">${T.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select><select id="cr">${opts(14,i=>'Carrera '+i)}</select><input id="cf" type="date" value="${hoy()}" aria-label="Fecha"><input id="ch" type="time" aria-label="Hora"><input id="cd" type="number" inputmode="numeric" placeholder="Distancia en metros, ej: 1200"><select id="cs" aria-label="Superficie"><option value="">Superficie</option><option>Arena</option><option>Grama</option><option>Sintética</option></select><label>Foto de la gaceta (para copiar mirándola)<input type="file" accept="image/*" onchange="const x=this.files[0];if(x){const r=new FileReader();r.onload=()=>{$('gf').src=r.result;$('gf').hidden=false};r.readAsDataURL(x)}"></label><img id="gf" hidden alt="Gaceta" style="width:100%"><div class="gac"><b>Nº</b><b>Ejemplar</b><b>Jinete</b><b>Entrenador</b>${Array.from({length:14},(_,i)=>`<b>${i+1}</b>`+['n','j','e'].map((c,x)=>`<input id="${c}${i}" aria-label="${['Ejemplar','Jinete','Entrenador'][x]} ${i+1}">`).join('')).join('')}</div><button class="go" onclick="cargar()">Cargar carrera</button><p>Retirar un caballo de la carrera elegida arriba</p><input id="cn" type="number" placeholder="Número del caballo"><button onclick="retirarCab()">Retirar y devolver</button></div>
 <h3>Registro de jugadas por carrera</h3><input placeholder="Buscar por cliente, fecha, hipódromo o ticket" oninput="for(const e of document.querySelectorAll('.adm'))e.hidden=!e.textContent.toLowerCase().includes(this.value.toLowerCase())">${registro(l)}`}
const list=(f,v)=>S.bets.filter(b=>(b.u==S.me||(b.v&&b.v==S.me))&&S.me&&f(b)).reverse().map(ticket).join('')||`<p class="m">${v}</p>`;
const P={
home:()=>`<button class="pic" onclick="mode='p';race=null;go('pistas')"><img src="img/5983c42e.jpg" alt="Carrera de caballos"><span><b>Juega tus puestos</b><em>Entrar »</em></span></button><button class="pic" onclick="mode='c';race=null;go('pistas')"><img src="img/9a2d3dd7.jpg" alt="Dos caballos frente a frente"><span><b>Caballo contra caballo</b><em>Duelo 1 vs 1 »</em></span></button>`,
pistas:()=>`<h2>${mode=='p'?'Juega tus puestos':'Caballo contra caballo'}</h2><small>Carreras por correr</small>`+(T.map((n,t)=>{const l=abiertas(t);return l.length?`<div class="box"><h3>${n}</h3><div class="row">${l.map((r,i)=>`<button class="${i?'':'prox'}" onclick="mode=mode||'p';race={t:${t},r:${r}};go('jugar')">${r}ª ${ficha(t+'-'+r).hora}</button>`).join('')}</div></div>`:''}).join('')||'<p class="m">No hay carreras abiertas en este momento.</p>'),
jugar:()=>{seed();if(mode=='c')return jc();return `<button onclick="go('pistas')">Volver a hipódromos</button><h2>${rname(race)}</h2><p>${ficha(rk(race)).fecha.split('-').reverse().join('/')}, ${ficha(rk(race)).hora}${ficha(rk(race)).pista?'. '+ficha(rk(race)).pista:''}</p><small>${mode=='p'?'Juega tus puestos':'Caballo contra caballo'}. Toca una casilla.</small>
<div class="pozo"><span>Pozo de puestos</span><b>${bs(pozo(rk(race),'p'))}</b></div>
<table><tr><th>Ejemplar</th><th class="j">Jugar</th><th class="b">Banquear</th></tr>${hs(rk(race)).map((c,i)=>`<tr><td><i style="background:${C[i]};color:${[1,3,7,11].includes(i)?'#000':'#fff'}">${i+1}</i><div>${c[0]}<small>J: ${c[1]}</small><small>E: ${c[2]}</small></div></td>${ficha(rk(race)).ret.includes(i+1)?'<td colspan="2">Retirado</td>':cell(i+1,'juega')+cell(i+1,'da')}</tr>`).join('')}</table><button class="go" style="width:100%;margin-top:8px" onclick="go('mis')">Ver boleto</button>${sel?panel():''}${estado()}`},
mis:()=>'<h2>Mis apuestas</h2>'+list(b=>b.st=='abierta'||b.st=='casada','No tienes apuestas activas.'),
his:()=>'<h2>Historial</h2>'+list(b=>true,'Aún no tienes tickets.'),
como:()=>`<h2>Reglas de oficina (1 al 5 puesto) 🐎</h2><div class="box"><h3>1 puesto</h3>▪️ 1p: Ganas 1° | 2° pierdes<br>▪️ 1y2N: Ganas 1° | 2° pierdes mitad<br>▪️ 2N: Ganas 1° | 2° empate (devolución)<br>▪️ 2y2N: Ganas 1° | 2° ganas mitad<br></div><div class="box"><h3>2 puestos</h3>▪️ 2p: Ganas 1°-2° | 3° pierdes<br>▪️ 2y3N: Ganas 1°-2° | 3° pierdes mitad<br>▪️ 3N: Ganas 1°-2° | 3° empate<br>▪️ 3y3N: Ganas 1°-2° | 3° ganas mitad<br></div><div class="box"><h3>3 puestos</h3>▪️ 3p: Ganas 1°-3° | 4° pierdes<br>▪️ 3y4N: Ganas 1°-3° | 4° pierdes mitad<br>▪️ 4N: Ganas 1°-3° | 4° empate<br>▪️ 4y4N: Ganas 1°-3° | 4° ganas mitad<br></div><div class="box"><h3>4 puestos</h3>▪️ 4p: Ganas 1°-4° | 5° pierdes<br>▪️ 4y5N: Ganas 1°-4° | 5° pierdes mitad<br>▪️ 5N: Ganas 1°-4° | 5° empate<br>▪️ 5y5N: Ganas 1°-4° | 5° ganas mitad<br></div><div class="box"><h3>5 puestos</h3>▪️ 5p: Ganas 1° al 5° | 6° pierdes<br></div><div class="box"><h3>💰 Tabla de pagos (proporción)</h3>▪️ 10 a 1: Cobras el 10%<br>▪️ 10 a 2: Cobras el 20%<br>▪️ 10 a 3: Cobras el 30%<br>▪️ 10 a 4: Cobras el 40%<br>▪️ 10 a 5: Cobras el 50%<br>▪️ 10 a 6: Cobras el 60%<br>▪️ 10 a 7: Cobras el 70%<br>▪️ 10 a 8: Cobras el 80%<br>▪️ 10 a 9: Cobras el 90%<br>▪️ 10 a 10 (Par): Cobras el 100%<br></div><p>💵 Puedes apostar el monto que desees (desde 1.000 Bs). Si una apuesta abierta es de 10.000 Bs, puedes cubrir solo una parte y el resto queda disponible.</p><p>🏦 Comisión: La casa retiene el 5% de toda apuesta ganadora.</p><p>🤝 Empate: si tu caballo empata en el puesto límite de una jugada P (ej. 3P y llega 3°), ganas la mitad. 3N se devuelve. Si tu jugada llega más abajo (ej. 3y4N, 4N, 4P), cobra como un 3° normal. En caballo contra caballo, se devuelve.</p><p>⏱️ Lo que no se empareje se devuelve a la hora de la carrera.</p><p>⚠️ Todo se rige por el orden oficial de llegada.</p>`,
cuenta:()=>{if(!me())return `<div class="box"><h2>Regístrate</h2><input id="rn" placeholder="Nombre"><input id="ra" placeholder="Apellido"><input id="rc" inputmode="numeric" placeholder="Cédula"><input id="rt" inputmode="tel" placeholder="Teléfono (04XX...)"><button class="go" onclick="reg()">Entrar</button><br><small>Si ya tienes cuenta, escribe tus mismos datos. En este demo usa datos inventados.</small></div>`;
const p=PM[pm];const aviso=`<p><b>No se permiten depósitos ni retiros con cuentas de terceras personas.</b></p>`;const esp=S.req.filter(q=>q.u==S.me).map(q=>`<div class="box">${q.tipo} de ${bs(q.a)}: en espera de aprobación</div>`).join('');
if(vista=='dep')return aviso+`<div class="box"><h2>Depositar</h2><div class="row">${PM.map((x,i)=>`<button class="${pm==i?'on':''}" onclick="pm=${i};draw()">${x[0]}</button>`).join('')}</div><p>Paga a: ${p[1]}<br>Teléfono ${p[2]}<br>Cédula ${p[3]}</p><button class="go" onclick="copiarPago(this)">📋 Copiar datos</button><input id="tel" inputmode="tel" placeholder="Teléfono desde donde pagaste">${bancos()}<input id="amt" type="number" placeholder="Monto en Bs (mínimo 1.000)"><input id="ref" inputmode="numeric" maxlength="6" placeholder="6 números de referencia"><button class="go" onclick="recargar()">Enviar recarga</button></div>`+esp;
if(vista=='ret')return aviso+`<div class="box"><h2>Retirar</h2><input id="ret" type="number" placeholder="Monto en Bs">${bancos().replace('"bco"','"bco2"')}<button class="go" onclick="retirar()">Pedir retiro</button></div>`+esp;return `<div class="box"><h2>${esc(me().n)}</h2><button onclick="S.me=null;save();draw()">Cerrar sesión</button></div>`},
ofi:()=>{if(!adm)return `<div class="box"><h2>Panel del administrador</h2><input id="pin" type="password" placeholder="Clave"><button class="go" onclick="if(false){adm=true;draw()}else say('Clave incorrecta.')">Entrar</button></div>`;
 const ks=[...new Set(S.bets.filter(b=>b.st=='abierta'||b.st=='casada').map(b=>b.k))];
 return admin()+`<div class="box"><h2>Ganancia de la casa: ${bs(S.house)}</h2></div><h3>Recargas y retiros</h3>`+(S.req.map(q=>`<div class="box">${q.tipo} de ${nm(q.u)}: <b>${bs(q.a)}</b><br><small>${esc(q.ref)}</small><div class="row"><button class="go" onclick="resolver(${q.id},1)">Aprobar</button><button onclick="resolver(${q.id},0)">Rechazar</button></div></div>`).join('')||'<p class="m">Nada pendiente.</p>')+'<div class="box"><h3>Colocar resultado</h3>'+(ks.length?`<select id="rs">${ks.map(k=>{const [t,r]=k.split('-');return `<option value="${k}">${T[t]}, carrera ${r}, ${ficha(k).hora}</option>`}).join('')}</select><input id="orden" placeholder="Llegada: 3-1-5=2-4 (= es empate)"><div class="row"><button class="go" onclick="liquidar(V('rs'),'manual')">Pagar resultado</button><button onclick="liquidar(V('rs'))">Anular</button></div>`:'<p class="m">No hay carreras por pagar.</p>')+'</div>'+``}
};
const IC={home:'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',mis:'M3 8l5-5 13 13-5 5-3-3a2 2 0 00-3-3zM11 7l1 1',his:'M3 12a9 9 0 109-9 9 9 0 00-7 3M4 2v5h5M12 8v5l3 2',como:'M12 3a9 9 0 100 18 9 9 0 000-18M9.5 9.5a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4M12 17h.01',cuenta:'M12 3a9 9 0 100 18 9 9 0 000-18M12 7a3 3 0 100 6 3 3 0 000-6M6.5 18c2-4 9-4 11 0'};
function abrir(v){vista=v;go('cuenta');const x=document.querySelector('#app h2');if(x)x.scrollIntoView({block:'center'})}
function draw(){
 if(!S.age){$('who').innerHTML='';$('nav').innerHTML='';$('foot').hidden=true;
  $('app').innerHTML=`<div class="box"><h2>¿Eres mayor de edad?</h2><p>Solo pueden entrar personas de 18 años o más.</p><div class="row"><button class="go" onclick="S.age=1;save();draw()">Sí, soy mayor de 18</button><button onclick="say('No puedes entrar. Las apuestas son solo para mayores de edad.')">No</button></div></div>`;return}
 $('foot').hidden=true;
 $('who').innerHTML=me()?`<div class="saldo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h16v12H3zM3 7l12-3v3M15 11h6v4h-6z"/></svg>Saldo: <b>${bs(me().s)}</b></div><div class="acc"><details class="rec"><summary>⊕ Recargar <i>▾</i></summary><div><button onclick="abrir('dep')">Recargar</button><button onclick="abrir('ret')">Retirar</button></div></details><button class="yo" aria-label="Mi cuenta" onclick="vista='';go('cuenta')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 100-8 4 4 0 000 8M4 21c1-7 15-7 16 0"/></svg></button></div>`:`<button class="saldo" onclick="go('cuenta')">Registrarme</button>`;
 $('nav').innerHTML=[['home','Principal'],['mis','Mis apuestas'],['his','Historial'],['como','Cómo jugar'],['cuenta',me()?'Mi cuenta':'Registrarme']].map(([v,n])=>{const q=v=='mis'&&me()?S.bets.filter(b=>(b.u==S.me||b.v==S.me)&&(b.st=='abierta'||b.st=='casada')).length:0;return `<button class="pill brillo ${view==v?'on':''}" onclick="go('${v}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[v]}"/></svg>${n}${q?`<sup>+${q}</sup>`:''}</button>`}).join('');
 $('bar').hidden=view=='home'||view=='ofi';
 $('bar').innerHTML=[['home','Inicio'],['otro',mode=='p'?'VS':'Puestos'],['mis','Mis apuestas'],['his','Historial'],['cuenta','Mi cuenta']].map(([v,n])=>`<button onclick="${v=='otro'?"mode=mode=='p'?'c':'p';race=null;go('pistas')":`go('${v}')`}"><svg viewBox="${v=='otro'?'0 0 32 24':'0 0 24 24'}" aria-hidden="true"><path d="${v=='otro'?'M1.5 12.6C3.5 12.4 3.9 8.4 7.1 7.6C10.3 6.6 15.5 7.6 19.9 7C20.3 2.8 22.3 2 26.9 1.6L27.7 4L30.7 7.2V9.2H27.9L25.5 8C24.1 9.6 23.9 12 24.1 14.8L27.1 16.4V20.6H25.7V17.4L23.1 16M1.5 12.6C1.9 14 5.1 14 6.9 12.4L9.1 10.8M8.5 11.2C8.3 13.6 10.3 14.4 9.7 17.2C10.3 20 12.3 21.2 14.5 23.2M11.9 18.8L13.9 20L16.9 22.2M13.7 18.6V14C16.7 14.2 22.3 14.8 22.5 18C23.1 21.2 19.9 20.6 16.7 20.6':v=='mis'?'M3 5h18v4a3 3 0 000 6v4H3v-4a3 3 0 000-6zM14 7v2M14 11v2M14 15v2':IC[v]}"/></svg>${n}</button>`).join('');
 document.body.classList.toggle('juego',view=='jugar'||view=='pistas');document.body.dataset.v=view;
 $('app').innerHTML=P[view]();avisos()}
function aviso(t){$('aviso').innerHTML=t;$('aviso').hidden=false}
function avisos(){const l=S.bets.filter(b=>b.aviso&&b.u==S.me);if(!l.length)return;
 aviso('🔔 ¡Te emparejaron! Vas jugando '+l.map(txt).join(' y '));l.forEach(b=>delete b.aviso);save()}
// carrera de la gaceta: Santa Anita, 1a (inscritos 1 al 12)

let toques=0,reloj;document.querySelector('header .logo').onclick=()=>{clearTimeout(reloj);reloj=setTimeout(()=>toques=0,2000);if(++toques==5){toques=0;go('ofi')}};
const firma=()=>T.map((n,t)=>abiertas(t).join()).join('|');let antes=firma();
setInterval(()=>{const n=vence(),a=firma(),cambio=a!=antes;antes=a;if(view=='jugar'&&cerrada(rk(race))){go('pistas');say('Esa carrera ya salió.')}else if(view!='ofi'&&(n||(cambio&&view=='pistas')))draw()},1000);
