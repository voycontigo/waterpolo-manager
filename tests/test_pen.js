global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
let ok=true; function chk(c,msg){ console.log((c?'OK  ':'FALLO ')+msg); if(!c) ok=false; }
let viol5=0,bad5=0,lineCnt=[],tot=0, N=60, res={gol:0,parada:0,fuera:0}, reb=0, rebStay=0, goalBack=0, dirBack=0, goalN=0, dirN=0, perMatch=[], stuck=0, bad=0, userPick=0;
for(let g=0;g<N;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,"r_TER"),M.club(W,"r_SAB"),{minutes:+(process.argv[2]||8),aiBoth:g%2===0,userPens:true});
  const oe=m.endPenalty.bind(m); let c0=0;
  m.endPenalty=function(){ const c=m.pen, def=c.def, team=c.team; const wasOut=def.out; oe();
    tot++; c0++; res[c.res]++;
    if(!wasOut) bad++;
    if(c.res==='gol'){ goalN++; if(!def.out) goalBack++; }
    else { if(m.ball.owner && m.ball.owner.team===team){ reb++; if(def.out) rebStay++; } else { dirN++; if(!def.out) dirBack++; } }
  };
  const ps=m.startPenalty.bind(m); m.startPenalty=function(d,a){ const r=ps(d,a); if(r && g%2===1 && m.pen.team===0){ /* usuario: elige lanzador manualmente */ m.pen.auto=false; userPick++; } return r; };
  let guard=0; while(!m.finished&&guard++<400000){ m.step(0.05); if(m.pen&&m.pen.ph!=='shot'&&m.pen.ph!=='choose'){ const c=m.pen; [0,1].forEach(t=>m.t[t].field.forEach(p=>{ if(p.out||!p.onField||p===c.gk||p===c.shooter||p.role==='POR') return; viol5++; if((p.x*c.d)>15-5+0.01) bad5++; })); if(c.ph==='windup'){ const L=m.t[1-c.team].field.filter(p=>c.spot[p.id]&&Math.abs(p.x*c.d-(15-5.4))<0.3).length; lineCnt.push(L);} } if(m.pen&&m.pen.ph==='choose'&&!m.pen.auto&&m.pen.t>2){ const o=m.pen.options; m.penTake(o[o.length-1].id); } }
  perMatch.push(c0); if(!m.finished) stuck++;
}
console.log('penaltis totales',tot,'por partido',(tot/N).toFixed(2),'distribución',JSON.stringify(res),'partidos con 0:',perMatch.filter(x=>x===0).length,'con >=3:',perMatch.filter(x=>x>=3).length);
chk(tot/N>1.6&&tot/N<2.6&&Math.max(...perMatch)<=3,"media 2-2,5 por partido y nunca más de 3");
chk(goalN===0||goalBack===goalN,'gol: el provocador vuelve al agua ('+goalBack+'/'+goalN+')');
chk(rebStay===reb,'fallo + rechace del atacante: sigue excluido ('+rebStay+'/'+reb+')');
chk(dirN===0||dirBack===dirN,'fallo + recupera el defensor: vuelve directamente ('+dirBack+'/'+dirN+')');
chk(bad===0,'el provocador estaba excluido al lanzar');
chk(stuck===0,'ningún partido bloqueado');
chk(bad5===0,'nadie pasa la línea de 5 m antes del lanzamiento ('+bad5+' de '+viol5+' muestras)'); console.log('defensores en la línea al lanzar: media',(lineCnt.reduce((a,b)=>a+b,0)/lineCnt.length).toFixed(1));
console.log(ok?'TODO OK':'HAY FALLOS');
