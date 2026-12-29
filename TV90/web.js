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
function validCatalog(data){
 const names=new Set(['Minha programação']);
 const seconds=(v,min)=>Number.isInteger(v)&&v>=min&&v<=604800;
 if(!Array.isArray(data)||!data.length||data.length>99||!data.every(c=>{
  if(!Array.isArray(c)||c.length!==2||typeof c[0]!=='string'||!c[0].trim()||c[0].trim().length>48||names.has(c[0].trim()))return false;
  c[0]=c[0].trim();names.add(c[0]);
  return Array.isArray(c[1])&&c[1].length&&c[1].every(v=>Array.isArray(v)&&
   (v.length===3||v.length===4&&seconds(v[3],0))&&typeof v[0]==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(v[0])&&
   seconds(v[1],1)&&typeof v[2]==='string'&&v[2].trim());
 }))throw Error('Grade inválida');
 return data;
}
async function getCatalog(manual=false){
 const controller=new AbortController(),limit=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch('assets/canais.json?t='+Math.floor(Date.now()/60000),{cache:'no-store',signal:controller.signal});
  if(!response.ok)throw Error();
  const raw=await response.text();
  if(new Blob([raw]).size>1048576)throw Error();
  const data=validCatalog(JSON.parse(raw));
  storage.setItem('catalog8',JSON.stringify(data));return data;
 }catch(e){
  if(manual)throw e;
  return validCatalog(JSON.parse(storage.getItem('catalog8')));
 }finally{clearTimeout(limit)}
}
async function main(){
 let channels,customIndex,mix,schedule,signature;
 function apply(data){
  signature=JSON.stringify(data);
  const names=data.map(c=>c[0]);
  customIndex=0;
  names.splice(customIndex,0,'Minha programação');
  const map=i=>{
   if(!cfg.names)return i===19?0:i+1;
   const name=cfg.names[i],found=names.indexOf(name);
   return found<0&&['Novelas de IA','Retrô-bug - Novelas de IA'].includes(name)?names.indexOf('Fora de Época • Novelas de IA'):found;
  };
  cfg.ch=map(cfg.ch);
  if(cfg.ch<0||cfg.ch>=names.length)cfg.ch=0;
  cfg.picks=cfg.picks.map(map).filter(i=>i>=0&&i<names.length&&i!==customIndex);
  if(!cfg.picks.length)cfg.picks=[1];
  cfg.names=names;save();
  const guide=createGuide(data,cfg.picks);
  channels=guide.channels;mix=guide.mix;schedule=guide.scheduler(storage,cfg.zap);
 }
 apply(await getCatalog());
 let started=false,player,ready=false,on=false,paused=false,timer,errors=0,digits='',digitTimer;
 function station(){
  el('num').textContent='CH '+pad(cfg.ch);el('name').textContent=channels[cfg.ch][0];
  if(!on)statusLine('Toque em Ligar TV para assistir');
 }
 function tune(i,skip=false,next=false){clearBoard();started=false;
  clearTimeout(timer);if(i!==cfg.ch)errors=0;
  cfg.ch=(i+channels.length)%channels.length;save();station();
  if(!on||!ready)return;
  const v=schedule.enter(cfg.ch,Math.floor(Date.now()/1000),skip,next);
  paused=false;el('play').textContent='Pausar';statusLine(v.title);
  el('play').disabled=!!v.board;
  if(v.board){showBoard(v,player,()=>tune(cfg.ch));return}
  snow.start();loadProgram(player,v);
 }
 function power(){
  if(!ready){statusLine('Aguardando o YouTube…');return}
  on=!on;document.body.classList.toggle('on',on);
  el('video').hidden=!on;el('test').hidden=on;el('play').disabled=!on;
  if(on){errors=0;tune(cfg.ch);if(!el('novelaBoard'))player.playVideo()}
  else{clearBoard();clearTimeout(timer);snow.stop();player.stopVideo();station();if(document.body.classList.contains('cinema'))wide()}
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
  modal(custom?'Minha programação • CH '+customIndex:'Canais');
  const grid=add(body,'div');grid.className='grid';
  channels.forEach(([name],i)=>{if(custom&&i===customIndex)return;
   const b=custom?add(grid,'label'):button(grid,'',()=>{panel.close();tune(i)});
   if(custom){const check=add(b,'input');check.type='checkbox';check.value=i;check.checked=cfg.picks.includes(i)}
   if(i===cfg.ch)b.className='selected';
   add(b,'span',pad(i));b.append(name);
  });
  if(custom){
   const row=add(body,'div');row.className='row';
   button(row,'Voltar',menu);
   button(row,'Salvar e sintonizar',()=>{
    const picks=[...grid.querySelectorAll(':checked')].map(n=>Number(n.value));
    if(!picks.length){$('h2').textContent='Selecione pelo menos um canal';return}
    cfg.picks=picks;mix(picks);schedule.resetMix();panel.close();tune(customIndex)
   }).className='primary';
  }else button(body,'Personalizar canal '+customIndex,()=>list(true)).style.marginTop='12px';
 }
 function menu(){
  modal('TV Retrô LDZ');
  const banner=add(body,'img');banner.className='menu-banner';
  banner.src='assets/banner-pwa.jpg';banner.alt='TV Retrô LDZ em uma sala brasileira';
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
  const refresh=button(body,'Atualizar programação',async()=>{
   refresh.disabled=true;refresh.textContent='Consultando…';
   try{
    const data=await getCatalog(true);
    if(signature===JSON.stringify(data))refresh.textContent='Programação já atualizada';
    else{apply(data);panel.close();tune(cfg.ch)}
   }catch{refresh.textContent='Grade mantida • Tentar novamente'}
   finally{refresh.disabled=false}
  });
  add(body,'p','Use ↑ e ↓ para trocar de canal, 00 a '+(channels.length-1)+' para sintonizar, M para abrir o menu e F para tela cheia. O canal '+customIndex+' mistura seus favoritos. Com zapping ligado, voltar após um minuto troca o vídeo.');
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
   function go(){const n=Number(digits);digits='';if(n>=0&&n<channels.length)tune(n)}
   if(digits.length===2||Number(digits)*10>=channels.length)go();else digitTimer=setTimeout(go,1000);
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
   onStateChange:e=>{if(!on)return;if(e.data===0&&started){tune(cfg.ch,false,true);return}if(e.data===1){started=true;snow.stop();errors=0;el('play').textContent='Pausar'}if(e.data===2)el('play').textContent='Ao vivo'},
   onError:()=>{if(!on)return;started=false;clearTimeout(timer);statusLine('Vídeo indisponível. Sintonizando outro…');timer=setTimeout(()=>tune(cfg.ch,true),++errors>3?20000:2000)}
  }});
 };
 const api=add(document.head,'script');api.onerror=failure;api.src='https://www.youtube.com/iframe_api';setTimeout(failure,20000);
}
main().catch(()=>{statusLine('Erro ao carregar a grade.');el('start').disabled=false;el('start').textContent='Recarregar';el('start').onclick=()=>location.reload()});
