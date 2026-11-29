global.WP=require(process.argv[2]||'./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
const n=12; const byP=[[0,0],[0,0],[0,0],[0,0]]; let runnersAhead=[], aiSubs=[0,0,0,0], aiSubsTot=0, fat=[0,0,0,0], fc=0;
for(let g=0;g<n;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8});
  let curCounter=false, curStart=false;
  const so=m.setOwner.bind(m); m.setOwner=function(p){ const before=m.lastPoss; so(p); if(p.team!==before && m.phase!=='start'){ byP[m.period-1][1]++; curStart=true; curCounter=false; } };
  const co=m.counterOpp.bind(m); m.counterOpp=function(o){ const r=co(o); return r; };
  let guard=0, lastPhase='';
  while(!m.finished&&guard++<200000){ m.step(0.05); if(m.counter&&curStart&&!curCounter){ curCounter=true; byP[m.period-1][0]++; 
      const o=m.ball.owner; if(o){ const d=o.team===0?1:-1; runnersAhead.push(m.mates(o.team).filter(q=>(q.x-o.x)*d>1).length); } } if(!m.counter) {} }
}
console.log('posesiones y contraataques por cuarto (cont/pos, %):',byP.map(x=>x[0]+'/'+x[1]+' ('+(x[0]/x[1]*100).toFixed(0)+'%)').join('  '));
console.log('jugadores del mismo equipo por delante del balón al detectar el contraataque (media):',(runnersAhead.reduce((a,b)=>a+b,0)/runnersAhead.length).toFixed(1));
