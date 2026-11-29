global.WP=require(process.argv[2]||'./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
const n=16; let fatQ=[0,0,0,0], cnt=0, subsAI=0, fullAI=0, startersAI=0, reentry=0, maxSubsPlayer=0, goals=0, subsPerWindow={gol:0,periodo:0};
for(let g=0;g<n;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8});
  const startIds=new Set(m.t[1].field.filter(p=>p.role!=='POR').map(p=>p.id)); const played={}, subCount={};
  const od=m.doSub.bind(m); m.doSub=function(t,a,b){ if(t===1){ subsAI++; subsPerWindow[m.window]=(subsPerWindow[m.window]||0)+1; subCount[b.id]=(subCount[b.id]||0)+1; if(b.played&&!m.t[1].field.includes(b)&&subCount[b.id]>1)reentry++; } return od(t,a,b); };
  let q=1, lastQ=1;
  let guard=0; while(!m.finished&&guard++<200000){ m.step(0.05); if(m.period!==lastQ){ // fin de cuarto: fatiga media de los titulares del equipo 0 (sin cambios)
      const fs=m.t[0].field.filter(p=>p.role!=='POR'&&!p.out); fatQ[lastQ-1]+=fs.reduce((s,p)=>s+p.fat,0)/fs.length; lastQ=m.period; } }
  const fs=m.t[0].field.filter(p=>p.role!=='POR'&&!p.out); fatQ[3]+=fs.reduce((s,p)=>s+p.fat,0)/fs.length; cnt++;
  const endField=new Set(m.t[1].field.map(p=>p.id)); startersAI+=startIds.size; startIds.forEach(id=>{ if(endField.has(id) && !m.t[1].players.find(p=>p.id===id).playedOff) fullAI++; });
  goals+=m.score[0]+m.score[1];
}
console.log('fatiga media de los titulares sin cambios (equipo del usuario), fin de C1..C4:',fatQ.map(v=>(v/cnt).toFixed(2)).join(' → '));
console.log('cambios del rival por partido:',(subsAI/n).toFixed(1),'| por parada',JSON.stringify(subsPerWindow),'| reentradas de jugadores ya usados:',(reentry/n).toFixed(1),'/partido | goles/partido',(goals/n).toFixed(1));
