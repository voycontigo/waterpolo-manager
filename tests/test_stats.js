global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:5,aiBoth:true}); let g=0; while(!m.finished&&g++<300000) m.step(0.05);
console.log('marcador',m.score.join('-'));
[0,1].forEach(t=>{ const s=m.t[t].stats; console.log(m.t[t].name, JSON.stringify(s)); console.log(' tácticas',JSON.stringify(m.t[t].tacLog));
  m.t[t].players.filter(p=>p.played||p.onField).forEach(p=>console.log('  ',p.num,p.role,p.name.padEnd(16),'min',((p.mins||0)*WP.K/60).toFixed(1),'G',p.goals||0,'A',p.assists||0,'T',p.shots||0,'prov',p.drawn||0,'exc',p.exc||0,'rob',p.steals||0,'par',p.saves||0,'enc',p.conceded||0,'nota',m.rating(p))); });
const ga=m.t[0].players.reduce((a,p)=>a+(p.goals||0),0); console.log('suma goles jugadores eq0',ga,'= marcador',m.score[0]);
