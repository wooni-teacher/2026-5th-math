// 졸업 시험 전용 소리: 표지 배경음악과 상황 효과음 (파일 없이 Web Audio로 만들어요)
let ctx = null, out = null, noiseBuf = null, verb = null;

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // 울림(리버브): 짧게 사라지는 잡음을 충격 응답으로 써요
    verb = ctx.createConvolver(); const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 0.5; verb.connect(vg).connect(out);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
const muted = () => { try { return localStorage.getItem('detective-muted') === '1'; } catch (e) { return false; } };
const ok = () => ctx && ctx.state === 'running' && !muted();

function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function osc(f, t, dur, { type = 'sine', vol = 0.2, a = 0.01, to = null, wet = 0, dest = out } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, a, vol, dur); o.connect(g).connect(dest); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); }
  o.start(t); o.stop(t + dur + 0.05); return o;
}
function hiss(t, dur, { type = 'bandpass', f = 1000, to = null, q = 1, vol = 0.2, a = 0.01, wet = 0, dest = out } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain(); env(g, t, a, vol, dur); s.connect(fl).connect(g).connect(dest);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); }
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function knock(t, f = 140, vol = 0.35) { osc(f, t, 0.12, { type: 'triangle', vol, to: f * 0.6 }); hiss(t, 0.06, { f: 900, vol: vol * 0.5 }); }

// ── 상황 효과음
export const fx = {
  drawer() { if (!ok()) return; const t = ctx.currentTime;   // 나무 서랍이 드르륵 미끄러지고 탁 멈춰요
    for (let i = 0; i < 9; i++) hiss(t + i * 0.035, 0.05, { f: 500 + Math.random() * 300, q: 3, vol: 0.12 });
    hiss(t, 0.34, { type: 'lowpass', f: 700, vol: 0.12 }); knock(t + 0.34, 120, 0.3); },
  creak() { if (!ok()) return; const t = ctx.currentTime;    // 문이 끼이익
    const o = osc(180, t, 0.9, { type: 'sawtooth', vol: 0.05, a: 0.08, to: 320, wet: 0.3 });
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 23; lg.gain.value = 40; lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + 1);
    hiss(t, 0.9, { f: 1400, q: 6, vol: 0.05, a: 0.1 }); knock(t + 0.85, 90, 0.25); },
  box() { if (!ok()) return; const t = ctx.currentTime;      // 종이 상자 뚜껑이 툭 열려요
    hiss(t, 0.12, { type: 'lowpass', f: 1600, vol: 0.25 }); hiss(t + 0.1, 0.25, { f: 700, to: 2200, vol: 0.12 }); knock(t + 0.02, 200, 0.15); },
  lid() { if (!ok()) return; const t = ctx.currentTime;      // 바구니·뚜껑: 달그락
    knock(t, 260, 0.2); knock(t + 0.09, 330, 0.14); hiss(t, 0.2, { f: 2500, q: 2, vol: 0.06 }); },
  swish() { if (!ok()) return; const t = ctx.currentTime;    // 커튼이 휙
    hiss(t, 0.55, { f: 400, to: 3000, q: 0.8, vol: 0.18, a: 0.12 }); for (let i = 0; i < 4; i++) osc(2400 + i * 300, t + 0.3 + i * 0.04, 0.08, { vol: 0.03 }); },
  paper() { if (!ok()) return; const t = ctx.currentTime;    // 종이를 사락 넘겨요
    for (let i = 0; i < 3; i++) hiss(t + i * 0.07, 0.12, { f: 3000 + i * 600, to: 1500, q: 1.2, vol: 0.12 }); },
  bell() { if (!ok()) return; const t = ctx.currentTime;     // 종이 땡
    [1, 2.76, 5.4].forEach((m, i) => osc(660 * m, t, 2.2 - i * 0.5, { vol: 0.12 / (i + 1), wet: 0.6 })); },
  water() { if (!ok()) return; const t = ctx.currentTime;    // 수문으로 물이 콸콸
    hiss(t, 1.4, { type: 'lowpass', f: 600, vol: 0.3, a: 0.2, wet: 0.3 });
    for (let i = 0; i < 10; i++) osc(400 + Math.random() * 500, t + Math.random() * 1.2, 0.08, { vol: 0.05, to: 900 + Math.random() * 400 }); },
  glass() { if (!ok()) return; const t = ctx.currentTime;    // 거울·유리 반짝
    [2093, 2637, 3136].forEach((f, i) => osc(f, t + i * 0.06, 0.9, { vol: 0.05, wet: 0.7 })); },
  metal() { if (!ok()) return; const t = ctx.currentTime;    // 쇠 문(게이트·뚜껑): 덜컹
    knock(t, 90, 0.35); [310, 457, 690].forEach(f => osc(f, t, 0.6, { type: 'square', vol: 0.025, wet: 0.4 })); },
  vault() { if (!ok()) return; const t = ctx.currentTime;    // 금고 다이얼과 무거운 문
    for (let i = 0; i < 5; i++) knock(t + i * 0.09, 900, 0.08); fx.metal(); osc(55, t + 0.5, 1.4, { type: 'triangle', vol: 0.3, a: 0.2, wet: 0.5 }); },
};
// 여는 물건 이름으로 알맞은 소리를 골라요
export function openSound(name = '') {
  if (/sluice/.test(name)) return fx.water();
  if (/drawer/.test(name)) return fx.drawer();
  if (/curtain/.test(name)) return fx.swish();
  if (/bell/.test(name)) return fx.bell();
  if (/gate|hatch|trapdoor/.test(name)) return fx.metal();
  if (/door/.test(name)) return fx.creak();
  if (/basket|lid|candy|choco/.test(name)) return fx.lid();
  if (/box/.test(name)) return fx.box();
  if (/frame|mirror/.test(name)) return fx.glass();
  return fx.paper();   // 수첩·일지·가림판 등
}

