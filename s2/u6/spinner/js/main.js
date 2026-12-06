import { sfx, unlockAudio, isMuted, setMuted } from '../../detective/js/audio.js';
import { A, D, PEOPLE, TERMS, SPOTS, OPEN_AT, PROLOGUE, OBJECTIVES, CLUES, ROOMS, FINAL, ENDING } from './data.js';

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const CLUE_ORDER = ['c1', 'c2', 'c3', 'c4', 'c5'];

/* ---------------- 저장 ---------------- */
const KEY = 'spinner-u6-v1';
function fresh() { return { avatar: null, stage: 0, clues: [], seen: {}, hints: 0, hintLv: {}, intro: {}, elapsed: 0, pos: null, done: false, prologue: false }; }
let S = fresh();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return Object.assign(fresh(), s); } catch (e) {} return null; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ---------------- 회전판 그림 (SVG) ---------------- */
const COL = { star: '#ffcf5a', moon: '#b9a5e8', cloud: '#a8d0f0', blank: '#5a5f96' };
function starPath(cx, cy, r) {
  let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); }
  return d + 'Z';
}
function icon(kind, x, y, s) {
  if (kind === 'star') return `<path d="${starPath(x, y, s)}" fill="#7a5410" opacity=".85"/>`;
  if (kind === 'moon') return `<path d="M${x + s * 0.2} ${y - s} A${s} ${s} 0 1 0 ${x + s * 0.2} ${y + s} A${s * 0.75} ${s * 0.75} 0 1 1 ${x + s * 0.2} ${y - s}Z" fill="#6c55b8"/>`;
  if (kind === 'cloud') return `<g fill="#ffffff"><ellipse cx="${x - s * 0.45}" cy="${y + s * 0.1}" rx="${s * 0.5}" ry="${s * 0.42}"/><ellipse cx="${x + s * 0.1}" cy="${y - s * 0.18}" rx="${s * 0.6}" ry="${s * 0.55}"/><ellipse cx="${x + s * 0.6}" cy="${y + s * 0.15}" rx="${s * 0.45}" ry="${s * 0.38}"/></g>`;
  return '';
}
// sectors: 같은 크기로 나눈 칸의 종류 목록 ('star' | 'moon' | 'cloud' | 'blank')
function wheel(sectors, size = 160, id = '') {
  const r = size / 2 - 6, c = size / 2, n = sectors.length;
  let body = '';
  if (n === 1) body = `<circle cx="${c}" cy="${c}" r="${r}" fill="${COL[sectors[0]]}"/>` + icon(sectors[0], c, c, r * 0.3);
  else sectors.forEach((k, i) => {
    const a0 = -Math.PI / 2 + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n, am = (a0 + a1) / 2;
    const p0 = [c + r * Math.cos(a0), c + r * Math.sin(a0)], p1 = [c + r * Math.cos(a1), c + r * Math.sin(a1)];
    body += `<path d="M${c} ${c} L${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${r} ${r} 0 ${n <= 2 ? 1 : 0} 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}Z" fill="${COL[k]}" stroke="#1c1d42" stroke-width="2.5"/>`;
    const ir = n === 2 ? r * 0.5 : r * 0.6, is = Math.min(r * 0.24, r * 1.6 / n);
    body += icon(k, c + ir * Math.cos(am), c + ir * Math.sin(am), is);
  });
  return `<svg class="wheel" ${id ? `id="${id}"` : ''} width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#fff3dc" stroke-width="4"/><circle cx="${c}" cy="${c}" r="4" fill="#fff"/></svg>`;
}
const stars = (k, n = 4) => Array.from({ length: n }, (_, i) => i < k ? 'star' : 'blank');
// 별 칸을 판 곳곳에 흩어 놓기 (2칸: 오른쪽 위·오른쪽 아래처럼 시안과 비슷하게)
const spread = k => ({ 0: ['blank', 'blank', 'blank', 'blank'], 1: ['star', 'blank', 'blank', 'blank'], 2: ['star', 'star', 'blank', 'blank'], 3: ['star', 'star', 'blank', 'star'], 4: ['star', 'star', 'star', 'star'] }[k]);

/* ---------------- 화면 전환 ---------------- */
let current = 'scr-title';
async function go(id, setup) {
  sfx.whoosh();
  const fade = $('fade'); fade.classList.add('on');
  await wait(460);
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  current = id;
  if (setup) await setup();
  if (id === 'scr-world') { ensureWorld().then(w => { w.start(); w.resize(); }); } else if (world) world.stop();
  await wait(80); fade.classList.remove('on'); await wait(420);
}

