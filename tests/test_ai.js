global.localStorage={getItem(){return null},setItem(){}};
function run(path,label,n){
  delete require.cache[require.resolve(path)]; global.WP=require(path); delete require.cache[require.resolve('./meta.js')]; const M=require('./meta.js');
  let tot=[0,0],sh=[0,0],open={shot:0,pass:0},openSet={shot:0,pass:0},ex=0,passes=0,worse=0,decent=0,origin={},pb=[];
  for(let g=0;g<n;g++){
    const W=M.newWorld([]); const m=new WP.Match(M.club(W,'r_TER'),M.club(W,'r_SAB'),{minutes:8});
    const oShot=m.doShot.bind(m), oPass=m.doPass.bind(m);
    function ctx(o){ const t=o.team,d=t===0?1:-1; const nd=m.nearestDef(o,t); const dg=Math.hypot(d*15-o.x,o.z); return {nd:nd.d,dg}; }
    m.doShot=function(o,dg,why){ const c=ctx(o); if(c.nd>2.3&&c.dg<9){open.shot++; if(m.phase==='set')openSet.shot++;} const k=why==='counter'||why==='forzado'?why:(m.t[o.team].slotOf[o.id]||'?'); origin[k]=(origin[k]||0)+1; return oShot(o,dg,why); };
    m.doPass=function(o,tg,safe){ if(o.role!=='POR'&&!safe){ const c=ctx(o); if(c.nd>2.3&&c.dg<9){open.pass++; if(m.phase==='set')openSet.pass++;} if(m.shotProbAt&&m.phase==='set'&&c.nd>2.3&&c.dg<9){ const pn=m.shotProbAt(o,o.x,o.z,c.nd,null), pq=m.shotProbAt(tg,tg.x,tg.z,m.nearestDef(tg,o.team).d,null); if(pn>=0.30){decent++; if(pq<pn*0.9)worse++;} } } passes++; return oPass(o,tg,safe); };
    let guard=0; while(!m.finished&&guard++<200000)m.step(0.05);
    tot[0]+=m.score[0];tot[1]+=m.score[1];sh[0]+=m.t[0].stats.shots;sh[1]+=m.t[1].stats.shots;ex+=m.t[0].stats.excl+m.t[1].stats.excl;
  }
  console.log('['+label+'] goles',(tot[0]/n).toFixed(1),'-',(tot[1]/n).toFixed(1),'| tiros',(sh[0]/n).toFixed(1),(sh[1]/n).toFixed(1),'| goles/tiro',((tot[0]+tot[1])/(sh[0]+sh[1])*100).toFixed(0)+'%','| exclusiones/partido',(ex/n/2).toFixed(1),'| pases/partido',(passes/n).toFixed(0));
  console.log('   jugador LIBRE cerca de la portería (def>2,3 m, <9 m): tira',open.shot,'· pasa',open.pass,'→ tira el',(open.shot/(open.shot+open.pass)*100).toFixed(0)+'%');
  if(decent) console.log('   pases desde una ocasión clara (xG≥0,30, libre) a un compañero PEOR colocado (xG −10%):',worse,'de',decent);
  console.log('   origen de tiros',JSON.stringify(origin));
}
run('./sim_v8.js','ANTES',12); run('./sim.js','AHORA',12);
