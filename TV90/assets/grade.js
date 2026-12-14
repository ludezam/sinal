function createGuide(channels,initial){
const custom=0;
channels.splice(custom,0,['Minha programação',[]]);
function mix(picks){
 const rows=[],seen=new Set();
 for(let r=0;r<10;r++)for(const i of picks){
  if(i===custom||!channels[i])continue;const v=channels[i][1][r];
  if(v&&!seen.has(v[0])){rows.push(v);seen.add(v[0])}
 }
 if(!rows.length)rows.push(channels[1][1][0]);channels[custom]=['Minha programação',rows];
}
mix(initial);
function slot(i,seconds){
 const list=channels[i][1],period=list.reduce((sum,row)=>sum+row[1],0);
 let t=((seconds%period)+period)%period;
 for(const row of list){
  const [id,len,title,offset=0]=row;
  if(t<len)return {id,start:offset+t,title,left:len-t,row,end:row.length===4?offset+len:undefined};
  t-=len;
 }
}
function identity(i,v){
 if(channels[i][0].startsWith('Roda Viva')){
  const guest=v[2].split(' • ')[0];
  if(/Senna/.test(guest))return 'Senna';
  if(/Chico Anysio/.test(guest))return 'Chico';
 }
 return v[0];
}
function scheduler(storage,enabled){
 let states={},active=-1,playing=null;
 try{states=JSON.parse(storage.getItem('grade8')||'{}')}catch(e){}
 function save(){try{storage.setItem('grade8',JSON.stringify(states))}catch(e){}}
 function state(i){return states[i]||(states[i]={shift:0,recent:[]})}
 function current(i,t){return slot(i,t+(enabled?state(i).shift:0))}
 function enter(i,t,skip=false,next=false){
  if(active!==i&&active>=0){
   const last=state(active);last.exit=t;
   const v=playing||current(active,t);
   last.last=identity(active,[v.id,0,v.title]);
  }
  const s=state(i),list=channels[i][1];
  if(next&&active===i&&playing&&list.includes(playing.row)){
   const index=(list.indexOf(playing.row)+1)%list.length;
   const pos=list.slice(0,index).reduce((n,r)=>n+r[1],0);
   s.shift=pos-t;
   if(!enabled)return playing=slot(i,pos);
  }else if(skip || (enabled&&active!==i&&s.exit!=null&&t-s.exit>=60)){
   const v=current(i,t);
   const failed=playing||v;const avoid=skip?identity(i,[failed.id,0,failed.title]):s.last;
   let pool=list.filter(r=>identity(i,r)!==avoid);
   const unseen=pool.filter(r=>!s.recent.includes(identity(i,r)));
   if(unseen.length)pool=unseen;
   if(pool.length){
    const pick=pool[Math.floor(Math.random()*pool.length)];
    let pos=0;
    for(const row of list){if(row===pick)break;pos+=row[1]}
    const start=skip?0:Math.floor(Math.random()*Math.min(100,pick[1]*.33));
    if(enabled)s.shift=pos+start-t;
    else return playing=slot(i,pos);
   }
  }
  active=i;s.exit=null;
  const v=current(i,t),id=identity(i,[v.id,0,v.title]);
  s.recent=[id,...s.recent.filter(x=>x!==id)].slice(0,Math.min(12,new Set(list.map(r=>identity(i,r))).size-1));
  save();return playing=v;
 }
 return {enter,setEnabled(value){enabled=value;states={};save()},resetMix(){delete states[custom];save()}};
}


 return {channels,custom,mix,slot,scheduler};
}
function loadProgram(player,v){
 const args={videoId:v.id,startSeconds:v.start};
 if(v.end!==undefined)args.endSeconds=v.end;
 player.loadVideoById(args);
}