/* ---------------- 대화 ---------------- */
let dlgResolve = null, typing = null;
const portraitOf = who => who === 'player' ? PEOPLE[S.avatar || 'girl'] : PEOPLE[who] || PEOPLE.narr;
function typeLine(line) {
  return new Promise(resolve => {
    const p = portraitOf(line.who);
    document.querySelector('#dialog .portrait').classList.toggle('empty', !p.img);
    $('dlg-img').src = p.img || ''; $('dlg-img').style.display = p.img ? '' : 'none';
    $('dlg-name').textContent = p.name; $('dlg-name').style.display = p.name ? '' : 'none';
    const el = $('dlg-text'); el.textContent = ''; $('dialog').classList.remove('hidden');
    const text = line.text; let i = 0;
    const iv = setInterval(() => {
      i++; el.textContent = text.slice(0, i);
      if (i % 2 === 0 && text[i - 1] !== ' ') sfx.blip(p.pitch || 1);
      if (i >= text.length) { clearInterval(iv); if (typing && typing.iv === iv) typing = null; }
    }, 32);
    typing = { iv, finish() { clearInterval(iv); el.textContent = text; typing = null; } };
    dlgResolve = resolve;
  });
}
function dialogTap() { if (typing) { typing.finish(); return; } if (dlgResolve) { const r = dlgResolve; dlgResolve = null; sfx.tap(); r(); } }
async function say(lines) {
  for (const line of lines) {
    if (line.sfx && sfx[line.sfx]) sfx[line.sfx]();
    if (line.letter) { $('dialog').classList.add('hidden'); await showLetter(line.letter); continue; }
    await typeLine(line);
  }
  $('dialog').classList.add('hidden');
}
function showLetter(text) {
  return new Promise(res => {
    sfx.page(); $('letter-text').textContent = text;
    const ov = $('letter'); ov.classList.remove('hidden');
    const close = () => { ov.removeEventListener('click', close); ov.classList.add('hidden'); sfx.page(); res(); };
    setTimeout(() => ov.addEventListener('click', close), 300);
  });
}
let panelClose = null;
function showPanel(html) {
  return new Promise(res => {
    sfx.page(); $('panel-body').innerHTML = html; $('panel').classList.remove('hidden');
    panelClose = () => { $('panel').classList.add('hidden'); panelClose = null; sfx.page(); res(); };
  });
}
function showClue(id) {
  return new Promise(res => {
    const c = CLUES[id]; sfx.event();
    $('cp-emo').textContent = c.icon; $('cp-name').textContent = c.name; $('cp-text').textContent = c.text;
    const ov = $('cardpop'); ov.classList.remove('hidden');
    const close = () => { ov.removeEventListener('click', close); ov.classList.add('hidden'); sfx.tap(); res(); };
    setTimeout(() => ov.addEventListener('click', close), 400);
  });
}
let toastT = 0;
function toast(msg, ms = 2200) { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), ms); }
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* ---------------- 표시등·시간 ---------------- */
function renderLamps() {
  const html = Array.from({ length: 5 }, (_, i) => `<span class="lamp ${S.stage > i ? 'on' : ''}"></span>`).join('');
  $('hud-lamps').innerHTML = html; $('room-lamps').innerHTML = html;
}
const fmt = sec => { sec = Math.max(0, Math.floor(sec)); return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; };
setInterval(() => {
  if (current === 'scr-title' || current === 'scr-select' || S.done || document.hidden) return;
  S.elapsed++; const left = fmt(40 * 60 - S.elapsed);
  $('hud-timer').textContent = left; $('room-timer').textContent = left;
  if (S.elapsed % 5 === 0) { if (world && current === 'scr-world') S.pos = world.getPos(); save(); }
}, 1000);

