global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
let goals=0, firstPass=0, firstShot=0, firstLost=0, recv=[], N=20;
for(let g=0;g<N;g++){ const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:5,aiBoth:true});
  let watch=null; const ko=m.kickoff.bind(m); m.kickoff=function(t){ ko(t); watch={o:m.ball.owner,done:false}; goals++; };
  const dp=m.doPass.bind(m); m.doPass=function(o,tg,safe){ if(watch&&!watch.done&&o===watch.o){ watch.done=true; firstPass++; recv.push(Math.hypot(o.x-tg.x,o.z-tg.z)); } return dp(o,tg,safe); };
  const ds=m.doShot.bind(m); m.doShot=function(o,dg,why){ if(watch&&!watch.done&&o===watch.o){ watch.done=true; firstShot++; } return ds(o,dg,why); };
  let guard=0; while(!m.finished&&guard++<300000){ m.step(0.05); if(watch&&!watch.done&&m.ball.owner&&m.ball.owner!==watch.o&&!m.ball.fl){ watch.done=true; firstLost++; } } }
console.log('saques tras gol',goals,'| primer acción = pase del que saca',firstPass,'('+(firstPass/goals*100).toFixed(0)+'%) | tiro directo',firstShot,'| otro (pérdida/falta)',firstLost,'| distancia media del pase',(recv.reduce((a,b)=>a+b,0)/recv.length).toFixed(1),'m');
// quién saca y a quién pasa
{ let boy=0,n=0,rc={}; for(let g=0;g<6;g++){ const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:5,aiBoth:true}); let w=null;
  const ko=m.kickoff.bind(m); m.kickoff=function(t){ ko(t); n++; if(m.t[t].slotOf[m.ball.owner.id]==='BOY') boy++; w=m.ball.owner; };
  const dp=m.doPass.bind(m); m.doPass=function(o,tg,s){ if(o===w){ const sl=m.t[o.team].slotOf[tg.id]; rc[sl]=(rc[sl]||0)+1; w=null; } return dp(o,tg,s); };
  let gd=0; while(!m.finished&&gd++<300000) m.step(0.05); }
  console.log('saca el boya',boy,'/',n,'| receptor del primer pase por puesto',JSON.stringify(rc)); }
