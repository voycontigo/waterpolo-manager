global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
let n=30, tot={excl:0,carrier:0,off:0,poss:0,sir:0,sirGoal:0,resetOk:0,resetN:0,goals:0,shots:0}, perTeam=[];
for(let g=0;g<n;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8});
  const oe=m.exclude.bind(m); m.exclude=function(def,att){ const r=oe(def,att); if(r){ tot.excl++; } return r; };
  const of=m.foul.bind(m); m.foul=function(def,att){ const before=m.t[def.team].stats.excl; const r=of(def,att); if(m.t[def.team].stats.excl>before){ tot.carrier++; tot.resetN++; if(m.possT===0) tot.resetOk++; } return r; };
  let lastSir=null; m.onEvent=e=>{ if(e.type==='sirena'){ tot.sir++; lastSir=e.team; } if(e.type==='gol'&&lastSir===e.team&&e.time-0<1e9){} };
  const poss0=()=>{}; let possCount=0, lastP=-1;
  let guard=0; while(!m.finished&&guard++<200000){ const pp=m.lastPoss; m.step(0.05); if(m.lastPoss!==pp&&m.lastPoss>=0) possCount++; }
  tot.poss+=possCount; tot.goals+=m.score[0]+m.score[1]; tot.shots+=m.t[0].stats.shots+m.t[1].stats.shots; perTeam.push(m.t[0].stats.excl,m.t[1].stats.excl);
}
console.log('exclusiones/partido (ambos equipos):',(tot.excl/n).toFixed(1),'| por equipo:',(tot.excl/n/2).toFixed(1),'| posesiones/partido:',(tot.poss/n).toFixed(0),'| % de posesiones que acaban en exclusión:',(tot.excl/tot.poss*100).toFixed(1)+'%');
console.log('exclusiones tras falta al portador:',tot.carrier,'→ con reloj de posesión reiniciado:',tot.resetOk,'/',tot.resetN,'| lanzamientos sobre la bocina/partido:',(tot.sir/n).toFixed(1),'| goles/partido',(tot.goals/n).toFixed(1),'tiros/partido',(tot.shots/n).toFixed(0));