/* ---------------- 3D 복도 ---------------- */
let world = null, worldPromise = null, near = null;
function ensureWorld() {
  if (worldPromise) return worldPromise;
  worldPromise = import('../../detective/js/world.js').then(({ createWorld }) => {
    world = createWorld($('world'), {
      avatar: S.avatar || 'girl', spots: SPOTS, assetBase: '../detective/',
      isOpen: (id, st) => OPEN_AT[id] !== undefined && st >= OPEN_AT[id],
      onNear: n => { near = n; renderAct(); renderArrive(); }, onStep: () => sfx.step(),
    });
    world.setStage(S.stage); if (S.pos) world.setPos(S.pos.x, S.pos.z);
    return world;
  }).catch(err => { console.error(err); toast('3D 화면을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', 5000); throw err; });
  return worldPromise;
}
function renderHud() { $('hud-obj').textContent = '🎯 ' + OBJECTIVES[Math.min(S.stage, OBJECTIVES.length - 1)]; renderLamps(); renderAct(); }
function renderArrive() {
  const box = $('arrive');
  if (!near || current !== 'scr-world') { box.classList.remove('on'); return; }
  let img, no, name, sub, state, locked;
  if (near.id === 'broadcast') { img = A + 'art/room5-control.webp'; no = '0 · 출발한 곳'; name = '방송실'; sub = '괴도가 잠가 버린 방'; state = '🔒 잠김'; locked = true; }
  else if (near.id === 'exit') { img = A + 'art/ending.webp'; no = '출구'; name = '운동장'; sub = '별빛 축제가 열리는 곳'; locked = !near.open; state = locked ? '🔒 잠김' : '🌟 열림'; }
  else { const r = ROOMS[near.id]; img = r.bg; no = `${r.no}번 구역`; name = r.name; sub = r.sub; locked = !near.open; state = locked ? '🔒 잠김' : (S.stage > r.stage ? '✅ 해결' : '🔓 열림'); }
  $('arr-img').src = img; $('arr-no').textContent = no; $('arr-name').textContent = name; $('arr-sub').textContent = sub;
  const st = $('arr-state'); st.textContent = state; st.classList.toggle('locked', locked);
  box.classList.remove('on'); void box.offsetWidth; box.classList.add('on'); sfx.arrive();
}
function renderAct() {
  const b = $('act');
  if (S.stage === 5 && !S.done) { b.textContent = '🕵️ 마지막 추리하기'; b.className = 'act'; b.onclick = () => { sfx.tap(); openFinal(); }; return; }
  if (!near) { b.className = 'act hidden'; return; }
  $('hud-loc-text').textContent = near.label + ' 앞';
  if (near.id === 'broadcast') { b.textContent = '🔒 0 방송실'; b.className = 'act locked'; b.onclick = () => say([{ who: 'hiro', text: '괴도가 잠가 버렸어요. 다른 구역을 열어서 회전판의 규칙을 알아내요!' }]); return; }
  if (near.id === 'exit') {
    if (near.open) { b.textContent = '🌟 운동장으로 나가기'; b.className = 'act'; b.onclick = () => { sfx.tap(); playEnding(); }; }
    else { b.textContent = '🔒 ★ 운동장'; b.className = 'act locked'; b.onclick = () => { sfx.wrong(); say([{ who: 'hiro', text: '운동장 문은 마지막 회전판을 연결해야 열려요. 먼저 다섯 구역을 모두 풀어요!' }]); }; }
    return;
  }
  const r = ROOMS[near.id];
  if (near.open) { b.textContent = `🚪 들어가기: ${r.no} ${r.name}` + (S.stage > r.stage ? ' ✅' : ''); b.className = 'act'; b.onclick = () => { sfx.tap(); enterRoom(near.id); }; }
  else { b.textContent = `🔒 ${r.no} ${r.name}`; b.className = 'act locked'; b.onclick = () => { sfx.wrong(); say([{ who: 'hiro', text: `아직 잠겨 있어요. 지금은 "${OBJECTIVES[S.stage]}"부터 해요!` }]); }; }
}
async function toWorld(placeId) {
  await go('scr-world', async () => { const w = await ensureWorld(); w.setStage(S.stage); if (placeId) w.placeAt(placeId); renderHud(); $('hud-loc-text').textContent = '복도'; });
  S.pos = world.getPos(); save();
}
(function controls() {
  const joy = $('joy'), knob = joy.querySelector('.joy-knob'); let id = null;
  function move(e) {
    const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width * 0.36;
    let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; world && world.setInput(dx / R, dy / R);
  }
  joy.addEventListener('pointerdown', e => { unlockAudio(); id = e.pointerId; joy.setPointerCapture(id); move(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; world && world.setInput(0, 0); };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  const cv = $('world'); let down = null;
  cv.addEventListener('pointerdown', e => { unlockAudio(); down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && world) world.tap(e.clientX, e.clientY); down = null; });
  const keys = new Set();
  const upd = () => { if (!world) return; let x = 0, z = 0; if (keys.has('ArrowLeft') || keys.has('a')) x--; if (keys.has('ArrowRight') || keys.has('d')) x++; if (keys.has('ArrowUp') || keys.has('w')) z--; if (keys.has('ArrowDown') || keys.has('s')) z++; world.setInput(x, z); };
  addEventListener('keydown', e => { if (current !== 'scr-world') return; keys.add(e.key); upd(); if (e.key === ' ' || e.key === 'Enter') { const b = $('act'); if (!b.classList.contains('hidden')) b.click(); } });
  addEventListener('keyup', e => { keys.delete(e.key); upd(); });
})();

/* ---------------- 방 ---------------- */
let roomId = null, busy = false;
async function enterRoom(id) {
  if (busy) return; busy = true;
  const room = ROOMS[id]; roomId = id;
  if (world) { S.pos = world.getPos(); save(); }
  await go('scr-room', () => new Promise(res => {
    const img = $('room-bg');
    img.onload = () => { $('room-stage').style.aspectRatio = `${img.naturalWidth}/${img.naturalHeight}`; $('room-stage').style.width = `min(100vw, calc(100vh * ${img.naturalWidth / img.naturalHeight}))`; res(); };
    img.onerror = res; img.src = room.bg;
    $('room-blur').style.backgroundImage = `url(${room.bg})`;
    $('room-loc').innerHTML = `<span class="pin">📍</span>${room.no} ${room.name} · ${room.sub}`;
    renderHot(); renderLamps(); renderPuzzleBtn();
  }));
  busy = false;
  if (!S.intro[id]) { S.intro[id] = true; save(); await showLetter(room.letter); await say(room.intro); }
}
function renderPuzzleBtn() { const solved = S.stage > ROOMS[roomId].stage; $('room-puzzle').textContent = solved ? '✅ 해결한 구역' : '🧩 퍼즐 풀기'; $('room-puzzle').disabled = solved; }
function renderHot() {
  const room = ROOMS[roomId], seen = S.seen[roomId] || {};
  $('room-hotspots').innerHTML = room.hot.map((h, i) => `<button class="hot ${seen[i] ? 'seen' : ''} ${h.y > 80 ? 'up' : ''}" style="left:${h.x}%;top:${h.y}%" data-i="${i}">${h.action ? '🧩' : '🔍'}<span class="lab">${h.label}</span></button>`).join('');
  $('room-hotspots').querySelectorAll('.hot').forEach(b => b.onclick = () => {
    unlockAudio(); const i = +b.dataset.i, h = room.hot[i];
    S.seen[roomId] = S.seen[roomId] || {}; S.seen[roomId][i] = true; save(); sfx.tap(); renderHot();
    if (h.say) say(h.say); else openPuzzle();
  });
}
async function roomHint() {
  const room = ROOMS[roomId];
  if (S.stage > room.stage) return say([{ who: 'hiro', text: '이 구역은 이미 풀었어요! 복도로 나가서 다음 구역으로 가요.' }]);
  const lv = S.hintLv[roomId] || 0, text = room.hints[Math.min(lv, room.hints.length - 1)];
  if (lv < room.hints.length) { S.hintLv[roomId] = lv + 1; S.hints++; save(); }
  return say([{ who: 'hiro', text: `힌트 ${Math.min(lv + 1, 3)}단계: ${text}` }]);
}

/* ---------------- 퍼즐 ---------------- */
let pzDone = null;
function pzOpen(html, mount) {
  sfx.page(); $('pz-body').innerHTML = html; $('puzzle').classList.remove('hidden'); mount($('pz-body'));
}
function pzClose() { $('puzzle').classList.add('hidden'); }
async function pzHint() { pzClose(); await roomHint(); $('puzzle').classList.remove('hidden'); }
const footBtns = (checkLabel = '확인') => `<div class="msg" id="pz-msg"></div><div class="foot"><button class="btn ghost" id="pz-hint" style="color:#fff3dc">💡 히로 힌트</button><button class="btn gold" id="pz-check">${checkLabel}</button></div>`;
function wire(body, onCheck) {
  body.querySelector('#pz-hint').onclick = () => { sfx.tap(); pzHint(); };
  body.querySelector('#pz-check').onclick = () => { sfx.tap(); onCheck(); };
}
function wrongMsg(text) { sfx.wrong(); shake($('pz')); $('pz-msg').textContent = text; }

function openPuzzle() {
  if (S.stage > ROOMS[roomId].stage) { toast('이미 해결한 구역이에요'); return; }
  const fn = { prep: pzPrep, art: pzArt, gym: pzGym, science: pzScience, control: pzControl }[roomId];
  fn(() => { pzClose(); solveRoom(ROOMS[roomId]); });
}

function pzPrep(done) {
  const qs = [{ q: '이 상자에서 빨간 공을 꺼낼 수 있을까?', a: '불가능하다' }, { q: '이 상자에서 파란 공이 나올까?', a: '확실하다' }];
  const pick = [null, null];
  pzOpen(`<h2>준비실 · 빈 주머니의 쪽지</h2><div class="sub">상자에는 파란 공만 들어 있어요. 두 문장에 알맞은 말을 골라요.</div>
    <div style="text-align:center;font-size:30px;letter-spacing:2px;margin-bottom:12px">📦 ${'🔵'.repeat(10)}</div>
    ${qs.map((q, i) => `<div class="q-card"><div class="q">${i + 1}. ${q.q}</div><div class="chips" data-q="${i}">${TERMS.map(t => `<button class="chip" data-t="${t}">${t}</button>`).join('')}</div></div>`).join('')}
    ${footBtns('문 열기')}`, body => {
    body.querySelectorAll('.chips').forEach(row => row.querySelectorAll('.chip').forEach(c => c.onclick = () => {
      sfx.key(); pick[+row.dataset.q] = c.dataset.t; row.querySelectorAll('.chip').forEach(x => x.className = 'chip' + (x === c ? ' on' : ''));
    }));
    wire(body, () => {
      if (pick.some(p => !p)) return wrongMsg('두 문장 모두 골라 주세요.');
      let ok = true;
      body.querySelectorAll('.chips').forEach((row, i) => { const c = row.querySelector('.chip.on'); const right = pick[i] === qs[i].a; c.className = 'chip ' + (right ? 'right' : 'wrong'); ok = ok && right; });
      if (ok) { sfx.unlock(); setTimeout(done, 700); } else wrongMsg('빨간 공이 상자 안에 하나라도 있나요? 다시 살펴봐요.');
    });
  });
}

function pzArt(done) {
  const boards = ROOMS.art.boards, names = ['A', 'B', 'C', 'D', 'E'];
  const slots = [null, null, null, null, null];
  pzOpen(`<h2>미술실 · 뒤섞인 회전판</h2><div class="sub">별이 나올 가능성이 낮은 판부터 놓아 보세요. 판을 누르면 빈칸에 차례로 들어가요.</div>
    <div class="row" id="ar-boards"></div><div style="height:16px"></div><div class="row" id="ar-slots"></div>${footBtns('순서 확인')}`, body => {
    const draw = () => {
      body.querySelector('#ar-boards').innerHTML = boards.map((k, i) => `<div class="col"><button class="pickable ${slots.includes(i) ? 'used' : ''}" data-b="${i}">${wheel(spread(k), 128)}</button><div class="lab">${names[i]}</div></div>`).join('');
      body.querySelector('#ar-slots').innerHTML = slots.map((b, i) => `<div class="col"><button class="slot-box ${b !== null ? 'filled' : ''}" data-s="${i}">${b !== null ? wheel(spread(boards[b]), 96) : i + 1}</button><div class="slot-term">${TERMS[i]}</div></div>`).join('');
      body.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { const b = +el.dataset.b; if (slots.includes(b)) return; const e = slots.indexOf(null); if (e < 0) return; slots[e] = b; sfx.key(); draw(); });
      body.querySelectorAll('[data-s]').forEach(el => el.onclick = () => { const s = +el.dataset.s; if (slots[s] === null) return; slots[s] = null; sfx.tap(); draw(); });
    };
    draw();
    wire(body, () => {
      if (slots.includes(null)) return wrongMsg('다섯 칸을 모두 채워 주세요.');
      const ok = slots.every((b, i) => boards[b] === i);
      if (ok) { sfx.unlock(); $('pz-msg').textContent = '✨ 별 칸 0개 → 1개 → 2개 → 3개 → 4개!'; setTimeout(done, 900); }
      else {
        body.querySelectorAll('[data-s]').forEach((el, i) => { el.style.borderColor = boards[slots[i]] === i ? '#7fd6aa' : '#ff8a80'; });
        wrongMsg('빨간 칸의 판을 다시 봐요. 별 칸이 몇 개인지 세어 볼까요?');
      }
    });
  });
}

