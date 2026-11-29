global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
const R={'42':{n:0,g:0},'33':{n:0,g:0}}; let goals=0, N=+process.argv[2]||16, types={}, narr=new Set(), ppPos=[], pass=[];
for(let i=0;i<N;i++){ const W=M.newWorld([]),W2=M.newWorld([]); const A=M.club(W,'r_TER'),B=M.club(W2,'r_TER'); A.tactics={att:'posicional',def:'individual',pp:i%2?'33':'42'}; B.tactics={att:'posicional',def:'individual',pp:i%2?'42':'33'};
  const m=new WP.Match(A,B,{minutes:5,aiBoth:true}); m.setTactic=function(){};
  const ev=m.ev.bind(m); m.ev=function(t,team,txt,x){ if(t==='gol'&&!/penalti/.test(txt)) narr.add(txt.replace(/de [A-ZÁÉÍÓÚ][a-záéíóúñ]+ [A-ZÁÉÍÓÚ][a-záéíóúñ]+/,'de X')); return ev(t,team,txt,x); };
  let g=0; while(!m.finished&&g++<300000){ m.step(0.05); if(m.ball.fl&&m.ball.fl.kind==='shot'&&m.ball.fl.t===0.05) types[m.ball.fl.st]=(types[m.ball.fl.st]||0)+1; }
  goals+=m.score[0]+m.score[1]; [0,1].forEach(t=>{ const l=m.t[t].ppLog; ['42','33'].forEach(k=>{ R[k].n+=l[k].n; R[k].g+=l[k].g; }); }); }
console.log('goles/partido',(goals/N).toFixed(1)); ['42','33'].forEach(k=>console.log('superioridad',k,'exclusiones',R[k].n,'goles',R[k].g,'conversión',(R[k].g/R[k].n*100).toFixed(0)+'%'));
console.log('tipos de tiro',JSON.stringify(types)); console.log('ejemplos de narración:'); [...narr].slice(0,10).forEach(x=>console.log('  ',x));
