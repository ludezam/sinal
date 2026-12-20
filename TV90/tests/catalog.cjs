const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const web=read('web.js'),android=read('assets/player.html');
for(const src of [web,android]){
 assert(!src.includes('v.left'));
 assert(src.includes('loadProgram(player,v)'));
}
const cache=new Map();
let raw=read('assets/canais.json');
const ctx=vm.createContext({Blob,AbortController,setTimeout,clearTimeout,
 storage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},
 fetch:async()=>({ok:true,text:async()=>raw})});
vm.runInContext(read('assets/grade.js')+'\n'+web.slice(web.indexOf('function validCatalog'),web.indexOf('async function main')),ctx);
(async()=>{
 const orig=await ctx.getCatalog(),video=require('../catalogo/videos.json');
 for(const [i,[name,rows]] of orig.entries()){
  for(const row of rows){
   if(i===12||i===13)continue;
   assert.equal(row.length,3);assert.equal(row[1],video[row[0]][1],name);
  }
 }
 orig.splice(19);
 orig.push(['Teste 20',[['abcdefghijk',1800,'Programa A'],['01234567890',120,'Programa B']]]);
 raw=JSON.stringify(orig);
 const guide=ctx.createGuide(await ctx.getCatalog(),[20]);
 assert.equal(guide.channels[20][0],'Teste 20');assert.equal(guide.channels[0][1][0][0],'abcdefghijk');
 for(const enabled of [true,false]){
  const schedule=guide.scheduler({getItem(){},setItem(){}},enabled);
  let args;
  const player={loadVideoById(a){args=a}};
  ctx.loadProgram(player,schedule.enter(20,1550));
  assert.equal(args.startSeconds,1550);assert(!('endSeconds' in args));
  ctx.loadProgram(player,schedule.enter(20,2010,false,true));
  assert.equal(args.videoId,'01234567890');assert.equal(args.startSeconds,0);
  ctx.loadProgram(player,schedule.enter(14,1));
  assert(args.endSeconds>args.startSeconds);
 }
 for(const bad of ['[]','{','[["Teste",[]]]','[["Teste",[["bad",0,""]]]]']){
  raw=bad;await assert.rejects(ctx.getCatalog(true));
  assert.equal((await ctx.getCatalog()).length,20);
 }
 ctx.fetch=async()=>{throw Error('offline')};
 assert.equal((await ctx.getCatalog())[19][0],'Teste 20');
 console.log('OK • vídeos completos, fim natural, comerciais, canais 0 e 20 e recuperação da grade');
})().catch(e=>{console.error(e);process.exitCode=1});