function pzGym(done) {
  const A12 = Array.from({ length: 12 }, (_, i) => [0, 4, 9].includes(i) ? 'star' : 'blank');
  const A12g = Array.from({ length: 12 }, (_, i) => i < 3 ? 'star' : 'blank');
  const reasons = [{ id: 'count', t: '별 칸의 개수가 더 많아서' }, { id: 'area', t: '별이 차지하는 넓이가 더 넓어서' }, { id: 'shape', t: '별 모양이 더 커서' }];
  let board = null, reason = null, grouped = false;
  pzOpen(`<h2>체육 창고 · 별이 더 잘 나오는 판</h2><div class="sub">화살이 별에 멈출 가능성이 더 높은 판을 고르고, 그 까닭을 골라요.</div>
    <div class="row" id="gy-boards"></div>
    <div style="text-align:center;margin:10px 0"><button class="btn ghost" id="gy-group" style="color:#fff3dc">✨ 별 넓이 모아 보기</button></div>
    <div class="q-card"><div class="q">왜 그 판이 별이 더 잘 나올까요?</div><div class="chips" id="gy-r">${reasons.map(r => `<button class="chip" data-r="${r.id}">${r.t}</button>`).join('')}</div></div>
    ${footBtns('이 판으로 결정')}`, body => {
    const draw = () => {
      body.querySelector('#gy-boards').innerHTML = [['A', grouped ? A12g : A12, grouped ? '별 넓이 합: ¼' : '작은 별 칸 3개'], ['B', ['star', 'blank'], grouped ? '별 넓이: ½' : '넓은 별 칸 1개']]
        .map(([n, sec, cap]) => `<div class="col"><button class="pickable ${board === n ? 'on' : ''}" data-b="${n}">${wheel(sec, 230)}</button><div class="lab">${n}판</div><div class="slot-term" style="max-width:none">${cap}</div></div>`).join('');
      body.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { board = el.dataset.b; sfx.key(); draw(); });
    };
    draw();
    body.querySelector('#gy-group').onclick = () => { grouped = !grouped; sfx.event(); body.querySelector('#gy-group').textContent = grouped ? '↩ 원래대로 보기' : '✨ 별 넓이 모아 보기'; draw(); };
    body.querySelectorAll('[data-r]').forEach(c => c.onclick = () => { reason = c.dataset.r; sfx.key(); body.querySelectorAll('[data-r]').forEach(x => x.className = 'chip' + (x === c ? ' on' : '')); });
    wire(body, () => {
      if (!board || !reason) return wrongMsg('판과 까닭을 모두 골라 주세요.');
      if (board === 'B' && reason === 'area') { sfx.unlock(); $('pz-msg').textContent = '✨ ¼보다 ½이 더 넓어요!'; setTimeout(done, 900); }
      else if (board === 'A') wrongMsg('별 칸은 3개지만, 별 넓이를 모아 보면 얼마나 될까요?');
      else wrongMsg('판은 맞았어요! 칸의 개수일까요, 넓이일까요? 까닭을 다시 골라 봐요.');
    });
  });
}