// ── 표지 배경음악: 낮게 깔리는 웅웅 소리 + 오르골처럼 느린 단조 선율 + 가끔 부는 바람
let bgm = null;
export function startBgm() {
  unlock(); if (!ctx || bgm) return;
  const bus = ctx.createGain(); bus.gain.setValueAtTime(0.0001, ctx.currentTime); bus.gain.exponentialRampToValueAtTime(muted() ? 0.0001 : 0.55, ctx.currentTime + 2.5); bus.connect(out);
  const nodes = [];
  // 드론: 서로 살짝 어긋난 낮은 소리 두 개를 어둡게 거르고 천천히 흔들어요
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 4; lp.connect(bus);
  const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.07; lfoG.gain.value = 120; lfo.connect(lfoG).connect(lp.frequency); lfo.start(); nodes.push(lfo);
  for (const [f, v] of [[55, 0.16], [55.4, 0.16], [82.4, 0.07], [103.8, 0.035]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(lp); o.start(); nodes.push(o);
  }
  // 오르골 선율 (가단조, 반음 내림이 섞인 으스스한 진행)
  const A = 440, n = s => A * Math.pow(2, s / 12);
  const mel = [0, 3, 7, 12, 11, 7, 3, 2, 0, 3, 8, 7, 6, 3, -1, null, 0, 7, 12, 15, 14, 11, 8, 7, 6, 3, 2, -1, 0, null, null, null];
  const step = 0.42; let next = ctx.currentTime + 1.2, i = 0, gust = ctx.currentTime + 3;
  const tick = () => {
    if (!bgm) return;
    while (next < ctx.currentTime + 0.6) {
      const s = mel[i % mel.length];
      if (s !== null && !muted()) {
        osc(n(s), next, 1.6, { vol: 0.07, a: 0.004, dest: bus, wet: 0.9 });
        osc(n(s) * 2.01, next, 0.6, { vol: 0.02, a: 0.004, dest: bus, wet: 0.9 });
        if (i % 8 === 0) osc(n(s - 24), next, 3, { type: 'triangle', vol: 0.06, a: 0.3, dest: bus, wet: 0.5 });
      }
      next += step * (i % 16 === 15 ? 2 : 1); i++;
    }
    if (ctx.currentTime > gust && !muted()) { hiss(gust, 3.5, { f: 300, to: 900, q: 3, vol: 0.06, a: 1.4, dest: bus, wet: 0.6 }); gust += 7 + Math.random() * 6; }
  };
  bgm = { bus, nodes, iv: setInterval(tick, 150) }; tick();
}
export function stopBgm(fade = 1.2) {
  if (!bgm || !ctx) return; const b = bgm; bgm = null; clearInterval(b.iv);
  const t = ctx.currentTime; b.bus.gain.cancelScheduledValues(t); b.bus.gain.setValueAtTime(Math.max(0.0001, b.bus.gain.value), t); b.bus.gain.exponentialRampToValueAtTime(0.0001, t + fade);
  setTimeout(() => { b.nodes.forEach(o => { try { o.stop(); } catch (e) {} }); b.bus.disconnect(); }, fade * 1000 + 100);
}
