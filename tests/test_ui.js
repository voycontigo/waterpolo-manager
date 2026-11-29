const fs=require('fs');
global.WP=require('./sim.js');
const els={};
function El(id){return {id,style:{},dataset:{},innerHTML:'',scrollTop:0,textContent:'',children:[],classList:{toggle(){},add(){}},appendChild(){},removeChild(){},setPointerCapture(){},addEventListener(){},querySelectorAll(){return []},getContext(){return new Proxy({},{get:()=>()=>{},set:()=>true})},toDataURL(){return 'data:x'},width:0,height:0};}
global.document={getElementById:id=>els[id]||(els[id]=El(id)),createElement:()=>El('c'),querySelectorAll:()=>[]};
global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v},removeItem(k){delete this._d[k]}};
global.window=global;
// Game simulado: ejecuta el motor real y devuelve el resultado como lo haría game.js
let played=0;
global.Game={play(cfg){ played++; const m=new WP.Match(cfg.user,cfg.rival,{minutes:3,boost:cfg.boost}); let g=0; while(!m.finished&&g++<100000)m.step(0.1);
  let pens=null; if(m.score[0]===m.score[1]&&cfg.noTie)pens=m.shootout();
  const res={u:m.score[0],r:m.score[1],pens,goalsBy:{},fat:{}}; m.t[0].players.forEach(p=>{if(p.rec){if(p.goals)res.goalsBy[p.rec.id]=p.goals;if(p.played)res.fat[p.rec.id]=p.fat;}});
  // numeración y banquillo
  if(m.t[0].bench.length!==6||m.t[0].field.length!==7) throw new Error('plantilla de partido incorrecta');
  cfg.onFinish(res);}};
global.M=require('./meta.js'); const UI=require('./ui.js'); global.UI=UI;
const H=UI.H, C=UI.C, scr=()=>els.scr.innerHTML;
function must(txt,label){ if(!scr().includes(txt)) throw new Error('Falta "'+txt+'" en pantalla '+label+':\n'+scr().slice(0,300)); }
function snap(label){ console.log(label.padEnd(34),scr().length,'bytes html'); }
// menú
must('Partido rápido','menu'); snap('menú');
// partido rápido (selección con escudos: 1.º clic J1 azul, 2.º clic J2 rojo, confirmar, opciones con botones)
H.quick(); must('Elige los dos equipos','pick'); must('Atlètic-Barceloneta','pick-clubs'); must('data-a="pickOk" disabled','confirmar desactivado');
H.pick({id:'r_TER'}); must('tm p1','marco azul J1'); H.pick({id:'r_SAB'}); must('tm p2','marco rojo J2'); console.log('selección J1/J2:',UI.state().F.sel.join(' / '));
H.pick({id:'r_SAB'}); H.pick({id:'r_MED'}); console.log('deseleccionar y re-elegir J2:',UI.state().F.sel.join(' / '));
H.pickOk(); must('Opciones del partido','opciones'); must('data-a="set" data-k="minutes"','botones duración'); must('data-a="set" data-k="boost"','botones dificultad');
if(scr().includes('<select')) throw new Error('quedan desplegables en opciones');
H.set({k:'minutes',v:'3'}); H.set({k:'boost',v:'8'}); H.optsOk(); console.log('quick jugado:',played); must('Opciones del partido','quick-back');
// crear club
H.clubs(); must('Mis clubes','clubs'); H.newClub({back:'clubs'}); must('Crear club','editor');
C.ed('Águilas CN',{k:'name'}); C.ed('AGU',{k:'short'}); H.pickc({k:'c1',v:'#dc2626'}); C.ed('estrella',{k:'icon'}); C.ed('hexagono',{k:'shape'});
const ed=UI.state().ED; const first=ed.club.squad[0]; C.edp('Pepito Inventado',{id:first.id}); H.edSave(); must('Águilas CN','clubs-lista');
console.log('clubes propios:',M.customs().length, M.customs()[0].squad.some(p=>p.name==='Pepito Inventado'));
const myId=M.customs()[0].id;