function pzScience(done) {
  const room = ROOMS.science, cards = ['1', '0', '½'];
  const put = [null, null, null]; let sel = null;
  pzOpen(`<h2>과학실 · 숫자가 사라진 계기판</h2><div class="sub">별에 멈출 가능성을 나타내는 수를 빈칸에 놓아 보세요. 숫자 카드를 누른 뒤 빈칸을 눌러요.</div>
    <div class="row" id="sc-boards"></div><div style="height:14px"></div><div class="row" id="sc-cards"></div>${footBtns('계기판 켜기')}`, body => {
    const draw = () => {
      body.querySelector('#sc-boards').innerHTML = room.boards.map((k, i) => `<div class="col">${wheel(spread(k), 190)}<button class="num-slot ${put[i] ? 'filled' : ''}" data-s="${i}">${put[i] || ''}</button></div>`).join('');
      body.querySelector('#sc-cards').innerHTML = cards.map(c => `<button class="num-card ${sel === c ? 'on' : ''} ${put.includes(c) ? 'used' : ''}" data-c="${c}">${c}</button>`).join('');
      body.querySelectorAll('[data-c]').forEach(el => el.onclick = () => { const c = el.dataset.c; if (put.includes(c)) return; sel = c; sfx.tap(); draw(); });
      body.querySelectorAll('[data-s]').forEach(el => el.onclick = () => { const i = +el.dataset.s; if (put[i]) { put[i] = null; sfx.tap(); } else if (sel) { put[i] = sel; sel = null; sfx.key(); } draw(); });
    };
    draw();
    wire(body, () => {
      if (put.includes(null)) return wrongMsg('세 칸을 모두 채워 주세요.');
      if (put.every((v, i) => v === room.answer[i])) { sfx.unlock(); $('pz-msg').textContent = '✨ 계기판이 켜졌어요!'; setTimeout(done, 900); }
      else { body.querySelectorAll('[data-s]').forEach((el, i) => { el.style.borderColor = put[i] === room.answer[i] ? '#7fd6aa' : '#ff8a80'; }); wrongMsg('빨간 칸을 다시 봐요. 별이 하나도 없으면 얼마일까요?'); }
    });
  });
}

