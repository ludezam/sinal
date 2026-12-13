'use strict';
const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
const memory=new Map();
const storage={getItem(k){try{return localStorage.getItem('ldz-'+k)}catch{return memory.get(k)}},
setItem(k,v){memory.set(k,v);try{localStorage.setItem('ldz-'+k,v)}catch{}}};
const cfg={model:0,ch:0,clock:true,room:true,zap:true,picks:[0,2,4,8,10,11,16]};
try{Object.assign(cfg,JSON.parse(storage.getItem('prefs')))}catch{}
const save=()=>storage.setItem('prefs',JSON.stringify(cfg));
const pad=n=>String(n).padStart(2,'0');
const models=['1980','1990','2000','2020'];
const shell=[[48,9,1350,893,28],[205,7,1228,896,62],[137,10,1306,895,38],[9,36,1368,834,7]];
const panes=[[175,91,1082,803,67],[285,65,1155,741,75],[262,74,1181,776,27],[20,48,1358,801,0]];
const feet=[[114,197,1194,1275,926],[260,343,1090,1173,926],[179,312,1127,1258,917]];
function draw(){
 const i=cfg.model,img=new Image(),canvas=$('canvas'),ctx=canvas.getContext('2d');
 document.body.classList.toggle('black',!cfg.room);
 img.onload=()=>{
  if(cfg.model!==i)return;
  const [l,t,r,b,rad]=shell[i],s=cfg.room?.868:.965;
  const x=(cfg.room?869:836)-(l+r)*s/2,y=cfg.room?830-(i===3?906:920)*s:16;
  ctx.clearRect(0,0,1672,941);ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.save();ctx.translate((l+r)/2,i===3?904:914);ctx.scale((r-l)*.55,28);
  const shadow=ctx.createRadialGradient(0,0,0,0,0,1);shadow.addColorStop(0,'#170900da');shadow.addColorStop(1,'#17090000');ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
  ctx.beginPath();ctx.roundRect(l,t,r-l,b-t,rad);
  if(i===3){
   for(const [a,c,d,e] of [[150,188,142,108],[1184,1221,1264,1235]]){
    ctx.moveTo(a,830);ctx.lineTo(c,830);ctx.lineTo(d,906);ctx.lineTo(e,906);ctx.closePath()
   }
  }else for(const j of [0,2])ctx.roundRect(feet[i][j],b-18,feet[i][j+1]-feet[i][j],feet[i][4]-b+18,10);
  ctx.clip();ctx.drawImage(img,0,0,1672,941);
  const [a,c,d,e,z]=panes[i];
  ctx.fillStyle='black';ctx.beginPath();ctx.roundRect(a-3,c-3,d-a+6,e-c+6,z);ctx.fill();ctx.restore();
  Object.assign(el('glass').style,{left:(x+a*s)/16.72+'%',top:(y+c*s)/9.41+'%',width:(d-a)*s/16.72+'%',height:(e-c)*s/9.41+'%',borderRadius:z*100/(d-a)+'% / '+z*100/(e-c)+'%'});
 };
 img.src='assets/'+models[i]+'.png';
}
draw();
function clock(){$('time').hidden=!cfg.clock;$('time').textContent=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
clock();setInterval(clock,1000);
const statusLine=t=>el('program').textContent=t;
const panel=el('panel'),body=el('body');
el('close').onclick=()=>panel.close();
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()};
function modal(title){body.replaceChildren();$('h2').textContent=title;if(!panel.open)panel.showModal();panel.scrollTop=0}
function add(parent,tag,text=''){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
function button(parent,label,fn){const b=add(parent,'button',label);b.onclick=fn;return b}
async function main(){
 const response=await fetch('assets/canais.json');
 if(!response.ok)throw Error('grade');
 const channels=await response.json();
function mix(picks){
 const rows=[],seen=new Set();
 for(let r=0;r<10;r++)for(const i of picks){
  const v=channels[i][1][r];
  if(v&&!seen.has(v[0])){rows.push(v);seen.add(v[0])}
 }
 channels[19]=['Minha programação',rows];
}
mix(cfg.picks);
function slot(i,seconds){
 const list=channels[i][1],period=list.reduce((sum,row)=>sum+row[1],0);
 let t=((seconds%period)+period)%period;
 for(const [id,len,title,offset=0] of list){
  if(t<len)return {id,start:offset+t,title,left:len-t};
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
 let states={},active=-1;
 try{states=JSON.parse(storage.getItem('grade6')||'{}')}catch(e){}
 function save(){try{storage.setItem('grade6',JSON.stringify(states))}catch(e){}}
 function state(i){return states[i]||(states[i]={shift:0,recent:[]})}
 function current(i,t){return slot(i,t+(enabled?state(i).shift:0))}
 function enter(i,t,skip=false){
  if(active!==i&&active>=0){
   const last=state(active);last.exit=t;
   const v=current(active,t);
   last.last=identity(active,[v.id,0,v.title]);
  }
  const s=state(i),list=channels[i][1];
  if(skip || (enabled&&active!==i&&s.exit!=null&&t-s.exit>=60)){
   const v=current(i,t);
   const avoid=skip?identity(i,[v.id,0,v.title]):s.last;
   let pool=list.filter(r=>identity(i,r)!==avoid);
   const unseen=pool.filter(r=>!s.recent.includes(identity(i,r)));
   if(unseen.length)pool=unseen;
   if(pool.length){
    const pick=pool[Math.floor(Math.random()*pool.length)];
    let pos=0;
    for(const row of list){if(row===pick)break;pos+=row[1]}
    const start=skip?0:Math.floor(Math.random()*Math.min(100,pick[1]*.33));
    if(enabled)s.shift=pos+start-t;
    else return {id:pick[0],title:pick[2],start:pick[3]||0,left:Math.min(v.left,pick[1])};
   }
  }
  active=i;s.exit=null;
  const v=current(i,t),id=identity(i,[v.id,0,v.title]);
  s.recent=[id,...s.recent.filter(x=>x!==id)].slice(0,Math.min(12,new Set(list.map(r=>identity(i,r))).size-1));
  save();return v;
 }
 return {enter,setEnabled(value){enabled=value;states={};save()},resetMix(){delete states[19];save()}};
}


 const schedule=scheduler(storage,cfg.zap);
 let player,ready=false,on=false,paused=false,timer,errors=0,digits='',digitTimer;
 function station(){
  el('num').textContent='CH '+pad(cfg.ch+1);el('name').textContent=channels[cfg.ch][0];
  if(!on)statusLine('Toque em Ligar TV para assistir');
 }
 function tune(i,skip=false){
  clearTimeout(timer);if(i!==cfg.ch)errors=0;
  cfg.ch=(i+20)%20;save();station();
  if(!on||!ready)return;
  const v=schedule.enter(cfg.ch,Math.floor(Date.now()/1000),skip);
  paused=false;el('play').textContent='Pausar';statusLine(v.title);
  snow.start();player.loadVideoById({videoId:v.id,startSeconds:v.start});
  timer=setTimeout(()=>tune(cfg.ch),v.left*1000+100);
 }
 function power(){
  if(!ready){statusLine('Aguardando o YouTube…');return}
  on=!on;document.body.classList.toggle('on',on);
  el('video').hidden=!on;el('test').hidden=on;el('play').disabled=!on;
  if(on){errors=0;tune(cfg.ch);player.playVideo()}
  else{clearTimeout(timer);snow.stop();player.stopVideo();station();if(document.body.classList.contains('cinema'))wide()}
 }
 function play(){
  if(!on)return;
  if(player.getPlayerState()===1){snow.stop();paused=true;clearTimeout(timer);player.pauseVideo();el('play').textContent='Ao vivo'}
  else if(paused)tune(cfg.ch);else player.playVideo()
 }
 function wide(){
  const enabled=document.body.classList.toggle('cinema');el('wide').textContent=enabled?'Voltar':'Tela cheia';
  if(enabled&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});
  if(!enabled&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 }
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){document.body.classList.remove('cinema');el('wide').textContent='Tela cheia'}});
 function list(custom=false){
  modal(custom?'Minha programação • CH 20':'Canais');
  const grid=add(body,'div');grid.className='grid';
  channels.slice(0,custom?19:20).forEach(([name],i)=>{
   const b=custom?add(grid,'label'):button(grid,'',()=>{panel.close();tune(i)});
   if(custom){const check=add(b,'input');check.type='checkbox';check.value=i;check.checked=cfg.picks.includes(i)}
   if(i===cfg.ch)b.className='selected';
   add(b,'span',pad(i+1));b.append(name);
  });
  if(custom){
   const row=add(body,'div');row.className='row';
   button(row,'Voltar',menu);
   button(row,'Salvar e sintonizar',()=>{
    const picks=[...grid.querySelectorAll(':checked')].map(n=>Number(n.value));
    if(!picks.length){$('h2').textContent='Selecione pelo menos um canal';return}
    cfg.picks=picks;mix(picks);schedule.resetMix();panel.close();tune(19)
   }).className='primary';
  }else button(body,'Personalizar canal 20',()=>list(true)).style.marginTop='12px';
 }
 function menu(){
  modal('TV Retrô LDZ');
  function option(label,key,values,apply){
   const row=add(body,'label',label);row.className='row';
   const sel=add(row,'select');values.forEach((v,i)=>sel.add(new Option(v,i)));
   sel.selectedIndex=Number(cfg[key]);
   sel.onchange=()=>{cfg[key]=key==='model'?sel.selectedIndex:!!sel.selectedIndex;save();apply()};
  }
  option('Aparelho','model',['1980 • Madeira','1990 • Grafite','2000 • Prata','2020+ • Titânio'],draw);
  option('Ambiente','room',['Preto','Interior'],draw);
  option('Relógio','clock',['Desligado','Ligado'],clock);
  option('Zapping inteligente','zap',['Desligado','60 segundos'],()=>{schedule.setEnabled(cfg.zap);tune(cfg.ch)});
  button(body,'Minha programação',()=>list(true));
  add(body,'p','Use ↑ e ↓ para trocar de canal, 01 a 20 para sintonizar, M para abrir o menu e F para tela cheia. O canal 20 mistura seus favoritos. Com zapping ligado, voltar após um minuto troca o vídeo.');
  const row=add(body,'div');row.className='row';
  for(const [label,url] of [['APK para TV','TV90.apk'],['APK para celular','TV-Retro-LDZ-Celular.apk'],['Projeto no GitHub','https://github.com/ludezam/sinal/tree/main/TV90']]){
   const link=add(row,'a',label);link.href=url;
  }
 }
 station();
 el('power').onclick=el('start').onclick=power;el('play').onclick=play;
 el('prev').onclick=()=>tune(cfg.ch-1);el('next').onclick=()=>tune(cfg.ch+1);
 el('menu').onclick=menu;el('list').onclick=()=>list();el('wide').onclick=wide;
 document.addEventListener('keydown',e=>{
  if(panel.open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(/^\d$/.test(e.key)){
   digits+=e.key;clearTimeout(digitTimer);
   function go(){const n=Number(digits);digits='';if(n>=1&&n<=20)tune(n-1)}
   if(digits.length===2||Number(digits)>2)go();else digitTimer=setTimeout(go,1000);
   return;
  }
  const action={arrowup:()=>tune(cfg.ch+1),arrowdown:()=>tune(cfg.ch-1),c:()=>list(),m:menu,f:wide,p:power,escape:()=>{if(document.body.classList.contains('cinema'))wide()}}[e.key.toLowerCase()];
  if(action){e.preventDefault();action()}
 });
 let gesture;
 el('room').addEventListener('touchstart',e=>{gesture=e.touches[0]},{passive:true});
 el('room').addEventListener('touchend',e=>{if(!gesture)return;const t=e.changedTouches[0],dy=t.clientY-gesture.clientY;if(Math.abs(dy)>55&&Math.abs(dy)>Math.abs(t.clientX-gesture.clientX))tune(cfg.ch+(dy<0?1:-1));gesture=null});
 function failure(){if(!ready){statusLine('Não foi possível conectar ao YouTube.');el('start').disabled=false;el('start').textContent='Tentar novamente';el('start').onclick=()=>location.reload()}}
 window.onYouTubeIframeAPIReady=()=>{
  player=new YT.Player('player',{width:'100%',height:'100%',playerVars:{origin:location.origin,playsinline:1,rel:0,controls:1},events:{
   onReady:()=>{ready=true;el('start').disabled=false;el('start').textContent='⏻  Ligar TV';el('start').onclick=power;station()},
   onAutoplayBlocked:()=>{snow.stop();statusLine('Pressione reproduzir no vídeo');el('play').textContent='Assistir'},
   onStateChange:e=>{if(!on)return;if(e.data===1){snow.stop();errors=0;el('play').textContent='Pausar'}if(e.data===2)el('play').textContent='Ao vivo'},
   onError:()=>{if(!on)return;clearTimeout(timer);statusLine('Vídeo indisponível. Sintonizando outro…');timer=setTimeout(()=>tune(cfg.ch,true),++errors>3?20000:2000)}
  }});
 };
 const api=add(document.head,'script');api.onerror=failure;api.src='https://www.youtube.com/iframe_api';setTimeout(failure,20000);
}
main().catch(()=>{statusLine('Erro ao carregar a grade.');el('start').disabled=false;el('start').textContent='Recarregar';el('start').onclick=()=>location.reload()});
