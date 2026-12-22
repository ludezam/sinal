const fs=require('fs'),vm=require('vm'),assert=require('assert');
const read=f=>fs.readFileSync('assets/'+f,'utf8');
const names=read('nomes.txt').trim().split('\n');
const grade=read('grade.js')+';const {channels,slot,scheduler}=createGuide('+read('canais.json')+',[1,3,6]);';
const tests=()=>{
 assert.equal(channels.length,names.length);
 const ids=new Set();
 channels.forEach(([name,list],i)=>{
  assert.equal(names[i],name);
  let time=0;
  for(const [id,n,title,offset=0] of list){
   ids.add(id);assert(/^[\w-]{11}$/.test(id)&&n>0);
   assert.equal(slot(i,time).id,id);
   assert.equal(slot(i,time).start,offset);
   assert.equal(slot(i,time+n-1).left,1);
   time+=n;
  }
  assert.equal(slot(i,time).id,list[0][0]);
  let t=1797131234;
  assert.equal(slot(i,t).start,slot(i,t+time).start);
  if(i===20&&name==="Novelas")return;
  const other=(i+1)%channels.length;
  const store={setItem(k,v){this.v=v},getItem(){return this.v}};
  const s=scheduler(store,true);
  s.enter(i,t);s.enter(other,t+5);
  assert.equal(s.enter(i,t+64).id,slot(i,t+64).id);
  const last=s.enter(i,t+65);s.enter(other,t+65);
  const next=s.enter(i,t+125);
  assert.notEqual(next.id,last.id);
  const again=scheduler(store,true).enter(i,t+126);
  assert.equal(again.id,next.id);assert.equal(again.start,next.start+1);
  s.setEnabled(false);s.enter(other,t+127);assert.equal(s.enter(i,t+500).start,slot(i,t+500).start);
  console.log(i,name,new Set(list.map(v=>v[0])).size,time);
 });
 console.log(ids.size,'vídeos distintos');
 assert(ids.size>=200);
};
vm.runInNewContext(grade+';('+tests.toString()+')()',{assert,console,names});
for(const file of ['player','remote']){
 const script=read(file+'.html').split('<script>')[1].split('</script>')[0].replace('/*GRADE*/',()=>read('grade.js')).replace('/*CATALOG*/',()=>read('canais.json')).replace('/*PICKS*/','[0]').replace('/*CHANNEL*/','0').replace('/*ZAP*/','true').replace('/*NAMES*/',JSON.stringify(names));
 new vm.Script(script);
}
