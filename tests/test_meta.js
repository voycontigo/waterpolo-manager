global.WP=require('./sim.js'); const M=require('./meta.js');
global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v},removeItem(k){delete this._d[k]}};
// carrera completa 3 temporadas sin 3D
const cu=M.newCustom({name:'CN Mi Club',short:'MIC',level:50});
let G=M.newGame('career',{userId:cu.id,customs:[cu],league:'esp',minutes:5,boost:0,double:true,coach:'Alex'});
console.log('liga',G.season.leagueIds.length,'clubes; jornadas',G.season.rounds.length,'eventos',G.season.cal.length,'copa rondas',G.season.cup.rounds.length);
for(let s=1;s<=3;s++){
  let guard=0; while(!G.season.done&&guard++<100){ const ev=M.nextEvent(G); if(!ev)break; M.resolveEvent(G,null);} 
  const st=M.standings(G.season); const sum=M.endSeason(G);
  console.log('T'+s,'pos',sum.pos,'/',sum.n,'campeón',M.club(G.world,sum.champ).name,'copa',sum.cupW&&M.club(G.world,sum.cupW).name,'premio',M.fmtE(sum.prize),'obj',sum.obj,sum.met,'rep',G.coach.rep,'expiran',sum.expiring.length,'ofertas',sum.offers.length,'presup',M.fmtE(M.userClub(G).budget));
  if(sum.offers.length&&s===2){ M.takeJob(G,sum.offers[0]); console.log('  acepta oferta de',M.userClub(G).name,'liga',G.leagueKey); }
  sum.expiring.forEach(id=>{ if(Math.random()<.5){ const m=M.renew(G,id); sum.renewed.push(id);} });
  M.newSeasonCareer(G);
}
// mercado
const u=M.userClub(G); console.log('mercado',G.market.length,'plantilla',u.squad.length);
console.log(M.buy(G,0), M.sell(G,u.squad[5].id));
// copa y liga
const G2=M.newGame('cup',{userId:'r_ABA',customs:[],cupSize:12,minutes:5}); let g=0; while(!G2.season.done&&g++<20) M.resolveEvent(G2,null); console.log('copa ganador',M.club(G2.world,G2.season.cup.winner).name,'rondas',G2.season.cup.rounds.map(r=>r.name).join(', '));
const G3=M.newGame('league',{userId:'r_REC',league:'int',double:false}); g=0; while(!G3.season.done&&g++<40) M.resolveEvent(G3,null); console.log('liga int campeón',M.club(G3.world,M.standings(G3.season)[0].id).name,'goleador',M.topScorers(G3,1)[0].p.name,M.topScorers(G3,1)[0].p.goals);
M.save(G); const L=M.load('career'); console.log('guardado/carga ok',L&&L.world.clubs.length, JSON.stringify(G).length+' bytes');
