const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const data=JSON.parse(fs.readFileSync('assets/canais.json'));
const ctx=vm.createContext({});
const guide=vm.runInContext(fs.readFileSync('assets/grade.js','utf8')+';createGuide',ctx)(data,[1,20]);
const {origin,day,pick}=guide.drama;
const sizes=[20,152,58,78,54,185,19,80,55,257,240,40,190,253,126];
assert.equal(guide.channels[20][1].length,sizes.reduce((a,b)=>a+b));
assert.equal(guide.channels[21][0],'Fora de Época • Novelas de IA');
for(let d=0;d<520;d++){
 const slots=day(d),t=origin+d*86400;
 const shows=slots.slice(4);
 assert.equal(shows.length,15);
 for(let [i,s] of shows.entries()){
  assert.equal(s.number,1+d%sizes[i]);
  assert.equal(s.at,Math.max(t+(9+i)*3600,i?shows[i-1].until:0));
  assert.equal(pick(s.at).id,s.row[0]);
  assert.equal(pick(s.until-1).start,s.row[1]-1);
  assert.notEqual(pick(s.until,pick(s.at),true).id,s.row[0]);
 }
 for(let j=0;j<4;j++){
  const s=slots[j];
  assert(s.replay&&day(d-1).slice(4).some(v=>v.row===s.row));
  assert.equal(s.at,t+(1+j*2)*3600);
  assert(pick(t+(2+j*2)*3600+1700).board);
 }
}
for(let zap of [true,false]){
 const schedule=guide.scheduler({getItem(){},setItem(){}},zap);
 const t=origin+9*3600,first=schedule.enter(20,t);
 schedule.enter(1,t+30);
 const resumed=schedule.enter(20,t+100);
 assert.equal(first.id,resumed.id);assert.equal(resumed.start,100);
 const gap=schedule.enter(20,t+first.row[1],false,true);
 assert(gap.board);assert.equal(gap.until,t+3600);
 assert.equal(schedule.enter(20,gap.until).show.name,'Chiquititas (1997)');
 assert(schedule.enter(20,gap.until+3,true).board);
}
assert.equal(pick(origin+20*3600).show.name,'Vidas Opostas');
assert.equal(pick(origin+20*3600+801).show.name,'Canavial de Paixões');
assert.equal(pick(origin+21*3600).show.name,'Mandacaru');
console.log('OK • 520 dias, 15 ciclos, reprises, intervalos, erros, retorno ao canal e compensação de atraso');
let board,interval,transitions=0,stops=0;
let clock=origin+2*3600;
const slate=pick(clock);
const graphics={fillRect(){},fillText(){}};
Object.assign(ctx,{snow:{stop(){}},document:{
 getElementById(id){return id==='snow'?{parentNode:{appendChild(v){board=v}}}:board},
 createElement(){return {style:{},getContext(){return graphics},remove(){board=null}}}
},setInterval(fn){interval=fn;return 1},clearInterval(){interval=null}});
vm.runInContext('Date.now=()=>fakeNow*1000',ctx);ctx.fakeNow=clock;
ctx.showBoard(slate,{stopVideo(){stops++}},()=>transitions++);
assert.equal(stops,1);assert.equal(board.id,'novelaBoard');
ctx.fakeNow=slate.until;interval();
assert.equal(transitions,1);assert.equal(board,null);assert.equal(interval,null);
console.log('OK • saída automática da grade na hora da reprise');
