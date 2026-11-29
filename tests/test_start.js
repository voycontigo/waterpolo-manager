global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
let st={q:0,wonBy:[0,0],raceT:[],stuck:0,leadFast:0,lineOk:0,lineBad:0};
for(let g=0;g<30;g++){
  const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8,boost:0});
  let lastPeriod=0, startSnap=false, whistleAt=0;
  m.onEvent=e=>{ if(e.type==='salida'){ st.wonBy[e.team]++; st.raceT.push(m.startT); } };
  let guard=0;
  while(!m.finished&&guard++<200000){
    if(m.phase==='start'&&m.startWait>1.3&&!startSnap){ startSnap=true; st.q++;
      // comprobar la formación: línea de gol, de punta a punta, los 2 más rápidos en el centro
      for(const t of m.t){ const d=t.idx===0?1:-1; const fp=t.field.filter(p=>!p.out&&p.role!=='POR'); const zs=fp.map(p=>p.z).sort((a,b)=>a-b);
        const onLine=fp.every(p=>Math.abs(p.x-(-d*14.3))<0.01); const spread=zs[zs.length-1]-zs[0]>14; const lead=fp.filter(p=>p.sprint); const central=lead.every(p=>Math.abs(p.z)<1.3);
        (onLine&&spread&&central&&lead.length===2)?st.lineOk++:st.lineBad++;
        const fastest=[...fp].sort((a,b)=>b.a.spd-a.a.spd)[0]; if(lead.includes(fastest)) st.leadFast++; }
      if(Math.hypot(m.ball.x,m.ball.z)>0.01) st.lineBad++; }
    if(m.phase!=='start') startSnap=false;
    m.step(0.05);
  }
  if(!m.finished) st.stuck++;
}
console.log('cuartos analizados:',st.q,'| formación correcta:',st.lineOk,'incorrecta:',st.lineBad,'| el más rápido sale al centro:',st.leadFast,'/',st.q*2,'| atascos:',st.stuck);
console.log('balón de salida ganado por equipo 0/1:',st.wonBy.join('/'),'| tiempo medio sprint (s sim):',(st.raceT.reduce((a,b)=>a+b,0)/st.raceT.length).toFixed(2),'(≈',(2*st.raceT.reduce((a,b)=>a+b,0)/st.raceT.length).toFixed(1),'s de juego)');
