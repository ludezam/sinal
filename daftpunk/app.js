(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const controls = Object.fromEntries(["tempo", "wobble", "filter", "volume"].map(id => [id, $(id)]));
  const play = $("play"), stop = $("stop"), drop = $("drop"), status = $("status");
  const canvas = $("visual"), pen = canvas.getContext("2d");
  let audio, master, analyser, noise, runBus, timer, playing = false;
  let nextTime = 0, step = 0, dropPending = false, dropped = false;
  const notes = [41.2, 41.2, 49, 36.7, 41.2, 55, 49, 36.7];
  const beats = [
    { kick: [0, 6, 10], snare: [8], hat: [0, 2, 4, 6, 8, 10, 12, 14], bass: [0, 3, 6, 10, 12, 15] },
    { kick: [0, 7, 11, 14], snare: [8], hat: [0, 2, 4, 6, 8, 9, 10, 12, 14, 15], bass: [0, 2, 7, 10, 13] }
  ];
  function init() {
    if (audio) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Este navegador não suporta Web Audio.");
    audio = new AudioContextClass();
    master = audio.createGain();
    master.gain.value = Number(controls.volume.value) / 100;
    const compressor = audio.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 5;
    analyser = audio.createAnalyser();
    analyser.fftSize = 1024;
    master.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  function envelope(destination, time, peak, decay) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    gain.connect(destination);
    return gain;
  }
  function kick(time, destination) {
    const osc = audio.createOscillator();
    const gain = envelope(destination, time, 0.95, 0.38);
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(43, time + 0.10);
    osc.connect(gain);
    osc.start(time);
    osc.stop(time + 0.4);
  }
  function percussion(time, destination, hat) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hat ? 7500 : 1600;
    const gain = envelope(destination, time, hat ? 0.14 : 0.48, hat ? 0.075 : 0.22);
    source.connect(filter);
    filter.connect(gain);
    source.start(time);
    source.stop(time + (hat ? 0.08 : 0.23));
    if (!hat) {
      const tone = audio.createOscillator();
      tone.type = "triangle";
      tone.frequency.value = 185;
      tone.connect(envelope(destination, time, 0.19, 0.12));
      tone.start(time);
      tone.stop(time + 0.13);
    }
  }
  function bass(time, destination, frequency, length) {
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 7;
    const base = 110 + Number(controls.filter.value) * 9;
    const depth = Number(controls.wobble.value) / 100;
    filter.frequency.setValueAtTime(base, time);
    const lfo = audio.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 4 + depth * 12;
    const modulation = audio.createGain();
    modulation.gain.value = base * depth * 0.86;
    lfo.connect(modulation);
    modulation.connect(filter.frequency);
    const amp = audio.createGain();
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.exponentialRampToValueAtTime(0.26, time + 0.012);
    amp.gain.setValueAtTime(0.26, time + length * 0.68);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + length);
    filter.connect(amp);
    amp.connect(destination);
    for (const detune of [-9, 9]) {
      const osc = audio.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = frequency;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + length + 0.01);
    }
    lfo.start(time);
    lfo.stop(time + length + 0.01);
  }
  // Parallel formant filters give the pads a synthesized, vowel-like sound.
  const vowels = [
    [800, 1150, 2900], [500, 1900, 2600], [300, 2300, 3000],
    [500, 850, 2800], [350, 750, 2400]
  ];
  function robot(time, destination, index) {
    const length = 0.28 + (index % 3) * 0.09;
    const carrier = audio.createOscillator();
    carrier.type = "sawtooth";
    const pitch = [110, 123, 98, 147, 82, 165, 110, 73, 92, 196, 131, 220][index];
    carrier.frequency.setValueAtTime(pitch * 1.12, time);
    carrier.frequency.exponentialRampToValueAtTime(pitch, time + 0.07);
    const voice = envelope(destination, time, 0.42, length);
    const first = vowels[index % vowels.length];
    const last = vowels[(index + 1 + Math.floor(index / 5)) % vowels.length];
    for (let band = 0; band < 3; band++) {
      const formant = audio.createBiquadFilter();
      formant.type = "bandpass";
      formant.Q.value = 5 + band * 2;
      formant.frequency.setValueAtTime(first[band], time);
      formant.frequency.exponentialRampToValueAtTime(last[band], time + length * 0.75);
      const level = audio.createGain();
      level.gain.value = [1.8, 1.2, 0.65][band];
      carrier.connect(formant);
      formant.connect(level);
      level.connect(voice);
    }
    carrier.start(time);
    carrier.stop(time + length);
  }
  function schedule() {
    if (!playing) return;
    if (nextTime < audio.currentTime) nextTime = audio.currentTime + 0.03;
    while (nextTime < audio.currentTime + 0.10) {
      const position = step % 16;
      const measure = Math.floor(step / 16);
      if (position === 0 && dropPending) {
        dropped = !dropped;
        dropPending = false;
        updateDrop();
      }
      const pattern = beats[measure % 2];
      const duration = 60 / Number(controls.tempo.value) / 4;
      if (pattern.kick.includes(position)) kick(nextTime, runBus);
      if (pattern.snare.includes(position)) percussion(nextTime, runBus, false);
      if (pattern.hat.includes(position) && (!dropped || position % 4 === 0)) percussion(nextTime, runBus, true);
      if (pattern.bass.includes(position)) {
        const note = notes[(measure * 3 + position) % notes.length];
        bass(nextTime, runBus, note, duration * (dropped ? 1.75 : 1.35));
      }
      const displayBar = measure + 1;
      $("bar").textContent = "Compasso " + String(displayBar).padStart(2, "0");
      nextTime += duration;
      step++;
    }
  }
  function updateDrop() {
    drop.setAttribute("aria-pressed", String(dropPending || dropped));
    drop.textContent = dropPending ? "Drop na sequência" : dropped ? "Sair do drop" : "Preparar drop";
  }
  async function start() {
    try {
      init();
      await audio.resume();
      if (playing) return;
      runBus = audio.createGain();
      runBus.connect(master);
      playing = true;
      nextTime = audio.currentTime + 0.05;
      play.textContent = "Ⅱ Pausar";
      stop.disabled = false;
      $("signal").textContent = "Sinal ativo";
      status.textContent = "Reproduzindo.";
      schedule();
      timer = setInterval(schedule, 25);
    } catch (error) {
      status.textContent = error.message || "Não foi possível iniciar o áudio.";
    }
  }
  function halt() {
    playing = false;
    clearInterval(timer);
    if (runBus) {
      runBus.disconnect();
      runBus = null;
    }
    play.textContent = "▶ Tocar";
    $("signal").textContent = "Sinal em espera";
  }
  play.addEventListener("click", () => {
    if (playing) {
      halt();
      status.textContent = "Reprodução pausada.";
    } else start();
  });
  stop.addEventListener("click", () => {
    halt();
    step = 0;
    dropped = dropPending = false;
    updateDrop();
    stop.disabled = true;
    $("bar").textContent = "Compasso 01";
    status.textContent = "Reprodução parada.";
  });
  drop.addEventListener("click", () => {
    if (!playing) {
      status.textContent = "Inicie a reprodução para preparar o drop.";
      return;
    }
    dropPending = !dropPending;
    updateDrop();
    status.textContent = dropPending ? "Mudança no próximo compasso." : "Drop cancelado.";
  });
  async function pad(index) {
    try {
      init();
      await audio.resume();
      const time = audio.currentTime + 0.01;
      if (index === 0) kick(time, master);
      if (index === 1) percussion(time, master, false);
      if (index === 2) percussion(time, master, true);
      if (index === 3) bass(time, master, 41.2, 0.45);
      if (index >= 4 && index < 16) robot(time, master, index - 4);
      const button = document.querySelector('[data-pad="' + index + '"]');
      button.classList.add("active");
      clearTimeout(button._flash);
      button._flash = setTimeout(() => button.classList.remove("active"), 130);
    } catch (error) {
      status.textContent = error.message || "Não foi possível tocar o pad.";
    }
  }
  document.querySelectorAll("[data-pad]").forEach(button =>
    button.addEventListener("click", () => pad(Number(button.dataset.pad))));
  document.addEventListener("keydown", event => {
    if (event.repeat || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return;
    const index = "1234qwerasdfzxcv".indexOf(event.key.toLowerCase());
    if (event.key.length === 1 && index >= 0) {
      event.preventDefault();
      pad(index);
    } else if (event.code === "Space" && !/BUTTON|A/.test(event.target.tagName)) {
      event.preventDefault();
      play.click();
    }
  });
  Object.entries(controls).forEach(([id, input]) => {
    const update = () => {
      $(id + "Value").textContent = input.value + (id === "tempo" ? " BPM" : "%");
      if (id === "volume" && master) master.gain.setTargetAtTime(Number(input.value) / 100, audio.currentTime, 0.025);
    };
    input.addEventListener("input", update);
    update();
  });
  const samples = new Uint8Array(1024);
  function draw() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * ratio), height = Math.round(rect.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    if (width && height) {
      pen.clearRect(0, 0, width, height);
      pen.strokeStyle = "#38252b";
      pen.lineWidth = ratio;
      pen.beginPath();
      for (let x = 0; x < width; x += 24 * ratio) {
        pen.moveTo(x, 0); pen.lineTo(x, height);
      }
      for (let y = 0; y < height; y += 24 * ratio) {
        pen.moveTo(0, y); pen.lineTo(width, y);
      }
      pen.stroke();
      if (analyser) analyser.getByteTimeDomainData(samples);
      pen.beginPath();
      for (let x = 0; x < width; x += 2 * ratio) {
        const sample = analyser ? (samples[Math.floor(x / width * samples.length)] - 128) / 128 : 0;
        const y = height / 2 - sample * height * 0.42;
        if (x === 0) pen.moveTo(x, y); else pen.lineTo(x, y);
      }
      pen.strokeStyle = "#ffc66b";
      pen.lineWidth = 2 * ratio;
      pen.shadowColor = "#ff873c";
      pen.shadowBlur = 10 * ratio;
      pen.stroke();
      pen.shadowBlur = 0;
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
