global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
let stats={n:0,sudden:0,decided:0,bad:0,maxKicks:0,order:0,goalsInEvents:0};
for(let g=0;g<200;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:3,noTie:true});
  m.score=[2,2]; m.time=4*m.PERIOD-0.01; m.period=4; // fuerza empate al final del 4.º cuarto
  const seq=[]; m.onEvent=e=>{ if(e.type==='pk'&&/^Penalti /.test(e.text)) seq.push(e.team); };
  let guard=0; while(!m.finished&&guard++<400000) m.step(0.05);
  if(!m.finished){stats.bad++;continue;} stats.n++;
  const pk=m.pk; const a=pk.taken[0], b=pk.taken[1];
  // reglas: 5 por equipo mínimo, termina con kicks iguales y marcador distinto; alternancia de turnos
  if(a<5||b<5||a!==b||pk.score[0]===pk.score[1]) stats.bad++; else stats.decided++;
  if(a>5) stats.sudden++; stats.maxKicks=Math.max(stats.maxKicks,a);
  let alt=true; for(let i=1;i<seq.length;i++) if(seq[i]===seq[i-1]) alt=false; if(alt) stats.order++;
  // muerte súbita: en las rondas extra, el último par debe tener uno que anota y otro que falla, y los anteriores pares empatados
  for(let r=5;r<a;r++){ const x=pk.marks[0][r], y=pk.marks[1][r]; const last=(r===a-1); if(last!==(x!==y)) stats.bad++; }
  // los primeros 5 pares no terminan antes (no hay corte anticipado)
}
console.log(JSON.stringify(stats),'| tandas que llegaron a muerte súbita:',(stats.sudden/stats.n*100).toFixed(0)+'%');
// escenario sin noTie: no hay tanda
const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:3}); m.score=[1,1]; m.time=4*m.PERIOD-0.01; m.period=4; let g=0; while(!m.finished&&g++<100000)m.step(0.05); console.log('sin noTie → empate admitido, pkMode:',!!m.pkMode,'marcador',m.score.join('-'));