function pzControl(done) {
  const board = ['star', 'moon', 'star', 'star'];
  let step = 0, ev = null, term = null;
  const evs = [{ id: 'video', t: '별이 한 번 나온 리허설 영상' }, { id: 'moon', t: '회전판에 달 칸이 1칸 남아 있다' }, { id: 'three', t: '별 칸이 3칸이나 있다' }];
  const render = body => {
    if (step === 0) {
      body.innerHTML = `<h2>방송 조정실 · 한 번뿐인 리허설</h2><div class="sub">괴도가 남긴 리허설 영상을 봐요.</div>
        <div style="display:flex;justify-content:center"><div class="video"><span class="rec">● REC 리허설</span><div class="spin-wrap"><div class="pointer"></div>${wheel(board, 200, 'rh-wheel')}</div><div class="bar"><i id="rh-bar"></i></div></div></div>
        <div class="foot"><button class="btn gold" id="rh-play">▶ 영상 보기</button></div>`;
      body.querySelector('#rh-play').onclick = async () => {
        body.querySelector('#rh-play').disabled = true; sfx.tap();
        const w = body.querySelector('#rh-wheel'); body.querySelector('#rh-bar').style.width = '100%';
        await spinTo(w, 4, 0, 3);
        sfx.event(); await wait(500);
        pzClose(); await showLetter('봤지? 이 판은 별이 확실해!\n\n— 괴도 울퉁불퉁'); $('puzzle').classList.remove('hidden');
        step = 1; render(body);
      };
      return;
    }
    if (step === 1) {
      body.innerHTML = `<h2>방송 조정실 · 괴도의 말 반박하기</h2><div class="sub">"이 판은 별이 확실해!" 이 말에 반박할 증거를 골라요.</div>
        <img class="evidence-img" src="${A}art/room5-evidence.webp" alt="리허설 결과와 회전판 구성">
        <div class="q-card"><div class="q">반박할 증거는?</div><div class="chips">${evs.map(e => `<button class="chip ${ev === e.id ? 'on' : ''}" data-e="${e.id}">${e.t}</button>`).join('')}</div></div>${footBtns('증거 제출')}`;
      body.querySelectorAll('[data-e]').forEach(c => c.onclick = () => { ev = c.dataset.e; sfx.key(); render(body); });
      wire(body, () => {
        if (!ev) return wrongMsg('증거를 하나 골라 주세요.');
        if (ev === 'moon') { sfx.event(); step = 2; render(body); }
        else wrongMsg(ev === 'video' ? '영상은 괴도가 내민 증거예요. 회전판에 별 말고 다른 칸이 있나요?' : '별 칸이 3칸이면 별이 잘 나오긴 해요. 그런데 "확실"하려면?');
      });
      return;
    }
    body.innerHTML = `<h2>방송 조정실 · 이 판의 가능성</h2><div class="sub">달 칸이 남아 있는 이 판에서 별이 나올 가능성은 어떻게 말해야 할까요?</div>
      <div style="display:flex;justify-content:center;margin-bottom:12px">${wheel(board, 180)}</div>
      <div class="q-card"><div class="q">별이 4칸 중 3칸인 판에서 별이 나올 가능성은…</div><div class="chips">${TERMS.map(t => `<button class="chip ${term === t ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div></div>${footBtns('결정')}`;
    body.querySelectorAll('[data-t]').forEach(c => c.onclick = () => { term = c.dataset.t; sfx.key(); render(body); });
    wire(body, () => {
      if (!term) return wrongMsg('알맞은 말을 골라 주세요.');
      if (term === '~일 것 같다') { sfx.unlock(); $('pz-msg').textContent = '✨ 별일 것 같지만, 확실하지는 않아요!'; setTimeout(done, 900); }
      else if (term === '확실하다') wrongMsg('확실하려면 모든 칸이 별이어야 해요. 달 칸이 있잖아요!');
      else wrongMsg('별 칸이 4칸 중 3칸이에요. 반보다 많을까요, 적을까요?');
    });
  };
  pzOpen('', body => render(body));
}

