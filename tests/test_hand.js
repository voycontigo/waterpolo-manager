global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:5,aiBoth:true});
const hand0={}; m.t.forEach(t=>t.players.forEach(p=>hand0[t.idx+':'+p.id]=p.hand));
let changed=0, wrongSide={0:0,1:0}, n={0:0,1:0}, sideHands={}; let g=0;
while(!m.finished&&g++<200000){ m.step(0.05);
  m.t.forEach(t=>t.players.forEach(p=>{ if(hand0[t.idx+':'+p.id]!==p.hand) changed++; }));
  if(m.phase==='set'&&g%40===0) [0,1].forEach(ti=>{ const t=m.t[ti],d=m.dir(ti); if(m.poss!==ti) return; m.mates(ti).forEach(p=>{ const s=t.slotOf[p.id]; if(s==='EXTL'||s==='LATL'){ n[ti]++; if(p.z*d>0) wrongSide[ti]++; const k=ti+' '+s+' '+p.hand; sideHands[k]=(sideHands[k]||0)+1; } if(s==='EXTR'||s==='LATR'){ const k=ti+' '+s+' '+p.hand; sideHands[k]=(sideHands[k]||0)+1; } }); }); }
console.log('cambios de mano dominante durante el partido:',changed); console.log('jugadores de banda izquierda colocados en el lado contrario (eq0/eq1):',wrongSide[0]+'/'+n[0],wrongSide[1]+'/'+n[1]); console.log(JSON.stringify(sideHands));
