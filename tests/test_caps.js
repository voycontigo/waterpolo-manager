global.WP=require('./sim.js'); const M=require('./meta.js'); global.localStorage={getItem(){return null},setItem(){}};
const W=M.newWorld([]); let min=1e9, worst=null, red=0, n=0, usedAlt=0;
for(const a of W.clubs) for(const b of W.clubs){ if(a===b) continue; const c=WP.chooseCaps(a,b); n++; const d=WP.cdist(c[0],c[1]); if(d<min){min=d;worst=[a.name,b.name,c[0].toString(16),c[1].toString(16)];} if(WP.cdist(c[0],0xe02020)<120||WP.cdist(c[1],0xe02020)<120) red++; if(c[0]!==a.c1||c[1]!==b.c1) usedAlt++; }
console.log('parejas:',n,'| distancia mínima entre gorros:',min.toFixed(0),'(0=idéntico, ~765=blanco/negro)',worst);
console.log('parejas con un gorro de campo parecido al rojo del portero:',red,'| parejas donde algún equipo usa su gorro alternativo:',usedAlt);
// colores aleatorios de clubes propios: siempre distintos
let min2=1e9; for(let i=0;i<5000;i++){ const r=()=>Math.floor(Math.random()*0xffffff); const a={c1:r(),c2:r()}, b={c1:r(),c2:r()}; const c=WP.chooseCaps(a,b); min2=Math.min(min2,WP.cdist(c[0],c[1])); }
console.log('5000 pares aleatorios → distancia mínima:',min2.toFixed(0));
// mismo club contra sí mismo (colores idénticos)
const same=WP.chooseCaps(W.clubs[0],W.clubs[0]); console.log('mismo club vs sí mismo → gorros',same.map(c=>c.toString(16)),'dist',WP.cdist(same[0],same[1]).toFixed(0));
const m=new WP.Match(W.clubs[2],W.clubs[2],{minutes:3}); console.log('Match: colores equipo',m.t[0].color.toString(16),m.t[1].color.toString(16),'| colores de club',m.t[0].clubColor.toString(16),m.t[1].clubColor.toString(16));
