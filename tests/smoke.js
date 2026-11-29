// Prueba de humo con DOM y THREE simulados: ejecuta game.js, inicia partido, abre tácticas y avanza frames.
const fs=require('fs');
function mk(){ const f=function(){}; return new Proxy(f,{get:(t,k)=>{ if(k==='then')return undefined; if(k===Symbol.toPrimitive)return ()=>0; if(k==='length')return 0; if(k in t&&k!=='name')return t[k]; return mkv(k)},apply:()=>mk(),construct:()=>mk(),set:(t,k,v)=>{t[k]=v;return true}}); }
const store={}; function mkv(k){ if(!store[k]) store[k]=mk(); return store[k]; }
const T=new Proxy({}, {get:(t,k)=>{ if(!t[k]){ t[k]=function(){ return new Proxy({position:{set(){},x:0,y:0,z:0},rotation:{x:0,y:0,z:0},scale:{set(){}},add(){},attributes:{position:{array:new Float32Array(3*31*21),needsUpdate:false}},rotateX(){},computeVertexNormals(){},lookAt(){},set(){return this},project(){return this},updateProjectionMatrix(){},render(){},setSize(){},setPixelRatio(){},material:{},visible:true}, {get:(o,p)=>p in o?o[p]:(()=>mk())(), set:(o,p,v)=>{o[p]=v;return true}}); }; } return t[k]; }});
const els={};
function El(id){ const e={id,style:{},children:[],dataset:{},classList:{toggle(){},add(){}},_h:'',set innerHTML(v){this._h=v;this.children=[]},get innerHTML(){return this._h},textContent:'',disabled:false,onclick:null,appendChild(c){this.children.push(c)},removeChild(c){this.children.shift()},get firstChild(){return this.children[0]},addEventListener(){},setPointerCapture(){},querySelectorAll(){return []},getContext(){return new Proxy({},{get:()=>()=>{},set:()=>true})}, width:64,height:64}; return e; }
global.window={innerWidth:800,innerHeight:400,devicePixelRatio:1,addEventListener(){}, requestAnimationFrame:null};
global.document={getElementById:id=>els[id]||(els[id]=El(id)),querySelectorAll:()=>[],createElement:()=>El('x')};
global.localStorage={getItem(){return null},setItem(){}};
global.performance={now:()=>0};
let frames=[]; global.requestAnimationFrame=f=>{frames.push(f)};
global.setTimeout=(f)=>{try{f();}catch(e){} return 0;}; global.clearTimeout=()=>{};
global.THREE=T; global.WP=require('./sim.js'); global.M=require('./meta.js');
eval(fs.readFileSync('game.js','utf8'));

const W=M.newWorld([]); const A=M.club(W,'r_ABA'), B=M.club(W,'r_TER'); let finished=null;
window.Game.play({user:A,rival:B,minutes:3,boost:0,noTie:true,title:'Prueba',onFinish:r=>{finished=r;}});
let t=1000;
for(let i=0;i<400;i++){ const f=frames.shift(); t+=50; f&&f(t); }
els.bTac.onclick(); console.log('tactics html len',els.tBody._h.length, 'banquillo en panel:', els.tBody._h.includes('Banquillo'));
els.tClose.onclick();
let breaks=0; for(let i=0;i<90000&&frames.length;i++){ const f=frames.shift(); t+=50; f&&f(t); if(els.tactics.style.display==='flex'){ breaks++; els.tClose.onclick(); } if(els.summary.style.display==='flex')break; }
console.log('descansos abiertos y reanudados:',breaks);
console.log('marcador',els.sS.textContent,'| resumen',els.summary.style.display,'| fase:',els.sE.textContent.slice(0,40));
els.sumOk.onclick(); console.log('resultado entregado:',finished&&JSON.stringify({u:finished.u,r:finished.r,pens:finished.pens,goleadores:Object.keys(finished.goalsBy).length,fatiga:Object.keys(finished.fat).length}));

// ---- partido con empate forzado en el último cuarto: tanda de penaltis visible
let fin2=null; window.Game.play({user:A,rival:B,minutes:3,boost:0,noTie:true,title:'Copa',onFinish:r=>{fin2=r;}});
const mm=window.Game.match(); mm.score=[3,3]; mm.time=4*mm.PERIOD-0.2; mm.period=4; mm.phase='set'; mm.poss=0; mm.pauseT=0;
let sawPk=false, frames2=0; for(let i=0;i<120000&&frames.length;i++){ const f=frames.shift(); t+=50; f&&f(t); frames2++; if(mm.pkMode&&!sawPk){ sawPk=true; console.log('PK iniciada: vista de cámara y HUD ->',els.sC.textContent); } if(els.tactics.style.display==='flex'){ els.tClose.onclick(); } if(els.summary.style.display==='flex')break; }
console.log('tanda vista:',sawPk,'| marcador penaltis:',mm.pk&&mm.pk.score.join('-'),'| resumen muestra penaltis:',els.sumBody.innerHTML.includes('penaltis'),'| HUD sE:',els.sE.textContent.slice(0,60));
els.sumOk.onclick(); console.log('resultado:',JSON.stringify({u:fin2.u,r:fin2.r,pens:fin2.pens}));
// ---- pantalla de tácticas: indicadores de expulsiones, energía y estado
const m3=null; let fin3=null; window.Game.play({user:A,rival:B,minutes:3,boost:0,noTie:false,title:'T',onFinish:r=>{fin3=r;}});
const mx=window.Game.match(); for(let i=0;i<60;i++){const f=frames.shift();t+=50;f&&f(t);}
mx.t[0].field[2].exc=2; mx.t[0].field[3].exc=3; mx.t[0].field[3].fouledOut=true; mx.t[0].field[4].out=true; mx.t[0].field[4].excl=3; mx.t[0].field[4].exc=1; mx.t[0].bench[0].exc=1; mx.t[0].field[1].fat=0.7;
els.bTac.onclick(); const hh=els.tBody._h;
console.log('tácticas -> tarjetas:',(hh.match(/class="tcard/g)||[]).length,'| filas jugador:',(hh.match(/class="prow/g)||[]).length,'| pips encendidos e1/e2/e3:',(hh.match(/pip on e1/g)||[]).length,(hh.match(/pip on e2/g)||[]).length,(hh.match(/pip on e3/g)||[]).length,'| "2 exp.":',hh.includes('2 exp.'),'| ELIMINADO:',hh.includes('ELIMINADO'),'| excluido ⛔:',hh.includes('⛔'),'| energía baja (r):',hh.includes('class="r"'));
console.log('cabecera:',els.tpHead._h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,110),'| chip:',els.tpChip._h.replace(/<[^>]+>/g,' ').slice(0,60),'| pie:',els.tpLeft._h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,90));
