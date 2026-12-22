const $ = id => document.getElementById(id);
const patterns = [
  [4,2,0,-5], [0,4,2,-5], [0,2,4,0],
  [4,0,2,-5], [-5,2,4,0]
];
const quarters = [[],[0],[1,2],[3,4,0],[1,2,3,4]];
let context, master, bellSample, active = [], lastSlot = '';
let playRequest = 0;
let audioLoaded = false;
let audioFailed = false;
const motionTimers = new Set();
let motionEnd;
let strikeNumber = 0;

function updateAudioStatus() {
  const enabled = $('auto').checked;
  const ready = audioLoaded && context?.state === 'running';
  const unlock = $('unlock');
  const unlockHadFocus = document.activeElement === unlock;
  unlock.hidden = !enabled || ready;
  if (unlock.hidden && unlockHadFocus) {
    $('controlsSummary').focus();
  }

  let status = 'Toque automático desativado';
  if (enabled) {
    status = 'Toque automático aguardando som';
    if (audioFailed) status = 'Áudio indisponível. Tente liberar o som novamente.';
    if (ready) status = 'Sinos a cada 15 minutos';
  }
  $('autoStatus').textContent = status;
}

async function audioReady() {
  if (!context) {
    context = new (window.AudioContext || window.webkitAudioContext)();
    master = context.createGain();
    master.gain.value = outputVolume();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 3;
    limiter.ratio.value = 12;
    master.connect(limiter);
    limiter.connect(context.destination);
    context.addEventListener('statechange', updateAudioStatus);
  }
  const resume = context.resume();
  if (!bellSample) {
    const bytes = Uint8Array.from(atob(bellRecording), char => char.charCodeAt(0));
    bellSample = context.decodeAudioData(bytes.buffer).catch(error => {
      bellSample = undefined;
      throw error;
    });
  }
  const [, recording] = await Promise.all([resume, bellSample]);
  audioLoaded = true;
  audioFailed = false;
  updateAudioStatus();
  return recording;
}

async function enableAudio() {
  try {
    await audioReady();
  } catch {
    audioFailed = true;
    updateAudioStatus();
  }
}

function outputVolume() {
  return Number($('volume').value) / 100;
}

function bell(buffer, at, semitones, level, maxTail) {
  const source = context.createBufferSource();
  const envelope = context.createGain();
  const rate = 2 ** (semitones / 12);
  const tail = Math.min(buffer.duration / rate, maxTail);
  source.buffer = buffer;
  source.playbackRate.value = rate;
  envelope.gain.setValueAtTime(level, at);
  envelope.gain.setValueAtTime(level, at + Math.max(0, tail - 0.55));
  envelope.gain.linearRampToValueAtTime(0, at + tail);
  source.connect(envelope);
  envelope.connect(master);
  active.push(source);
  source.onended = () => {
    source.disconnect();
    envelope.disconnect();
    if (!active.includes(source)) return;
    active = active.filter(voice => voice !== source);
    $('stop').disabled = active.length === 0;
  };
  source.start(at);
  source.stop(at + tail);
}

function stop() {
  playRequest++;
  for (const timer of motionTimers) clearTimeout(timer);
  motionTimers.clear();
  clearTimeout(motionEnd);
  $('bellMotion').hidden = true;
  for (const source of active) { try { source.stop(); } catch {} }
  active = [];
  $('stop').disabled = true;
}

function animateHourStrike(at) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const timer = setTimeout(() => {
    motionTimers.delete(timer);
    if (context.state !== 'running' || context.currentTime - at > 0.25) return;
    const motion = $('bellMotion');
    motion.src = 'sino-balancando.gif?batida=' + (++strikeNumber);
    motion.hidden = false;
    clearTimeout(motionEnd);
    motionEnd = setTimeout(() => { motion.hidden = true; }, 2170);
  }, Math.max(0, (at - context.currentTime) * 1000));
  motionTimers.add(timer);
}

