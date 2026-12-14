const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync('assets/'+f,'utf8');
const code=read('player.html').split('<script>')[1].split('</script>')[0]
 .replace('/*SNOW*/',()=>read('snow.js')).replace('/*GRADE*/',()=>read('grade.js'))
 .replace('/*CATALOG*/',()=>read('canais.json')).replace('/*PICKS*/','[0,2]')
 .replace('/*ZAP*/','true').replace('/*CHANNEL*/','0');
let events,loads=0,frames=0;
const screen={hidden:true,getContext:()=>({createImageData:()=>({data:new Uint8ClampedArray(192*108*4)}),putImageData(){frames++}})};
const ctx=vm.createContext({location:{origin:'https://br.ldz.tvretro'},document:{getElementById:()=>screen},
 window:{addEventListener(){},localStorage:{getItem(){},setItem(){}}},
 matchMedia:()=>({matches:false}),setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},
 YT:{Player:function(id,options){events=options.events;this.loadVideoById=()=>loads++;this.setOption=()=>{}}}});
vm.runInContext(code,ctx);
assert(!screen.hidden&&frames>0);
ctx.onYouTubeIframeAPIReady();events.onReady();
assert.equal(loads,1);
events.onStateChange({data:1});assert(screen.hidden);
ctx.tune(1);assert(!screen.hidden);
events.onStateChange({data:3});assert(!screen.hidden);
events.onStateChange({data:1});assert(screen.hidden);
events.onStateChange({data:3});assert.equal(loads,2);
events.onStateChange({data:1});assert.equal(loads,2);
events.onStateChange({data:0});assert(!screen.hidden);
events.onStateChange({data:0});assert.equal(loads,3);
events.onAutoplayBlocked();assert(screen.hidden);
assert.equal(loads,3);
console.log('OK • chuvisco inicial, troca de canal, próximo vídeo e autoplay bloqueado');
