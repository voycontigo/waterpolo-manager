global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
let ok=true; function chk(c,msg){ console.log((c?'OK  ':'FALLO ')+msg); if(!c) ok=false; }
// 1) invariante global: ningún cambio inmediato (doSub) fuera de una ventana
let viol=0, subs=0, byWin={};
for(let g=0;g<25;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8});
  const o=m.doSub.bind(m); m.doSub=function(t,a,b){ subs++; byWin[m.window]=(byWin[m.window]||0)+1; if(!m.window) viol++; return o(t,a,b); };
  const sw=m.swapIn.bind(m); m.swapIn=function(tm,a,b){ if(!a.fouledOut && !a.sub && !b.waitFor) viol++; return sw(tm,a,b); };
  let guard=0; while(!m.finished&&guard++<200000){ m.step(0.05);
    // el usuario intenta cambiar de forma constante (cola); el equipo 0 pide cambios cada 20 s
    if(Math.floor(m.time*20)%400===0){ const tm=m.t[0]; const t=tm.field.filter(p=>p.role!=='POR'&&!p.out)[0], c=tm.bench.find(p=>p.role!=='POR'&&!p.fouledOut&&!p.waitFor); if(t&&c) m.substitute(0,t,c); } }
}
chk(viol===0,'ningún cambio fuera de ventana ('+subs+' cambios; por ventana: '+JSON.stringify(byWin)+')');
// 2) escenario controlado
const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8,manualBreaks:true});
for(let i=0;i<300;i++) m.step(0.05); m.window=null; m.pauseT=0; m.breakActive=false; m.timeoutOn=false;
const tm=m.t[0]; const out=tm.field.find(p=>p.role==='LAT'&&!p.out), inn=tm.bench.find(p=>p.role==='LAT'||p.role==='DEF'||p.role==='EXT'||p.role==='CEN'); 
let r=m.substitute(0,out,inn); chk(r==='queued'&&tm.field.includes(out),'en juego: el cambio se solicita y no se ejecuta ('+r+')');
// gol → se ejecuta
m.window='gol'; m.runWindow(); chk(tm.field.includes(inn)&&!tm.field.includes(out),'tras un gol se ejecuta el cambio pendiente'); m.window=null;
// tiempo muerto
m.poss=0; m.phase='set'; m.pauseT=0; m.ball.fl=null; chk(m.timeout(0),'tiempo muerto con posesión permitido'); const o2=tm.field.find(p=>p.role==='EXT'&&!p.out)||tm.field.find(p=>p.role!=='POR'&&!p.out), i2=tm.bench.find(p=>p.role!=='POR'&&!p.fouledOut&&!p.waitFor);
r=m.substitute(0,o2,i2); chk(r===true&&tm.field.includes(i2),'durante el tiempo muerto el cambio es inmediato'); const t0=m.time; for(let i=0;i<50;i++) m.step(0.05); chk(m.time===t0,'el juego está detenido durante el tiempo muerto'); m.endTimeout();
m.poss=1; chk(m.timeout(0)===false,'sin posesión no se puede pedir tiempo muerto');
// descanso entre cuartos
let g2=0; while(!m.breakActive&&g2++<100000) m.step(0.05); chk(m.breakActive&&m.window==='periodo','al acabar el cuarto se abre el descanso (juego detenido)');
const o3=tm.field.find(p=>p.role!=='POR'&&!p.out), i3=tm.bench.find(p=>p.role!=='POR'&&!p.fouledOut&&!p.waitFor); r=m.substitute(0,o3,i3); chk(r===true&&tm.field.includes(i3),'en el descanso el cambio es inmediato');
m.resumeBreak(); for(let i=0;i<20;i++) m.step(0.05); chk(m.phase==='start'&&m.period===2,'se reanuda con la salida del cuarto 2');
// exclusión: cambio inmediato (suplente espera en la pared) aunque el juego esté en marcha
m.pauseT=0; m.window=null; const v=tm.field.find(p=>p.role==='LAT'&&!p.out); v.out=true; v.excl=50; v.exc=1; const c4=tm.bench.find(p=>p.role!=='POR'&&!p.fouledOut&&!p.waitFor);
r=m.substitute(0,v,c4); chk(r===true&&c4.wall&&v.sub===c4,'con un excluido, el cambio se prepara en la pared sin esperar parada');
// colas: máximo 3
console.log(ok?'TODO OK':'HAY FALLOS');