// ---- carrera con club propio
H.menu(); H.mode({m:'career'}); must('Elige el club que vas a dirigir','career-pick'); H.tabLeague({l:'int'}); must('Pro Recco','liga int en pick'); H.tabLeague({l:'esp'}); must('Mis clubes','customs en pick');
H.pick({id:myId}); H.pick({id:'r_ABA'}); console.log('career J1 único:',UI.state().F.sel.join(' / ')); H.pick({id:myId}); H.pickOk(); must('Tu nombre de entrenador','opts-career'); C.f('Alex',{k:'coach'}); H.set({k:'minutes',v:'3'}); H.set({k:'double',v:'1'}); H.optsOk(); must('Resumen','hub'); must('Águilas CN','hub-club');
const G=()=>UI.state().G;
console.log('liga',G().season.leagueIds.length,'clubes, club propio dentro:',G().season.leagueIds.includes(myId));
// plantilla / ficha / renombrar
H.tab({t:'plantilla'}); must('Pepito Inventado','plantilla'); H.player({id:first.id}); must('Ficha de jugador','ficha'); C.rename('Nombre Editado',{id:first.id}); H.hub(); H.tab({t:'plantilla'}); must('Nombre Editado','rename ok');
// alineación: intercambio titular-suplente
H.tab({t:'alin'}); must('Titulares','alin'); const u=M.userClub(G()); const ms=WP.matchSquad(u);
const bn=ms.bench.find(r=>r.pos!=='POR'&&r.pos===ms.field[3].pos)||ms.bench.find(r=>r.pos!=='POR'); H.lu({id:ms.field[3].id}); H.lu({id:bn.id}); console.log('lineup válido tras swap:',WP.validLineup(u), 'incluye suplente:',u.lineup.includes(bn.id));
const ms2=WP.matchSquad(u); H.lu({id:ms2.field[0].id}); H.lu({id:ms2.bench.find(r=>r.pos!=='POR').id}); console.log('swap portero por jugador rechazado:',scr().includes('no válida'));
H.tac({k:'def',v:'zona'}); H.tac({k:'att',v:'boya'}); console.log('tácticas guardadas:',u.tactics.def,u.tactics.att);
// entrenamiento, mercado, club
H.tab({t:'entreno'}); H.train({k:'defensa'}); must('Defensa','entreno'); H.tab({t:'mercado'}); must('Libres','mercado'); H.buy({i:0}); H.mtab({s:'club'}); must('Otros','mercado-club'); H.mtab({s:'sell'}); H.tab({t:'club'}); must('Finanzas','club'); H.tab({t:'comp'}); H.sub({s:'cal'}); H.sub({s:'cuadro'}); H.sub({s:'gol'}); H.sub({s:'tabla'});
// jugar toda la temporada alternando 3D y simulación
H.tab({t:'resumen'}); let ev, n=0; while(!G().season.done && n++<60){ ev=M.nextEvent(G()); S: { if(ev && (ev.userMatch||ev.userTie) && n%2===0) H.play3d(); else H.sim(); } }
console.log('temporada jugada; partidos 3D en total:',played,'| done:',G().season.done); must('Fin de temporada','season end');
const sm=G().summary; console.log('resumen: pos',sm.pos,'expiran',sm.expiring.length,'ofertas',sm.offers.length);
sm.expiring.slice(0,2).forEach(id=>H.renewEnd({id})); if(sm.offers.length) { H.job({id:sm.offers[0]}); must('Ahora diriges','job'); }
H.nextSeason(); must('Resumen','nueva temporada'); console.log('nueva temporada',G().season.n,'club',M.userClub(G()).name);
// guardar/continuar
H.saveExit(); H.mode({m:'career'}); must('Continuar','continuar'); H.cont({m:'career'}); must('Resumen','cont ok');
// liga y copa
H.menu(); H.mode({m:'league'}); must('Elige tu equipo para la liga','liga pick'); H.tabLeague({l:'int'}); must('Pro Recco','liga int clubes'); H.pick({id:'r_REC'}); H.pickOk(); H.set({k:'double',v:'0'}); H.optsOk(); n=0; while(!G().season.done&&n++<40){ const e=M.nextEvent(G()); (e.userMatch&&n%3===0)?H.play3d():H.sim(); } must('Liga finalizada','liga fin');
H.wipeExit(); H.mode({m:'cup'}); must('Elige tu equipo para la copa','copa pick'); H.pick({id:'r_ABA'}); H.pickOk(); H.set({k:'cupSize',v:'12'}); H.optsOk(); H.tab({t:'cuadro'}); must('class="bk"','cuadro-inicial'); must('Por sortear','rondas futuras'); must('Pasan directos','byes'); n=0; while(!G().season.done&&n++<10){ const e=M.nextEvent(G()); (e.userTie)?H.play3d():H.sim(); if(!G().season.done){ must('class="bk"','cuadro tras ronda'); } } must('Copa finalizada','copa fin'); console.log('copa ok (cuadro mostrado tras cada ronda)');
H.wipeExit(); H.clubs(); H.del({id:myId}); console.log('clubes tras borrar:',M.customs().length);
console.log('TODO OK; partidos 3D simulados:',played);
