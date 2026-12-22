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
const drama=channels[20]&&channels[20][0]==='Novelas'?novelaGrid(channels[20][1]):null;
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
  if(i===20&&drama){
   const previous=active===i?playing:null;
   active=i;save();return playing=drama.pick(t,previous,next,skip);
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


 return {channels,custom,mix,slot,scheduler,drama};
}
function loadProgram(player,v){
 const args={videoId:v.id,startSeconds:v.start};
 if(v.end!==undefined)args.endSeconds=v.end;
 player.loadVideoById(args);
}

// Canal 20: relógio de Brasília (UTC-3). A data inicial é igual em todos os aparelhos.
function novelaGrid(rows){
 const groups=new Map();
 for(const row of rows){
  const match=/^(.+?) • Capítulo (\d+)$/i.exec(row[2]);
  if(!match)continue;
  const name=match[1],number=Number(match[2]);
  if(!groups.has(name))groups.set(name,new Map());
  groups.get(name).set(number,row);
 }
 const series=Array.from(groups,([name,map])=>{
  const episodes=[];
  for(let n=1;map.has(n);n++)episodes.push(map.get(n));
  return {name,episodes};
 });
 if(series.length!==15||series.some(s=>!s.episodes.length))return null;
 const origin=Date.UTC(2026,11,22,3)/1000;
 function day(index){
  const base=origin+index*86400;
  let cursor=base;
  const shows=[];
  function add(hour,i,d,replay){
   const s=series[i],n=Math.max(0,d)%s.episodes.length,row=s.episodes[n];
   const at=Math.max(cursor,base+hour*3600);
   cursor=at+row[1];
   shows.push({at,until:cursor,name:s.name,number:n+1,row,replay});
  }
  for(let k=0;k<4;k++)add(1+2*k,(((index-1)*4+k)%15+15)%15,index-1,true);
  series.forEach((s,i)=>add(9+i,i,index,false));
  return shows;
 }
 function pick(now,previous,advance,failed){
  const d=Math.floor((now-origin)/86400);
  const shows=[...day(d-1).slice(-1),...day(d),...day(d+1)];
  const before=previous&&previous.show;
  const current=shows.find(s=>s.at<=now&&s.until>now);
  const finished=before&&(advance||failed||previous.board)&&before.at<=now;
  const show=finished&&current&&current.at===before.at?null:current;
  if(show){
   const row=show.row;
   const offset=advance&&before&&now-show.at<1800?0:Math.floor(now-show.at);
   return {id:row[0],start:offset,title:(show.replay?'Reprise • ':'')+row[2],row,show};
  }
  const upcoming=shows.filter(s=>s.at>now);
  return {board:true,show:finished?before:null,upcoming,until:upcoming[0].at,
   title:failed?'Capítulo indisponível • Próximos horários':'Canal 20 • Próximos horários'};
 }
 return {day,pick,origin};
}

function clearBoard(){
 const node=document.getElementById('novelaBoard');
 if(node&&node.remove){clearInterval(node.repaint);node.remove()}
}
function showBoard(v,player,callback){
 snow.stop();
 player.stopVideo();
 const board=document.createElement('canvas');
 board.id='novelaBoard';board.width=960;board.height=540;
 board.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:3;background:#101714;pointer-events:none';
 document.getElementById('snow').parentNode.appendChild(board);
 const ctx=board.getContext('2d');
 const time=t=>new Date((t-10800)*1000).toISOString().slice(11,16);
 function text(str,x,y,font,color,w){
  ctx.fillStyle=color;ctx.font=font;ctx.fillText(str,x,y,w);
 }
 function render(){
  const now=Date.now()/1000;
  if(now>=v.until){clearBoard();callback();return}
  ctx.fillStyle='#101714';ctx.fillRect(0,0,960,540);
  const gold='#f1c78a',green='#91fc65',paper='#fff1d7';
  text('20   NOVELAS',46,67,'bold 38px monospace',green,500);
  text(time(now)+'   Brasília',657,65,'28px monospace',gold,260);
  text(v.title,46,118,'bold 30px sans-serif',paper,850);
  const rest=v.upcoming.slice(1,16),page=Math.floor(now/9)%Math.ceil(rest.length/5);
  const lines=[v.upcoming[0],...rest.slice(page*5,page*5+5)];
  lines.forEach((s,i)=>{
   const y=177+i*57;
   ctx.fillStyle=i?'#1b2722':'#f1c78a';ctx.fillRect(42,y-36,876,50);
   text(time(s.at),58,y,'bold 29px monospace',i?green:'#15221b',110);
   text((s.replay?'Reprise • ':'')+s.name,178,y,'28px sans-serif',i?paper:'#15221b',554);
   text('Cap. '+s.number,756,y,'25px monospace',i?gold:'#15221b',146);
  });
  text('A seguir em destaque   •   Horários previstos',46,517,'22px sans-serif',gold,840);
 }
 board.repaint=setInterval(render,1000);render();
}
