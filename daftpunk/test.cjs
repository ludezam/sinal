const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const read = name => fs.readFileSync(path.join(__dirname, name), "utf8");

function setup() {
  const events = {};
  function element(id, value = "") {
    const listeners = {};
    return {
      id, value, textContent: "", dataset: {}, disabled: false,
      classList: { add() {}, remove() {} },
      addEventListener(name, fn) { listeners[name] = fn; },
      setAttribute(name, value) { this[name] = value; },
      click() { return listeners.click?.(); },
      input() { listeners.input?.(); }
    };
  }
  const ids = ["play", "stop", "drop", "demo", "status", "visual", "signal", "bar",
    "tempo", "wobble", "filter", "volume", "tempoValue", "wobbleValue", "filterValue", "volumeValue"];
  const elements = Object.fromEntries(ids.map(id => [id, element(id)]));
  Object.assign(elements.tempo, { value: "140" });
  Object.assign(elements.wobble, { value: "50" });
  Object.assign(elements.filter, { value: "65" });
  Object.assign(elements.volume, { value: "55" });
  const pads = Array.from({ length: 16 }, (_, i) => {
    const pad = element("pad" + i);
    pad.dataset.pad = String(i);
    return pad;
  });
  const param = () => ({
    value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {},
    setTargetAtTime() {}
  });
  let sources = 0, tick, context;
  function node() {
    return {
      gain: param(), frequency: param(), detune: param(), Q: param(),
      threshold: param(), ratio: param(),
      connect() {}, disconnect() {}, start() { sources++; }, stop() {}
    };
  }
  class AudioContext {
    constructor() { context = this; this.currentTime = 0; this.sampleRate = 100; this.destination = node(); }
    async resume() {}
    createGain() { return node(); }
    createOscillator() { return node(); }
    createBiquadFilter() { return node(); }
    createDynamicsCompressor() { return node(); }
    createAnalyser() { return node(); }
    createBufferSource() { return node(); }
    createBuffer() { return { getChannelData: () => new Float32Array(100) }; }
  }
  elements.visual.getContext = () => ({});
  const document = {
    getElementById: id => elements[id],
    querySelectorAll: () => pads,
    querySelector: selector => pads[Number(selector.match(/\d+/)[0])],
    addEventListener: (name, fn) => { events[name] = fn; }
  };
  vm.runInNewContext(read("app.js"), {
    document, window: { AudioContext }, Float32Array, Uint8Array, Math,
    requestAnimationFrame() {}, setTimeout: () => 1, clearTimeout() {},
    setInterval: fn => { tick = fn; return 1; }, clearInterval: () => { tick = null; }
  });
  return { elements, pads, events, sources: () => sources, advance: () => { context.currentTime += 0.08; tick?.(); } };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test("a inicial aponta para a página e os 16 pads têm teclas", () => {
  assert.match(read("../index.html"), /href="daftpunk\/index\.html"/);
  assert.equal((read("index.html").match(/data-pad="/g) || []).length, 16);
});

test("transporte, drop, pads e volume respondem", async () => {
  const t = setup();
  t.elements.play.click();
  await flush();
  assert.equal(t.elements.status.textContent, "Reproduzindo.");
  assert.ok(t.sources() > 0);
  t.elements.drop.click();
  for (let i = 0; i < 30; i++) t.advance();
  assert.equal(t.elements.drop.textContent, "Sair do drop");
  t.elements.stop.click();
  assert.equal(t.elements.stop.disabled, true);
  assert.equal(t.elements.drop.textContent, "Preparar drop");
  const before = t.sources();
  for (const pad of t.pads) await pad.click();
  assert.ok(t.sources() >= before + 32);
  t.elements.volume.value = "20";
  t.elements.volume.input();
  assert.equal(t.elements.volumeValue.textContent, "20%");
});

test("cada pad indica duas notas", async () => {
  const t = setup();
  const buttons = [...read("index.html").matchAll(/data-pad="(\d+)"[^>]*><kbd>[^<]+<\/kbd> <strong>([^<]+)<\/strong> <small>([^<]+)<\/small>/g)];
  assert.equal(buttons.length, 16);
  for (const [, index, first, second] of buttons) {
    await t.pads[Number(index)].click();
    assert.equal(t.elements.status.textContent, "Notas " + first + " / " + second);
  }
});

test("a demonstração inicia e para com a base", async () => {
  const t = setup();
  await t.elements.demo.click();
  assert.equal(t.elements.demo.textContent, "Desligar demonstração");
  assert.equal(t.elements.status.textContent, "Reproduzindo.");
  const before = t.sources();
  for (let i = 0; i < 20; i++) t.advance();
  assert.ok(t.sources() > before);
  t.elements.stop.click();
  assert.equal(t.elements.demo.textContent, "Ouvir demonstração");
});
