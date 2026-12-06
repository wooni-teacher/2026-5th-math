// 효과음: 파일 없이 Web Audio로 직접 만들어요.
let ctx = null, master = null, noiseBuf = null;
let muted = false;
try { muted = localStorage.getItem('detective-muted') === '1'; } catch (e) {}

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('detective-muted', m ? '1' : '0'); } catch (e) {}
  if (master) master.gain.value = m ? 0 : 0.7;
}

function ready() { return ctx && !muted && ctx.state === 'running'; }

function tone(freq, start, dur, { type = 'sine', vol = 0.2, slideTo = null } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(master);
  o.start(start); o.stop(start + dur + 0.02);
}
function noise(start, dur, { type = 'lowpass', freq = 800, q = 1, vol = 0.3, sweepTo = null } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, start); f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, start + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  s.connect(f).connect(g).connect(master);
  s.start(start, Math.random() * 0.5); s.stop(start + dur + 0.02);
}

let stepAlt = false;
export const sfx = {
  // 걸을 때 발자국 소리 (번갈아 높낮이가 달라요)
  step() {
    if (!ready()) return; const t = ctx.currentTime; stepAlt = !stepAlt;
    noise(t, 0.09, { type: 'lowpass', freq: stepAlt ? 520 : 420, vol: 0.35 });
    tone(stepAlt ? 95 : 80, t, 0.07, { type: 'sine', vol: 0.18 });
  },
  // 책장 넘기는 소리
  page() {
    if (!ready()) return; const t = ctx.currentTime;
    noise(t, 0.28, { type: 'bandpass', freq: 1800, q: 0.8, vol: 0.28, sweepTo: 4200 });
    noise(t + 0.18, 0.12, { type: 'highpass', freq: 3000, vol: 0.12 });
  },
  // 대화 글자가 나올 때
  blip(pitch = 1) {
    if (!ready()) return; const t = ctx.currentTime;
    tone(560 * pitch + Math.random() * 40, t, 0.04, { type: 'square', vol: 0.045 });
  },
  // 이벤트(단서 발견, 증거 획득)
  event() {
    if (!ready()) return; const t = ctx.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.35, { type: 'triangle', vol: 0.16 }));
  },
  // 자물쇠가 열릴 때
  unlock() {
    if (!ready()) return; const t = ctx.currentTime;
    noise(t, 0.05, { type: 'highpass', freq: 2500, vol: 0.4 });
    noise(t + 0.09, 0.06, { type: 'highpass', freq: 1800, vol: 0.35 });
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + 0.18 + i * 0.07, 0.5, { type: 'sine', vol: 0.16 }));
  },
  // 틀렸을 때
  wrong() {
    if (!ready()) return; const t = ctx.currentTime;
    tone(220, t, 0.18, { type: 'sawtooth', vol: 0.08, slideTo: 160 });
    tone(165, t + 0.16, 0.25, { type: 'sawtooth', vol: 0.08, slideTo: 110 });
  },
  // 화면 전환
  whoosh() {
    if (!ready()) return; const t = ctx.currentTime;
    noise(t, 0.5, { type: 'bandpass', freq: 300, q: 0.7, vol: 0.22, sweepTo: 2400 });
  },
  // 문이 쾅
  door() {
    if (!ready()) return; const t = ctx.currentTime;
    tone(70, t, 0.35, { type: 'sine', vol: 0.5, slideTo: 40 });
    noise(t, 0.2, { type: 'lowpass', freq: 300, vol: 0.5 });
  },
  // 문 앞에 도착 (장소 안내)
  arrive() {
    if (!ready()) return; const t = ctx.currentTime;
    tone(660, t, 0.22, { type: 'sine', vol: 0.1 }); tone(990, t + 0.09, 0.3, { type: 'sine', vol: 0.09 });
  },
  // 버튼 탭
  tap() {
    if (!ready()) return; const t = ctx.currentTime;
    tone(880, t, 0.05, { type: 'sine', vol: 0.08 });
  },
  // 키패드 숫자
  key() {
    if (!ready()) return; const t = ctx.currentTime;
    tone(1200, t, 0.04, { type: 'triangle', vol: 0.08 });
  },
  // 엔딩 팡파르
  fanfare() {
    if (!ready()) return; const t = ctx.currentTime;
    [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.13, i === 5 ? 0.9 : 0.25, { type: 'triangle', vol: 0.18 }));
  },
};