async function play(q, hour = new Date().getHours()) {
  stop();
  const request = playRequest;
  $('stop').disabled = false;
  let recording;
  try {
    recording = await audioReady();
  } catch {
    if (request === playRequest) {
      $('stop').disabled = true;
      audioFailed = true;
      updateAudioStatus();
    }
    return;
  }
  if (request !== playRequest) return;
  const beat = 0.62;
  const melodyTranspose = 7;
  let t = context.currentTime + .06;
  for (const group of quarters[q]) {
    patterns[group].forEach((offset, i) => {
      bell(recording, t, melodyTranspose + offset, 0.32, 5.4);
      t += (i === 3 ? 3 : 1) * beat;
    });
  }
  if (q === 4) {
    t += .6;
    for (let i = 0; i < (hour % 12 || 12); i++) {
      bell(recording, t, 0, 0.88, 8);
      animateHourStrike(t);
      t += 2.45;
    }
  }
  $('stop').disabled = false;
}
function update() {
  const now = new Date();
  const localTime = now.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
  $('time').textContent = localTime;
  $('time').dateTime = localTime;
  updateHands(now);
  const slot = [now.getFullYear(),now.getMonth(),now.getDate(),now.getHours(),Math.floor(now.getMinutes()/15)].join('-');
  if (slot !== lastSlot) {
    const previous = lastSlot;
    lastSlot = slot;
    if (previous && $('auto').checked && audioLoaded && context?.state === 'running' && now.getMinutes()%15 === 0) {
      play(now.getMinutes() === 0 ? 4 : now.getMinutes()/15, now.getHours());
    }
  }
}
$('unlock').addEventListener('click', enableAudio);
$('controlsSummary').parentElement.addEventListener('keydown', event => {
  if (event.key === 'Escape' && event.currentTarget.open) {
    event.currentTarget.open = false;
    $('controlsSummary').focus();
  }
});
$('stop').addEventListener('click', stop);
document.querySelectorAll('[data-quarter]').forEach(b => b.addEventListener('click', () => play(Number(b.dataset.quarter))));
$('auto').addEventListener('change', () => {
  updateAudioStatus();
  if ($('auto').checked) enableAudio();
});
$('volume').addEventListener('input', () => {
  $('volValue').textContent = $('volume').value + '%';
  if (master) master.gain.setTargetAtTime(outputVolume(), context.currentTime, 0.025);
});
const ns = 'http://www.w3.org/2000/svg';
const marks = $('marks');
for (let i=0;i<60;i++) {
  const tick = document.createElementNS(ns,'line');
  const a=i*Math.PI/30, r=i%5===0?87:91;
  for (const [key,val] of Object.entries({x1:100+Math.sin(a)*r,y1:100-Math.cos(a)*r,x2:100+Math.sin(a)*94,y2:100-Math.cos(a)*94,stroke:'#4b3924','stroke-width':i%5===0?2.5:1})) tick.setAttribute(key,val);
  marks.appendChild(tick);
}
['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((n,i) => {
  const label=document.createElementNS(ns,'text'), a=i*Math.PI/6;
  for (const [k,v] of Object.entries({x:100+Math.sin(a)*72,y:100-Math.cos(a)*72,'text-anchor':'middle','dominant-baseline':'central','font-family':'Georgia,serif','font-size':19,fill:'#392b1c'})) label.setAttribute(k,v);
  label.textContent=n; marks.appendChild(label);
});
function updateHands(d) {
  const m=d.getMinutes()+d.getSeconds()/60;
  $('hourHand').setAttribute('transform','rotate('+((d.getHours()%12)*30+m/2)+' 100 100)');
  $('minuteHand').setAttribute('transform','rotate('+(m*6)+' 100 100)');
}
update();
setInterval(update,1000);
updateAudioStatus();
if ($('auto').checked) enableAudio();
