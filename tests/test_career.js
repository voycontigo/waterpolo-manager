global.WP=require('./sim.js'); global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v}}; const M=require('./meta.js');
let ok=true; const chk=(c,m)=>{console.log((c?'OK  ':'FALLO ')+m); if(!c) ok=false;};
const G=M.newGame('career',{userId:'r_TER',minutes:3,coach:'Alex'});
let kinds={}, inj=0, choices=0, maxInj=0;
for(let w=0; w<60 && !G.season.done; w++){
  // la mitad de partidos con "resultado 3D" simulado con notas
  const ev=M.nextEvent(G), u=M.userClub(G); let res=null;
  if((ev.userMatch||ev.userTie) && w%2===0){ const L=WP.lineupOf(u); res={u:Math.floor(Math.random()*8),r:Math.floor(Math.random()*8),goalsBy:{},fat:{},ratings:{}}; L.forEach(p=>{res.fat[p.id]=0.3+Math.random()*0.5; res.ratings[p.id]=5+Math.random()*4;}); }
  M.resolveEvent(G,res);
  (G.news||[]).forEach(n=>{ if(!n._c){ n._c=1; kinds[n.kind]=(kinds[n.kind]||0)+1; } if(n.choices&&!n.done){ choices++; M.newsChoice(G,n.id,n.choices[Math.random()<0.5?0:1].k); } });
  const ni=M.userClub(G).squad.filter(p=>p.inj>0).length; maxInj=Math.max(maxInj,ni);
  chk(WP.validLineup(M.userClub(G))===false || WP.lineupOf(M.userClub(G)).every(p=>!(p.inj>0)), 'semana '+w+': ningún lesionado en la alineación') || 0;
  if(G.fired){ console.log('destituido en semana',w,'ofertas',G.fired.offers.length); M.acceptFired(G,G.fired.offers[0]); }
}
console.log('noticias por tipo',JSON.stringify(kinds),'decisiones tomadas',choices,'máx lesionados a la vez',maxInj,'confianza',G.board);
const u=M.userClub(G); console.log('forma de algunos jugadores', u.squad.slice(0,5).map(p=>p.name+' '+(p.form||'-')).join(' | '));
chk(Object.keys(kinds).length>=3,'se generan varios tipos de noticias');
M.endSeason(G); const before=M.userClub(G).squad.length; M.newSeasonCareer(G); const youth=M.userClub(G).squad.filter(p=>p.youth);
chk(youth.length>=1,'suben juveniles de la cantera ('+youth.map(p=>p.name+' '+p.age+' pot '+p.pot).join(', ')+')');
console.log(ok?'TODO OK':'HAY FALLOS');