// 회전판 돌리기: 칸 index가 위쪽 화살표 아래에 멈춰요
function spinTo(svg, n, index, turns = 4) {
  return new Promise(res => {
    const center = (index + 0.5) * 360 / n, jitter = (Math.random() - 0.5) * (300 / n) * 0.5;
    const deg = turns * 360 - center + jitter;
    svg.style.transition = 'none'; svg.style.transform = 'rotate(0deg)'; void svg.getBoundingClientRect();
    svg.style.transition = ''; svg.style.transform = `rotate(${deg}deg)`;
    // 째깍째깍 소리: 처음엔 빠르게, 점점 느리게
    let t = 0; const ticks = []; for (let i = 0; i < 26; i++) { t += 40 + i * i * 0.9; ticks.push(t); }
    ticks.forEach(ms => setTimeout(() => sfx.key(), ms));
    setTimeout(res, 3100);
  });
}

async function solveRoom(room) {
  S.stage = room.stage + 1; save(); renderPuzzleBtn(); renderLamps();
  await say(room.solved);
  if (!S.clues.includes(room.clue)) { S.clues.push(room.clue); save(); await showClue(room.clue); }
  if (room.no === 5) { toast('💡 표시등 다섯 개가 모두 켜졌어요!'); await goFinal(); return; }
  toast('🚪 다음 구역의 문이 열렸어요!');
  await toWorld(roomId);
}

/* ---------------- 단서 수첩 ---------------- */
function openNotebook() {
  sfx.page();
  $('nb-clues').innerHTML = CLUE_ORDER.map(id => { const c = CLUES[id], has = S.clues.includes(id); return `<div class="clue ${has ? '' : 'empty'}"><span class="e">${has ? c.icon : '❔'}</span><div><b>${has ? c.name : '아직 모르는 규칙'}</b>${has ? `<p>${c.text}</p>` : ''}</div></div>`; }).join('');
  $('nb-obj').textContent = '🎯 ' + OBJECTIVES[Math.min(S.stage, OBJECTIVES.length - 1)];
  $('notebook').classList.remove('hidden');
  const f = $('nb-flip'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}

/* ---------------- 마지막 추리 ---------------- */
async function goFinal() {
  if (world) world.stop();
  await go('scr-scene', () => { $('scene-bg').src = A + 'art/room5-control.webp'; });
  await say(FINAL.intro);
  openFinal();
}
function openFinal() {
  let board = null, picks = [];
  pzOpen('', body => {
    const draw = () => {
      body.innerHTML = `<h2>마지막 추리 · 어떤 회전판을 연결할까?</h2><div class="sub">회전판 한 개를 고르고, 근거 카드 두 장을 아래 빈칸에 넣어요.</div>
        <div class="row">${Object.keys(FINAL.boards).map(n => `<div class="col"><button class="pickable ${board === n ? 'on' : ''}" data-b="${n}">${wheel(FINAL.boards[n], 190)}</button><div class="lab">${n}판</div><div class="final-desc">${FINAL.desc[n]}</div></div>`).join('')}</div>
        <div class="reason-grid">${FINAL.reasons.map(r => `<button class="chip ${picks.includes(r.id) ? 'on' : ''}" data-r="${r.id}">${r.text}</button>`).join('')}</div>
        <div class="reason-slots">${[0, 1].map(i => `<div class="rslot ${picks[i] ? 'filled' : ''}">${picks[i] ? FINAL.reasons.find(r => r.id === picks[i]).text : '근거 카드 ' + (i + 1)}</div>`).join('')}
        <button class="btn gold" id="f-submit" ${board && picks.length === 2 ? '' : 'disabled'}>✔ 연결하기</button></div><div class="msg" id="pz-msg"></div>`;
      body.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { board = el.dataset.b; sfx.key(); draw(); });
      body.querySelectorAll('[data-r]').forEach(el => el.onclick = () => { const id = el.dataset.r; sfx.tap(); if (picks.includes(id)) picks = picks.filter(x => x !== id); else if (picks.length < 2) picks.push(id); else toast('근거 카드는 2장까지 넣을 수 있어요'); draw(); });
      body.querySelector('#f-submit').onclick = async () => {
        sfx.tap();
        if (board === 'A') { sfx.wrong(); pzClose(); await showPanel(`<h3>🎬 리허설 영상 vs 실제 회전판</h3><img src="${A}art/room5-evidence.webp" style="width:100%;border-radius:14px"><p style="font-size:20px;font-weight:700;color:#1f2f5a">${FINAL.wrongA}</p>`); $('puzzle').classList.remove('hidden'); return; }
        if (board === 'B') { wrongMsg(FINAL.wrongB); return; }
        const ok = FINAL.answer.reasons.every(r => picks.includes(r));
        if (!ok) { wrongMsg(FINAL.weak); return; }
        sfx.unlock(); pzClose();
        S.stage = 6; save();
        await say(FINAL.solved);
        await toWorld('control');
      };
    };
    draw();
  });
}

