function makeSnow(screen){
 const ctx=screen.getContext('2d',{alpha:false}), frame=ctx.createImageData(192,108);
 const pixels=new Uint32Array(frame.data.buffer);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let tick,limit;
 function paint(){
  for(let i=0;i<pixels.length;i++){
   const gray=30+Math.floor(Math.random()*155);
   pixels[i]=0xff000000|gray*0x010101;
  }
  ctx.putImageData(frame,0,0);
 }
 function stop(){
  clearInterval(tick);clearTimeout(limit);screen.hidden=true;
 }
 function start(){
  stop();paint();screen.hidden=false;
  if(!reduce.matches)tick=setInterval(paint,80);
  limit=setTimeout(stop,12000);
 }
 window.addEventListener('pagehide',stop);
 return {start,stop};
}
const snow=makeSnow(document.getElementById('snow'));