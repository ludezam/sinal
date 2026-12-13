const fs=require('fs');
const videos=require('./catalogo/videos.json');
const groups=require('./catalogo/canais.json');
const original=groups.map(([name,ids],i)=>{
 const rows=ids.map(id=>Array.isArray(id)?id:videos[id]);
 if(rows.some(v=>!v))throw Error(name);
 if(i===1)return [name,rows];
 // Alternate long compilations in rounds. A short remainder is merged into an equal-sized part.
 const cap=[720,900,1200,720,600,900,720,720,900,900,600,720,600,360,600,600,720,420,420][i];
 const list=[];
 for(let r=0;r<4;r++)for(let [id,n,title] of rows){
  const parts=Math.ceil(n/cap);
  if(r>=parts)continue;
  const t=Math.floor(n*r/parts);
  list.push([id,Math.floor(n*(r+1)/parts)-t,title,t]);
 }
 return [name,list];
});
const order=[1,6,7,8,9,10,4,17,11,12,3,13,5,14,2,15,16,18,19];
const channels=order.map(n=>original[n-1]);
fs.writeFileSync('assets/order.json',JSON.stringify(order.concat(20)));
fs.writeFileSync('assets/canais.json',JSON.stringify(channels));
fs.writeFileSync('assets/nomes.txt',channels.map(c=>c[0]).concat('Minha programação').join('\n'));
const report=order.map(n=>groups[n-1]).map(([name,ids],i)=>{
 const uniq=[...new Set(ids.map(r=>Array.isArray(r)?r[0]:r))];
 return '## '+(i+1)+' · '+name+' ('+uniq.length+')\n\n'+uniq.map(id=>'- ['+videos[id][2].replace(/[\[\]]/g,'')+'](https://www.youtube.com/watch?v='+id+')').join('\n');
});
fs.writeFileSync('CANAIS.md','# TV Retrô LDZ · '+Object.keys(videos).length+' vídeos\n\n'+report.join('\n\n')+'\n\n## 20 · Minha programação\n\nMistura os canais selecionados em Minha grade.\n');

