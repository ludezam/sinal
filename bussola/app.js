'use strict'
const $ = id => document.getElementById(id)
const {wrap,delta,read,filter} = Compass
const degrees = n => wrap(Math.round(n)) + '°'
const rose = $('rose')
for (let a=0; a<360; a+=5) {
  const major = a%45===0
  const color = a===0 ? 'var(--accent)' : major ? 'currentColor' : 'var(--muted)'
  rose.insertAdjacentHTML('beforeend', `<g transform="rotate(${a})">
    <path d="M0 -158v${major?18:a%15===0?12:6}" stroke="${color}" stroke-width="${major?3:1.2}"/>
    ${major ? '<text y="-124" style="fill:'+color+'">'+['N','NE','L','SE','S','SO','O','NO'][a/45]+'</text>':''}
    </g>`)
}

let active=false, heading=null, target=null, timer, smoothAngle, source, wake
function showTarget() {
  $('target').hidden = target===null
  $('lock').textContent = target===null ? 'Fixar rumo' : 'Liberar rumo'
  if (target===null || heading===null) return
  const d = Math.round(delta(heading,target))
  $('target').textContent = 'Rumo '+degrees(target)+' · '+(Math.abs(d)<=2 ? 'Alinhado' :
    'Gire '+Math.abs(d)+'° à '+(d>0?'direita':'esquerda'))
}
$('lock').onclick = () => {
  target = target===null ? heading : null
  showTarget()
}
async function updateWake() {
  const wanted = () => active && $('awake').checked && !document.hidden
  $('wakeMessage').textContent = ''
  if (!wanted()) {
    const old = wake
    wake = null
    await old?.release().catch(()=>{})
  } else if (!wake) {
    try {
      const handle = await navigator.wakeLock.request('screen')
      if (!wanted() || wake) return handle.release()
      wake = handle
      handle.onrelease = () => { if (wake===handle) wake=null }
    } catch {
      $('wakeMessage').textContent = 'Não foi possível manter a tela ligada.'
    }
  }
}
const events = ['deviceorientationabsolute','deviceorientation']
function stop(message) {
  active=false
  clearTimeout(timer)
  events.forEach(type=>window.removeEventListener(type,onReading))
  heading=target=source=null
  $('start').textContent='Ativar bússola'
  $('lock').disabled=true
  $('degrees').textContent='—°'
  $('direction').textContent='Sem leitura'
  $('quality').textContent=''
  $('status').textContent=message
  rose.removeAttribute('transform')
  showTarget()
  updateWake()
}
function waitForReading() {
  timer=setTimeout(()=>stop('Sem direção absoluta. Confira as permissões de movimento e se o aparelho tem bússola.'),6000)
}
function onReading(e) {
  const value=read(e,screen.orientation?.angle ?? window.orientation ?? 0)
  if (value===null || (source && source!==e.type)) return
  source=e.type
  clearTimeout(timer)
  heading=smoothAngle(value,performance.now(),$('smooth').checked)
  $('lock').disabled=false
  rose.setAttribute('transform','rotate('+(-heading)+')')
  $('degrees').textContent=degrees(heading)
  $('direction').textContent=Compass.name(Math.round(heading))
  const tilted=Math.abs(e.beta)>25 || Math.abs(e.gamma)>25
  const message=tilted?'Inclinação alta. Deixe o aparelho plano.':'Bússola ativa · Mantenha a tela para cima.'
  if ($('status').textContent!==message) $('status').textContent=message
  const err=e.webkitCompassAccuracy
  $('quality').textContent=!Number.isFinite(err)?'Precisão não informada pelo sensor':
    err<0 || err>20?'Precisão baixa · Tente calibrar':'Precisão estimada ±'+Math.round(err)+'°'
  showTarget()
}
$('start').onclick=async () => {
  if (active) return stop('Bússola desativada.')
  if (!isSecureContext) return stop('Abra a página por HTTPS para usar os sensores.')
  if (!window.DeviceOrientationEvent) return stop('Este navegador não oferece acesso à orientação.')
  $('start').disabled=true
  try {
    if (DeviceOrientationEvent.requestPermission &&
        await DeviceOrientationEvent.requestPermission(true)!=='granted')
      return stop('Permissão negada. Libere o acesso a movimento nas configurações do navegador.')
    active=true
    smoothAngle=filter()
    $('start').textContent='Desativar'
    $('status').textContent='Aguardando o sensor…'
    events.forEach(type=>window.addEventListener(type,onReading))
    waitForReading()
    updateWake()
  } catch {
    stop('Falha ao acessar os sensores. Confira as permissões e tente novamente.')
  } finally {
    $('start').disabled=false
  }
}
document.addEventListener('visibilitychange',()=>{
  updateWake()
  if (!active) return
  clearTimeout(timer)
  if (!document.hidden) {
    source=heading=null
    $('degrees').textContent='—°'
    $('direction').textContent='Aguardando o sensor…'
    $('status').textContent=$('quality').textContent=$('target').textContent=''
    $('lock').disabled=true
    smoothAngle=filter()
    waitForReading()
  }
})
window.addEventListener('pagehide',()=>stop('Bússola desativada.'))

let watch=null
function stopGPS(message) {
  if (watch!==null) navigator.geolocation.clearWatch(watch)
  watch=null
  $('gps').textContent='Usar GPS'
  $('position').textContent=message
}
$('gps').onclick=()=>{
  if (watch!==null) return stopGPS('GPS desligado.')
  if (!navigator.geolocation) return stopGPS('Localização indisponível.')
  $('position').textContent='Localizando…'
  $('gps').textContent='Desligar GPS'
  watch=navigator.geolocation.watchPosition(({coords:c})=>{
    $('position').textContent=`Lat ${c.latitude.toFixed(5)}° · Lon ${c.longitude.toFixed(5)}° (±${Math.round(c.accuracy)} m) · Altitude ${c.altitude===null?'indisponível':Math.round(c.altitude)+' m'}`
  },e=>stopGPS(e.code===1?'Acesso à localização negado.':'Sem sinal de localização. Tente novamente.'),
  {enableHighAccuracy:true,timeout:20000})
}
window.addEventListener('pagehide',()=>stopGPS('GPS desligado.'))
$('settings').onclick=()=>$('panel').showModal()
$('close').onclick=()=>$('panel').close()
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async ()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { $('full').hidden=true }
}
document.addEventListener('fullscreenchange',()=>{
  $('full').ariaLabel=document.fullscreenElement?'Sair da tela cheia':'Tela cheia'
})
$('awake').disabled=!navigator.wakeLock
for (const id of ['theme','smooth','awake']) {
  const el=$(id)
  const prop=id==='theme'?'value':'checked'
  try {
    const saved=localStorage.getItem('bussola:'+id)
    if (saved!==null) el[prop]=JSON.parse(saved)
  } catch {}
  el.onchange=()=>{
    document.documentElement.dataset.theme=$('theme').value
    try {localStorage.setItem('bussola:'+id,JSON.stringify(el[prop]))} catch {}
    updateWake()
  }
}
document.documentElement.dataset.theme=$('theme').value

window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  $('install').hidden=false
  $('install').onclick=()=>{
    event.prompt()
    $('install').hidden=true
  }
})
async function offline() {
  try {
    await navigator.serviceWorker.register('./bussola-sw.js',{scope:'./bussola.html'})
    await navigator.serviceWorker.ready
    $('offline').textContent='Bússola disponível offline.'
  } catch { $('offline').textContent='Acesso offline indisponível neste navegador.' }
}
offline()