/* ---------------- 엔딩 ---------------- */
async function playEnding() {
  if (busy) return; busy = true;
  await go('scr-scene', () => { $('scene-bg').src = A + 'art/ending.webp'; });
  // 운동장에서 C판 돌리기
  const st = document.createElement('div'); st.className = 'spin-stage';
  st.innerHTML = `<div class="cap">히로가 불꽃 버튼을 눌러요!</div><div class="spin-wrap"><div class="pointer"></div>${wheel(FINAL.boards.C, 260, 'end-wheel')}</div><div class="burst" id="burst"></div>`;
  $('game').appendChild(st);
  await wait(700);
  await spinTo(st.querySelector('#end-wheel'), 4, Math.floor(Math.random() * 4), 5);
  st.querySelector('.cap').textContent = '⭐ 별에 멈췄어요!'; st.querySelector('#burst').classList.add('on'); sfx.fanfare();
  await wait(1600);
  st.remove();
  await say(ENDING[0].lines);
  S.done = true; S.stage = 7; save(); busy = false;
  $('res-time').textContent = fmt(S.elapsed); $('res-hint').textContent = S.hints;
  $('res-msg').textContent = S.hints === 0 ? '힌트 없이 별을 띄운 명탐정!' : S.hints <= 5 ? '히로와 함께 멋지게 해결했어요!' : '끝까지 포기하지 않고 별을 띄웠어요. 다음엔 힌트를 줄여 볼까요?';
  sfx.fanfare(); $('result').classList.remove('hidden');
}

/* ---------------- 시작 ---------------- */
async function playScenes(scenes) {
  for (const sc of scenes) { await go('scr-scene', () => new Promise(res => { const im = $('scene-bg'); im.onload = res; im.onerror = res; im.src = sc.bg; })); await say(sc.lines); }
}
async function newGame() { S = fresh(); save(); await go('scr-select'); }
async function pickAvatar(av) {
  S.avatar = av; save(); if (world) world.setAvatar(av);
  await playScenes(PROLOGUE); S.prologue = true; save();
  await toWorld('broadcast');
  await say([{ who: 'hiro', text: '조이스틱이나 바닥을 눌러서 움직여요. 위쪽 노란 불(표시등)이 다섯 개 모두 켜지면 마지막 추리를 할 수 있어요. 먼저 1번 준비실로 가요!' }]);
}
async function continueGame() { if (!S.prologue) { await go('scr-select'); return; } await toWorld(S.pos ? null : 'broadcast'); }

function bind() {
  document.addEventListener('pointerdown', unlockAudio, { capture: true });
  $('dialog').addEventListener('click', dialogTap);
  $('panel-x').onclick = () => panelClose && panelClose();
  $('pz-x').onclick = () => { sfx.page(); pzClose(); if (current === 'scr-scene' && S.stage === 5) toWorld('control'); };
  $('nb-x').onclick = () => { sfx.page(); $('notebook').classList.add('hidden'); };
  $('notebook').addEventListener('click', e => { if (e.target.id === 'notebook') { sfx.page(); $('notebook').classList.add('hidden'); } });
  $('btn-note').onclick = $('room-note').onclick = () => openNotebook();
  $('btn-hint').onclick = () => { sfx.tap(); say([{ who: 'hiro', text: S.stage === 5 ? '표시등이 다 켜졌어요! 아래 "마지막 추리하기"를 눌러요.' : S.stage >= 6 ? '복도 오른쪽 끝 ★ 운동장 문으로 나가요!' : `지금 할 일: ${OBJECTIVES[S.stage]}. 문 위 번호판을 찾아봐요!` }]); };
  $('room-hint').onclick = () => { sfx.tap(); roomHint(); };
  $('room-puzzle').onclick = () => { sfx.tap(); openPuzzle(); };
  $('room-exit').onclick = () => { sfx.tap(); toWorld(roomId); };
  $('btn-mute').onclick = () => { setMuted(!isMuted()); $('btn-mute').textContent = isMuted() ? '🔇' : '🔊'; };
  $('btn-mute').textContent = isMuted() ? '🔇' : '🔊';
  $('btn-map').onclick = () => showPanel(`<h3>🗺️ 별관 지도</h3><img src="${A}art/map.webp" style="width:100%;border-radius:14px"><p class="note">🎯 ${OBJECTIVES[Math.min(S.stage, OBJECTIVES.length - 1)]}</p>`);
  $('btn-new').onclick = () => { unlockAudio(); sfx.tap(); newGame(); };
  $('btn-continue').onclick = () => { unlockAudio(); sfx.tap(); continueGame(); };
  document.querySelectorAll('.sel-card').forEach(c => c.onclick = () => { unlockAudio(); sfx.event(); pickAvatar(c.dataset.av); });
  $('res-again').onclick = () => { sfx.tap(); $('result').classList.add('hidden'); newGame(); };
}
bind();
const saved = load();
if (saved && saved.avatar && !saved.done) { S = saved; $('btn-continue').classList.remove('hidden'); }
setTimeout(() => { [...Object.values(ROOMS).map(r => r.bg), A + 'art/map.webp', A + 'art/ending.webp', A + 'art/room5-evidence.webp'].forEach(src => { const i = new Image(); i.src = src; }); }, 800);
window.__spinner = { get state() { return S; }, enterRoom, toWorld, openFinal, openPuzzle, playEnding };
