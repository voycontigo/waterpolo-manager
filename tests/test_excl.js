global.WP=require('./sim.js'); const M=require('./meta.js');
global.localStorage={getItem(){return null},setItem(){}};
let stats={excl:0,third:0,planned:0,swaps:0,wallOk:0,wallBad:0,rel_timer:0,viol:0,expel:0,aviso:0}, lens=[];
for(let g=0;g<40;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8,boost:0});
  m.onEvent=e=>{ if(e.type==='exclusion')stats.excl++; if(e.type==='expulsion')stats.expel++; if(e.type==='aviso')stats.aviso++; if(e.type==='cambio'&&/preparado/.test(e.text))stats.planned++; if(e.type==='cambio'&&/Entra /.test(e.text))stats.swaps++; };
  let guard=0;
  while(!m.finished&&guard++<200000){ m.step(0.05);
    for(const t of m.t){
      // invariantes
      if(t.field.length!==7||t.bench.length!==6) stats.viol++;
      const ids=new Set(t.field.concat(t.bench).map(p=>p.id)); if(ids.size!==13) stats.viol++;
      if(t.field.some(p=>p.fouledOut&&!p.out)) stats.viol++;      // un expulsado definitivo no puede estar jugando
      if(t.field.filter(p=>p.role==='POR').length!==1) stats.viol++;
      t.field.forEach(p=>{ if(p.out){ const near=Math.abs(p.z+9.55)<0.05 && Math.abs(p.x)>11 && Math.abs(p.x)<15; near?stats.wallOk++:stats.wallBad++; } if(p.exc>=3)stats.third++; });
      t.bench.forEach(p=>{ if(p.wall){ const near=Math.abs(p.z+9.55)<0.05; near?stats.wallOk++:stats.wallBad++; } });
    }
  }
}
console.log(JSON.stringify(stats));
// escenario controlado: jugador con 2 exclusiones, se excluye por 3.ª vez y entra un suplente al volver
const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8,boost:0});
m.t[0].players.forEach(p=>{}); const tm=m.t[0]; const victim=tm.field.find(p=>p.role==='LAT'); victim.exc=2;
const att=m.t[1].field.find(p=>p.role==='CEN'); let tries=0;
while(!victim.out&&tries++<2000){ m.setOwner(att); m.foul(victim,att); }
console.log('3.ª exclusión → fuera:',victim.out,'expulsado:',victim.fouledOut,'suplente esperando:',!!victim.sub&&victim.sub.wall,'(',victim.sub&&victim.sub.name,')');
const sub=victim.sub; for(let i=0;i<400;i++) m.step(0.05);
console.log('tras 20 s: victim en campo?',tm.field.includes(victim),'| suplente en campo?',tm.field.includes(sub),'| victim en banquillo?',tm.bench.includes(victim),'| 7 jugadores:',tm.field.length);
// cambio manual del suplente durante la exclusión + retorno por recuperación de balón
const v2=m.t[1].field.find(p=>p.role==='EXT'); m.t[1].field.forEach(p=>{p.out=false}); v2.out=true; v2.excl=100; v2.exc=1;
const cand=m.t[1].bench.find(p=>p.role!=='POR'); console.log('planificar cambio manual:',m.substitute(1,v2,cand),'| espera:',cand.wall); m.lastPoss=0; m.setOwner(m.t[1].field.find(p=>!p.out&&p.role==='CEN')); 
console.log('al recuperar balón: entra',m.t[1].field.includes(cand),'| sale',!m.t[1].field.includes(v2));
