const {test}=require('node:test')
const assert=require('node:assert/strict')
const {wrap,delta,read,filter,name}=require('./heading')

test('passa pelo norte nos dois sentidos sem inverter a direção',()=>{
  for(const sequence of [[359,1],[358,359,0,1,2],[2,1,0,359,358]]) {
    const next=filter()
    sequence.forEach((a,i)=>assert.ok(Math.abs(delta(0,next(a,i*16,true)))<=2))
  }
  const next=filter()
  assert.equal(next(359,0,false),359)
  assert.equal(next(1,10,false),361)
})
test('aceita giros grandes e converge sem travar',()=>{
  const next=filter()
  next(0,0,true)
  for(let i=1;i<=40;i++) next(90,i*16,true)
  assert.equal(Math.round(next(90,660,true)),90)
  assert.equal(wrap(next(270,700,false)),270)
})
test('rejeita rotação relativa e dados ausentes',()=>{
  assert.equal(read({alpha:45,absolute:false},0),null)
  assert.equal(read({alpha:null,absolute:true},0),null)
  assert.equal(read({webkitCompassHeading:-1},0),null)
})
test('interpreta orientação absoluta, Safari e rotação da tela',()=>{
  assert.equal(read({alpha:270,absolute:true},0),90)
  assert.equal(read({alpha:270,type:'deviceorientationabsolute'},90),180)
  assert.equal(read({webkitCompassHeading:10},-90),280)
})
test('rumo mais curto e nomes em português',()=>{
  assert.equal(delta(350,10),20)
  assert.equal(delta(10,350),-20)
  assert.equal(name(359),'Norte')
  assert.equal(name(270),'Oeste')
})
