global.WP=require(process.argv[2]||'./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
const aiBoth=process.argv[3]==='both'; const n=12; const byP=[[0,0],[0,0],[0,0],[0,0]]; let runners=[], stayers=[], sub=[0,0], fatSamples=[], hiFrac=0, samples=0, shots=0, goals=0, TO=[0,0];
for(let g=0;g<n;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8,aiBoth});
  let curStart=false,curCounter=false,t0=0;
  const so=m.setOwner.bind(m); m.setOwner=function(p){ const before=m.lastPoss; so(p); if(p.team!==before && m.phase!=='start'){ byP[m.period-1][1]++; curCounter=false; } if(m.counter&&!curCounter){curCounter=true; byP[m.period-1][0]++;} };
  const bc=m.beginCounter&&m.beginCounter.bind(m); if(bc) m.beginCounter=function(o){ bc(o); if(!curCounter){curCounter=true;byP[m.period-1][0]++;} runners.push(Object.keys(m.runners.ids).length+1); const d=o.team===0?1:-1; const mates=m.mates(o.team).filter(q=>q!==o); stayers.push(mates.length-Object.keys(m.runners.ids).length); };
  const od=m.doSub.bind(m); m.doSub=function(t,a,b){ sub[t]++; return od(t,a,b); };
  m.onEvent=e=>{ if(e.type==='tiempo') TO[e.team]++; };
  let guard=0, nextS=2; while(!m.finished&&guard++<200000){ m.step(0.05); if(m.time>=nextS){ nextS+=2; const f=m.t[1].field.filter(p=>p.role!=='POR'&&!p.out).map(p=>p.fat); if(f.length){ fatSamples.push(f.reduce((a,b)=>a+b,0)/f.length); samples++; if(Math.max(...f)>0.75) hiFrac++; } } }
  shots+=m.t[0].stats.shots+m.t[1].stats.shots; goals+=m.score[0]+m.score[1];
}
const cr=byP.map(x=>x[0]+'/'+x[1]+' ('+(x[0]/x[1]*100).toFixed(0)+'%)').join('  ');
const tot=byP.reduce((a,x)=>[a[0]+x[0],a[1]+x[1]],[0,0]);
console.log('contraataques por cuarto:',cr,'| total',(tot[0]/tot[1]*100).toFixed(0)+'%');
if(runners.length) console.log('jugadores que participan en el contraataque (media/máx):',(runners.reduce((a,b)=>a+b,0)/runners.length).toFixed(1),Math.max(...runners),'| se quedan atrás defendiendo (media):',(stayers.reduce((a,b)=>a+b,0)/stayers.length).toFixed(1));
console.log('IA (equipo 1): fatiga media en el agua',(fatSamples.reduce((a,b)=>a+b,0)/fatSamples.length).toFixed(2),'| % del tiempo con algún jugador >0,75:',(hiFrac/samples*100).toFixed(0)+'%','| cambios/partido',(sub[1]/n).toFixed(1),'| tiempos muertos IA/partido',(TO[1]/n).toFixed(1),'| goles/partido',(goals/n).toFixed(1));
