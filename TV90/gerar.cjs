const fs=require('fs');
const videos=require('./catalogo/videos.json');
const groups=require('./catalogo/canais.json');
const original=groups.map(([name,ids],i)=>{
 const rows=ids.map(id=>Array.isArray(id)?id:videos[id]);
 if(rows.some(v=>!v))throw Error(name);
 if(i!==4&&i!==13)return [name,[...new Set(rows.map(r=>r[0]))].map(id=>videos[id])];
 const cap=i===4?600:360,list=[];
 for(let r=0;r<4;r++)for(let [id,n,title] of rows){
  const parts=Math.ceil(n/cap);
  if(r>=parts)continue;
  const t=Math.floor(n*r/parts);
  list.push([id,Math.floor(n*(r+1)/parts)-t,title,t]);
 }
 return [name,list];
});
const order=[1,6,7,8,9,10,4,17,11,12,3,13,5,14,2,15,16,18,19,...groups.slice(19).map((_,i)=>20+i)];
const channels=order.map(n=>original[n-1]);
fs.writeFileSync('assets/order.json',JSON.stringify(order.slice(0,19).concat(20)));
fs.writeFileSync('assets/canais.json',JSON.stringify(channels));
fs.writeFileSync('assets/nomes.txt',['Minha programação',...channels.map(c=>c[0])].join('\n'));
const report=order.map(n=>groups[n-1]).map(([name,ids],i)=>{
 const uniq=[...new Set(ids.map(r=>Array.isArray(r)?r[0]:r))];
 return '## '+(i+1)+' · '+name+' ('+uniq.length+')\n\n'+uniq.map(id=>'- ['+videos[id][2].replace(/[\[\]]/g,'')+'](https://www.youtube.com/watch?v='+id+')').join('\n');
});
fs.writeFileSync('CANAIS.md','# TV Retrô LDZ · '+Object.keys(videos).length+' vídeos\n\n'+report.join('\n\n')+'\n\n## 0 · Minha programação\n\nMistura os canais selecionados em Minha grade.\n');

