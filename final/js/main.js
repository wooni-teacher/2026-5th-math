import { ROOMS } from './rooms.js?v=3';
import { seeded, fr } from './math.js?v=3';
import { sfx, unlockAudio } from '../../s2/u6/detective/js/audio.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#stage');
const LEVELS = [
  { name: '견습', icon: '🔰', desc: '단서가 반짝이고, 문제에 숫자가 다 나와요.' },
  { name: '정식', icon: '🕵️', desc: '방을 둘러보며 단서를 직접 찾아요. 힌트를 보면 2분이 더해져요.' },
  { name: '명탐정', icon: '🎩', desc: '필요 없는 숫자가 섞이고, 방끼리 이어진 단서도 있어요.' },
];
const WALLS = ['북쪽 벽', '동쪽 벽', '남쪽 벽', '서쪽 벽'];
const POS = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'];
const ic = n => `<img class="ic" src="img/ic/${n}.webp" alt="">`;
const ITEMS = { paren: ['<b class="paren">( )</b>', '괄호 카드'], ruler: [ic('01-item-ruler'), '자'], ticket: [ic('02-item-group-ticket'), '단체 승차권'], cup: [ic('03-item-measuring-cup'), '계량컵'] };
const today = new Date().toISOString().slice(0, 10);

let S = null, V = {}, room = null, wall = 0;

// ── 화면 크기 (16:9 무대)
function fit() {
  const w = Math.min(innerWidth, innerHeight * 16 / 9);
  app.style.width = w + 'px'; app.style.height = w * 9 / 16 + 'px';
  document.documentElement.style.setProperty('--u', w / 100 + 'px');
}
addEventListener('resize', fit); fit();

// ── 저장
const key = () => `final-test-${S.num}-${today}-${S.level}`;
const save = () => { try { localStorage.setItem(key(), JSON.stringify(S)); } catch (e) {} };
function newState(num, level) {
  return { num, level, t0: Date.now(), done: [], solved: {}, facts: {}, items: [], flags: {}, opened: {}, hints: 0, hintIdx: {}, wrong: {}, streak: 0, lockUntil: 0, endAt: 0 };
}
function makeVars() {
  V = {};
  for (const r of ROOMS) V[r.id] = r.gen(seeded(`${S.num}|${today}|${S.level}|${r.id}`));
}

// ── 공통 알림
let toastT;
function toast(msg, kind = '') {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; app.appendChild(t); }
  t.className = `toast show ${kind}`; t.innerHTML = msg; clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}
const addFact = (rid, f) => { if (!f) return; const a = S.facts[rid] ||= []; if (!a.includes(f)) { a.push(f); toast('📒 수첩에 적었어요'); } save(); };
const addItem = it => { if (it && !S.items.includes(it)) { S.items.push(it); sfx.key?.(); toast(`${ITEMS[it][0]} <b>${ITEMS[it][1]}</b>을(를) 얻었어요`); save(); } };
const elapsed = () => Math.floor(((S.endAt || Date.now()) - S.t0) / 1000) + S.hints * (S.level ? 120 : 0);
const mmss = s => `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`;

// ── 시작 화면 (C1 표지)
function title() {
  room = null; hallStop();
  app.className = 'scr-cover';
  app.innerHTML = `<img class="cover" src="img/cover.webp" alt="밤의 학교 옥상 금고와 괴도">
    <div class="cover-title"><p class="kicker">탐정 사무소 시리즈 완결편</p><h1>괴도의 졸업 시험</h1></div>
    <button class="btn gold big start" id="start">START</button><p class="cover-ver">1층 테스트판</p>`;
  $('#start').onclick = () => { unlockAudio(); sfx.whoosh?.(); pickNum(); };
}
function pickNum() {
  app.className = 'scr-title';
  app.innerHTML = `<div class="title-bg"></div><div class="title-box">
    <p class="kicker">탐정 사무소에 오신 걸 환영해요</p><h2>번호를 고르세요</h2>
    <div class="nums">${Array.from({ length: 15 }, (_, i) => `<button class="numb" data-n="${i + 1}">${i + 1}</button>`).join('')}
      <button class="numb teacher" data-n="0">선생님<br>테스트</button></div>
    <button class="btn ghost" id="back">← 처음으로</button></div>`;
  app.querySelectorAll('.numb').forEach(b => b.onclick = () => { sfx.tap?.(); pickLevel(+b.dataset.n); });
  $('#back').onclick = title;
}
// C2 난이도 선택: 책상 위 배지 세 개를 탭해요
const BADGE_BOX = [[15.6, 37, 16, 33], [37.8, 31, 20.4, 40], [63, 25, 26.4, 47]];
function pickLevel(num) {
  app.className = 'scr-level';
  app.innerHTML = `<img class="full" src="img/level.webp" alt="">
    <div class="level-head"><p class="kicker">${num ? num + '번 탐정' : '선생님 테스트 계정 (정답이 보여요)'}</p><h2>난이도 배지를 골라요</h2></div>
    ${LEVELS.map((l, i) => `<button class="badge-hit" data-l="${i}" style="left:${BADGE_BOX[i][0]}%;top:${BADGE_BOX[i][1]}%;width:${BADGE_BOX[i][2]}%;height:${BADGE_BOX[i][3]}%"></button>
      <div class="badge-cap" style="left:${BADGE_BOX[i][0] + BADGE_BOX[i][2] / 2}%"><b>${l.name}</b><small>${l.desc}</small></div>`).join('')}
    <button class="btn ghost sm level-back" id="back">← 번호 다시 고르기</button>`;
  $('#back').onclick = pickNum;
  app.querySelectorAll('.badge-hit').forEach(b => b.onclick = () => {
    sfx.page?.();
    S = newState(num, +b.dataset.l);
    try { const old = JSON.parse(localStorage.getItem(key())); if (old && !old.endAt) S = old; } catch (e) {}
    makeVars(); save();
    S.avatar ? intro() : pickAvatar();
  });
}
function pickAvatar() {
  app.className = 'scr-title';
  const C = '../s2/u6/detective/assets/chars/';
  app.innerHTML = `<div class="title-bg"></div><div class="title-box">
    <p class="kicker">이번 사건을 맡을 견습 탐정</p><h2>탐정을 골라요</h2>
    <div class="avatars"><button class="av" data-a="girl"><img src="${C}detective-girl.webp" alt=""><b>돋보기 탐정</b></button>
      <button class="av" data-a="boy"><img src="${C}detective-boy.webp" alt=""><b>수첩 탐정</b></button></div></div>`;
  app.querySelectorAll('.av').forEach(b => b.onclick = () => { sfx.tap?.(); S.avatar = b.dataset.a; save(); intro(); });
}
function intro() {
  if (S.done.length || S.seenIntro) return hall();
  S.seenIntro = true; save();
  app.className = 'scr-map';
  app.innerHTML = `<div class="title-bg"></div><div class="dlg">
    <p class="who">괴도 울퉁불퉁의 쪽지</p>
    <p>메달은 옥상 금고에 넣어 두었네. 1층과 2층의 문 열두 개를 모두 열면 옥상으로 가는 길이 열리지.<br>1년 동안 배운 것을 다 기억하는지, 이번엔 제대로 시험해 보게.</p>
    <p class="who hiro">🦎 히로</p><p>이 말투… 어디서 들어 본 것 같은데. 일단 1층 1학기관부터 가 봐요!</p>
    <button class="btn gold big" id="go">1층으로</button></div>`;
  $('#go').onclick = () => { sfx.door?.(); hall(); };
}

// ── 1층 복도 (3D)
const hallCanvas = document.createElement('canvas'); hallCanvas.className = 'hall-cv';
let hallW = null, hallAv = null, hallNear = null;
const DEBUG = /debug/.test(location.search);
function hallStop() { if (hallW) hallW.stop(); }
async function hall(placeId) {
  room = null;
  app.className = 'scr-hall';
  const all = S.done.length === ROOMS.length;
  app.innerHTML = `<div class="hall-head"><b>1층 1학기관</b><span>${S.num ? S.num + '번' : '선생님'} · ${LEVELS[S.level].name} · 열린 방 ${S.done.length}/6</span></div>
    <button class="hud hud-map" aria-label="지도"><img src="img/ic/18-completed-school-map.webp" alt=""></button>
    <button class="hud hud-nb" aria-label="수첩"><img src="img/ui-note.webp" alt=""></button>
    <div id="joy" class="joy"><div class="joy-knob"></div></div>
    <button id="act" class="act hidden"></button>
    ${DEBUG ? '<div class="dbg"></div>' : ''}`;
  app.prepend(hallCanvas);
  $('.hud-map', app).onclick = mapPop;
  $('.hud-nb', app).onclick = notebook;
  try {
    if (!hallW || hallAv !== S.avatar) {
      const { createHall } = await import('./hall.js?v=3');
      hallW = createHall(hallCanvas, {
        avatar: S.avatar || 'girl', isDone: id => S.done.includes(id), allDone: () => S.done.length === ROOMS.length,
        onNear: s => { hallNear = s; renderAct(); }, onStep: () => sfx.step?.(), debug: null,
      });
      hallAv = S.avatar;
      if (S.hallPos) hallW.setPos(S.hallPos.x, S.hallPos.z);
    }
  } catch (e) { console.warn('3D 복도를 열 수 없어 지도로 보여 줘요', e); return map(); }
  hallW.debugEl = $('.dbg', app);
  if (DEBUG) hallW._dbg = setInterval(() => { const a = hallW._actors.player; const d = $('.dbg', app); if (d) d.textContent = `속도 ${a.speed.toFixed(2)} · 재생 ${a.ts.toFixed(2)} · 걷기 비율 ${(a.speed / a.spec.speed).toFixed(2)} · 머리 뼈 ${a.head ? '찾음' : '없음'}`; }, 200);
  if (placeId) hallW.placeAt(placeId);
  hallW.start(); hallW.refresh(); hallNear = null; renderAct();
  bindHallInput();
}
function renderAct() {
  const b = $('#act', app); if (!b) return;
  const s = hallNear;
  if (!s) { b.className = 'act hidden'; return; }
  if (s.id === 'stairs') {
    const all = S.done.length === ROOMS.length;
    b.className = 'act' + (all ? '' : ' locked');
    b.innerHTML = all ? '2층으로 올라가기 ↑' : '🔒 1층 여섯 방을 모두 열면 올라갈 수 있어요';
    b.onclick = () => { if (all) { saveHallPos(); hallStop(); result(); } else sfx.wrong?.(); };
    return;
  }
  const r = ROOMS.find(x => x.id === s.id), d = S.done.includes(r.id);
  b.className = 'act';
  b.innerHTML = `${r.icon} ${r.id} ${r.name} ${d ? '· 열림 ✓' : '들어가기'}`;
  b.onclick = () => { saveHallPos(); hallStop(); sfx.door?.(); enter(r); };
}
function saveHallPos() { if (hallW) { S.hallPos = hallW.getPos(); save(); } }
let keysBound = false; const keys = new Set();
function bindHallInput() {
  const joy = $('#joy', app), knob = joy.querySelector('.joy-knob'); let pid = null;
  const move = e => {
    const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width * 0.36;
    let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; hallW.setInput(dx / R, dy / R);
  };
  joy.addEventListener('pointerdown', e => { unlockAudio(); pid = e.pointerId; joy.setPointerCapture(pid); move(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e); });
  const end = e => { if (e.pointerId !== pid) return; pid = null; knob.style.transform = ''; hallW.setInput(0, 0); };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  let down = null;
  hallCanvas.onpointerdown = e => { down = { x: e.clientX, y: e.clientY }; };
  hallCanvas.onpointerup = e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12) hallW.tap(e.clientX, e.clientY); down = null; };
  if (keysBound) return; keysBound = true;
  const upd = () => { if (!hallW || app.className !== 'scr-hall') return; let x = 0, z = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) x--; if (keys.has('ArrowRight') || keys.has('d')) x++;
    if (keys.has('ArrowUp') || keys.has('w')) z--; if (keys.has('ArrowDown') || keys.has('s')) z++; hallW.setInput(x, z); };
  addEventListener('keydown', e => { if (app.className !== 'scr-hall') return; keys.add(e.key); upd(); if (e.key === 'Enter' || e.key === ' ') $('#act:not(.hidden)', app)?.click(); });
  addEventListener('keyup', e => { keys.delete(e.key); upd(); });
}
// C3 지도: 열린 방에 체크 표시
const MAP_PIN = { '1-1': [25, 21], '1-2': [49, 21], '1-3': [74, 21], '1-4': [23, 64], '1-5': [49, 64], '1-6': [75, 64] };
function mapPop() {
  sfx.page?.();
  const p = document.createElement('div'); p.className = 'pop';
  p.innerHTML = `<div class="pop-card wide map-card"><p class="pop-title">1층 1학기관 지도</p>
    <div class="map-img"><img src="img/map1.webp" alt="">${ROOMS.map(r => `<span class="pin ${S.done.includes(r.id) ? 'ok' : ''}" style="left:${MAP_PIN[r.id][0]}%;top:${MAP_PIN[r.id][1]}%">${S.done.includes(r.id) ? '✓' : r.id}</span>`).join('')}</div>
    <button class="btn gold" id="ok">닫기</button></div>`;
  app.appendChild(p); $('#ok', p).onclick = () => p.remove();
}

// ── 1층 지도 (3D를 열 수 없는 기기에서 대신 보여 줘요)
function map() {
  room = null;
  app.className = 'scr-map';
  const all = S.done.length === ROOMS.length;
  app.innerHTML = `<div class="map-head"><b>1층 1학기관</b><span>${S.num ? S.num + '번' : '선생님'} · ${LEVELS[S.level].name} · 열린 방 ${S.done.length}/6 · 🔑 ${S.done.length}</span>
      <button class="btn ghost sm" id="nb">📒 수첩</button></div>
    <div class="map-grid">${ROOMS.map((r, i) => {
      const d = S.done.includes(r.id);
      return `<button class="room-card ${d ? 'done' : ''}" data-i="${i}" style="background-image:url(img/r${r.id}.webp)">
        <span class="rc-tag">${r.id}</span><span class="rc-name">${r.icon} ${r.name}</span><span class="rc-unit">${r.unit}</span>${d ? '<span class="rc-ok">열림 ✓</span>' : ''}</button>`;
    }).join('')}</div>
    <div class="map-foot">${all ? '<button class="btn gold big" id="fin">2층 계단 문 열기 →</button>' : '<span>여섯 방을 모두 열면 2층 계단 문이 열려요. (2층은 아직 준비 중)</span>'}</div>`;
  app.querySelectorAll('.room-card').forEach(b => b.onclick = () => { sfx.door?.(); enter(ROOMS[+b.dataset.i]); });
  app.querySelector('#nb').onclick = notebook;
  if (all) app.querySelector('#fin').onclick = result;
}
const back = id => (hallW ? hall(id) : map());

// ── 방
function enter(r) { room = r; wall = 0; app.className = 'scr-room'; drawRoom(); }
function drawRoom(dir = 0) {
  const r = room, v = V[r.id], spots = r.spots(v, S.level);
  app.innerHTML = `<div class="wall ${dir ? 'turn' + (dir > 0 ? 'R' : 'L') : ''}" style="background-image:url(img/r${r.id}.webp);background-position:${POS[wall]}"></div>
    <button class="hud nav-l" aria-label="왼쪽 벽"><img src="img/ui-left.webp" alt=""></button><button class="hud nav-r" aria-label="오른쪽 벽"><img src="img/ui-right.webp" alt=""></button>
    <button class="hud hud-nb" aria-label="수첩"><img src="img/ui-note.webp" alt=""></button><button class="hud hud-hint" aria-label="히로 힌트"><img src="img/ui-hiro.webp" alt=""></button>
    <div class="slots">${[0, 1, 2, 3, 4, 5].map(i => { const it = S.items[i]; return `<div class="slot">${it ? `<span title="${ITEMS[it][1]}">${ITEMS[it][0]}</span>` : ''}</div>`; }).join('')}</div>
    <div class="room-head"><button class="btn ghost sm" id="out">← 복도</button><b>${r.id} ${r.name}</b><span>${WALLS[wall]}</span></div>
    ${S.num === 0 ? `<div class="ans">정답: ${r.answer(v)}</div>` : ''}`;
  const w = $('.wall', app);
  for (const sp of spots.filter(s => s.wall === wall)) {
    if (sp.label) {
      const l = document.createElement('div'); l.className = 'label ' + (sp.label.cls || ''); place(l, sp.label.box); l.innerHTML = `<div>${sp.label.html}</div>`; w.appendChild(l);
    }
    if (sp.sprite) {
      const im = document.createElement('img'); im.className = 'sprite'; im.dataset.name = sp.name; im.src = `img/o-${sp.img}-closed.webp`; place(im, sp.box);
      if (S.opened[r.id + sp.name]) im.src = `img/o-${sp.openImg || sp.img + '-open'}.webp`;
      w.appendChild(im);
    }
    if (sp.kind === 'measure') w.appendChild(trapezoid(sp.trap));
    const h = document.createElement('button');
    h.className = 'spot' + (S.level === 0 && sp.kind !== 'decoy' ? ' glow' : '');
    place(h, sp.box); h.setAttribute('aria-label', sp.name || '물건'); h.dataset.kind = sp.kind; if (sp.key) h.dataset.key = sp.key;
    h.onclick = () => tapSpot(sp);
    w.appendChild(h);
  }
  $('.nav-l', app).onclick = () => { wall = (wall + 3) % 4; sfx.whoosh?.(); drawRoom(-1); };
  $('.nav-r', app).onclick = () => { wall = (wall + 1) % 4; sfx.whoosh?.(); drawRoom(1); };
  $('.hud-nb', app).onclick = notebook;
  $('.hud-hint', app).onclick = hint;
  $('#out', app).onclick = () => { sfx.door?.(); back(r.id); };
}
function place(el, [x, y, w, h]) { Object.assign(el.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' }); }

// 평면도 위 사다리꼴 (학생마다 크기가 달라요)
function trapezoid(V) {
  const gx = 35.6, gy = 16.2, cw = 36.4 / 12, ch = 62.6 / 12;
  const x0 = gx + cw * Math.floor((12 - V.b) / 2), y1 = gy + ch * (2 + V.h), y0 = gy + ch * 2;
  const off = Math.floor((V.b - V.t) / 2);
  const pts = [[x0 + cw * off, y0], [x0 + cw * (off + V.t), y0], [x0 + cw * V.b, y1], [x0, y1]];
  const d = document.createElement('div'); d.className = 'trap';
  d.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="rgba(90,140,220,.18)" stroke="#1d3f8f" stroke-width=".45" vector-effect="non-scaling-stroke"/></svg>`;
  return d;
}

function tapSpot(sp) {
  const r = room, v = V[r.id];
  sfx.tap?.();
  if (sp.kind === 'decoy') return toast(sp.text);
  if (sp.kind === 'note') { addFact(r.id, sp.fact); return; }
  if (sp.kind === 'measure') {
    if (S.level > 0 && !S.items.includes('ruler')) return toast('길이를 잴 도구가 필요해요. 계산실 어딘가에 있지 않을까요?');
    addFact(r.id, `평면도: 아랫변 ${sp.trap.b}칸 = ${sp.trap.b}m (한 칸 1m)`);
    return popup({ icon: '📏', html: `자로 재 보니 아랫변은 <b class="num">${sp.trap.b}</b>칸이에요.<br><small>평면도 한 칸은 1m예요.</small>` });
  }
  if (sp.kind === 'puzzle') return openPuzzle(sp);
  if (sp.need) { const m = sp.need(api0); if (m) return toast(m); }
  // reveal
  S.opened[r.id + sp.name] = true;
  if (sp.flag) S.flags[sp.flag] = true;
  addItem(sp.item); addFact(r.id, sp.fact); save();
  popup({ img: sp.img, openImg: sp.openImg, html: sp.html, pizza: sp.pizza, title: sp.name });
  if (sp.sprite) { const im = [...app.querySelectorAll('.sprite')].find(x => x.dataset.name === sp.name); if (im) im.src = `img/o-${sp.openImg || sp.img + '-open'}.webp`; }
}
const api0 = { roomSolved: id => S.done.includes(id) };

function popup({ img, openImg, html, pizza, icon, title: t }) {
  const p = document.createElement('div'); p.className = 'pop';
  p.innerHTML = `<div class="pop-card">${t ? `<p class="pop-title">${t}</p>` : ''}
    ${img ? `<div class="pop-img"><img src="img/o-${img}-closed.webp" alt="">${pizza ? pizzaSvg(...pizza) : ''}</div>` : icon ? `<div class="pop-icon">${icon}</div>` : ''}
    <div class="pop-txt">${html}</div><button class="btn gold" id="ok">확인</button></div>`;
  app.appendChild(p);
  if (img) setTimeout(() => { $('img', p).src = `img/o-${openImg || img + '-open'}.webp`; p.classList.add('opened'); sfx.event?.(); }, 380);
  else sfx.event?.();
  $('#ok', p).onclick = () => p.remove();
}
function pizzaSvg(n, d) {
  let s = '';
  for (let i = 0; i < d; i++) {
    const a0 = (i / d) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / d) * Math.PI * 2 - Math.PI / 2;
    const p = (a, r = 40) => `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
    s += i < n ? `<path d="M50,50 L${p(a0)} A40,40 0 0 1 ${p(a1)} Z" fill="#f4c35a" stroke="#c9822d" stroke-width="1.2"/><circle cx="${50 + 24 * Math.cos((a0 + a1) / 2)}" cy="${50 + 24 * Math.sin((a0 + a1) / 2)}" r="3.4" fill="#e0533a"/>`
      : `<path d="M50,50 L${p(a0)} A40,40 0 0 1 ${p(a1)} Z" fill="none" stroke="#b77a3d" stroke-dasharray="2 2" stroke-width=".8"/>`;
  }
  return `<svg class="pizza" viewBox="0 0 100 100">${s}</svg>`;
}

// ── 퍼즐
function openPuzzle(sp) {
  const r = room, v = V[r.id];
  if (S.solved[r.id]?.[sp.key]) return toast('이미 풀었어요!');
  const pz = document.createElement('div'); pz.className = 'pz';
  pz.innerHTML = `<div class="pz-bg" style="background-image:url(img/l${r.id}.webp)"></div><div class="pz-ov"></div>
    <div class="pz-panel"></div><button class="btn ghost sm pz-x">← 돌아가기</button>${S.num === 0 ? `<div class="ans">정답: ${r.answer(v)}</div>` : ''}`;
  app.appendChild(pz);
  const panel = $('.pz-panel', pz), ov = $('.pz-ov', pz);
  const close = () => pz.remove();
  $('.pz-x', pz).onclick = close;
  const P = {
    V: v, L: S.level, R: seeded(`${S.num}|${r.id}|opts`), el: panel,
    panel(h) { panel.innerHTML = h + '<p class="msg"></p>'; lockCheck(); },
    overlay(cls, box) { const d = document.createElement('div'); d.className = 'ov ' + cls; place(d, box); ov.appendChild(d); return d; },
    has: it => S.items.includes(it), flag: f => !!S.flags[f],
    solved: k => !!S.solved[r.id]?.[k], roomSolved: id => S.done.includes(id),
    sfx: n => sfx[n]?.(),
    say(m) { const e = $('.msg', panel); if (e) { e.className = 'msg'; e.innerHTML = m; } },
    good(m) { const e = $('.msg', panel); if (e) { e.className = 'msg ok'; e.innerHTML = m; } S.streak = 0; sfx.unlock?.(); },
    bad(m) {
      S.wrong[r.id] = (S.wrong[r.id] || 0) + 1; S.streak++; sfx.wrong?.();
      const e = $('.msg', panel); if (e) { e.className = 'msg no'; e.innerHTML = m; }
      if (S.streak >= 3) { S.streak = 0; S.lockUntil = Date.now() + 30000; lockCheck(); }
      save();
    },
    close(m) { close(); toast(m); },
    done() {
      (S.solved[r.id] ||= {})[sp.key] = true; S.streak = 0; save(); sfx.unlock?.();
      close();
      const keys = Object.keys(r.puzzles);
      if (keys.every(k => S.solved[r.id][k])) finishRoom(); else toast('찰칵! 하나가 풀렸어요. 아직 잠긴 곳이 남았어요.');
    },
  };
  function lockCheck() {
    const left = Math.ceil((S.lockUntil - Date.now()) / 1000);
    let l = $('.lock', pz);
    if (left > 0) {
      if (!l) { l = document.createElement('div'); l.className = 'lock'; pz.appendChild(l); }
      l.innerHTML = `🔒 세 번 연속 틀려서 자물쇠가 잠겼어요<br><b>${left}초</b> 뒤에 다시 해 봐요`;
      setTimeout(lockCheck, 500);
    } else if (l) l.remove();
  }
  r.puzzles[sp.key](P);
  if (S.level === 0 && document.body.contains(pz)) {
    const k = document.createElement('div'); k.className = 'known'; k.innerHTML = `📒 ${r.known(v)}`; pz.appendChild(k);
  }
}

function finishRoom() {
  const r = room;
  if (!S.done.includes(r.id)) S.done.push(r.id);
  save(); sfx.fanfare?.();
  const p = document.createElement('div'); p.className = 'pop';
  p.innerHTML = `<div class="pop-card clue"><p class="pop-title">🔑 ${r.name} 문이 열렸어요!</p>
    <div class="pop-icon">${r.clue.img ? `<img class="clue-img" src="img/ic/${r.clue.img}.webp" alt="">` : r.clue.icon}</div><p class="pop-sub">숨은 단서 · ${r.clue.title}</p>
    <div class="pop-txt">${r.clue.text}</div><button class="btn gold" id="ok">복도로 돌아가기</button></div>`;
  app.appendChild(p);
  $('#ok', p).onclick = () => back(r.id);
}

// ── 히로 힌트
function hint() {
  const r = room, i = S.hintIdx[r.id] || 0, hs = r.hints(V[r.id]);
  const p = document.createElement('div'); p.className = 'pop';
  const cost = S.level > 0 ? '<small>힌트를 보면 기록 시간에 2분이 더해져요.</small>' : '';
  const shown = hs.slice(0, i).map((h, k) => `<li><b>힌트 ${k + 1}</b> ${h}</li>`).join('');
  p.innerHTML = `<div class="pop-card"><p class="pop-title">🦎 히로의 힌트</p><ul class="hints">${shown || '<li>아직 본 힌트가 없어요.</li>'}</ul>
    ${i < hs.length ? `<button class="btn gold" id="more">힌트 ${i + 1} 보기</button>${cost}` : '<p>힌트를 다 봤어요!</p>'}<button class="btn ghost" id="ok">닫기</button></div>`;
  app.appendChild(p);
  $('#ok', p).onclick = () => p.remove();
  const m = $('#more', p);
  if (m) m.onclick = () => { S.hintIdx[r.id] = i + 1; S.hints++; save(); sfx.page?.(); p.remove(); hint(); };
}

// ── 수첩
function notebook() {
  sfx.page?.();
  const p = document.createElement('div'); p.className = 'pop';
  const body = ROOMS.filter(r => S.facts[r.id]?.length || S.done.includes(r.id)).map(r =>
    `<div class="nb-room"><b>${r.id} ${r.name}</b>${(S.facts[r.id] || []).map(f => `<p>· ${f}</p>`).join('')}${S.done.includes(r.id) ? `<p class="nb-clue">${r.clue.img ? `<img class="ic" src="img/ic/${r.clue.img}.webp" alt="">` : r.clue.icon} ${r.clue.title}</p>` : ''}</div>`).join('');
  p.innerHTML = `<div class="pop-card wide"><p class="pop-title">📒 탐정 수첩</p><div class="nb">${body || '<p>아직 적은 단서가 없어요. 방을 둘러보며 물건을 탭해 봐요.</p>'}</div>
    <div class="nb-items">${S.items.map(i => `<span>${ITEMS[i][0]} ${ITEMS[i][1]}</span>`).join('')}</div><button class="btn gold" id="ok">닫기</button></div>`;
  app.appendChild(p);
  $('#ok', p).onclick = () => p.remove();
}

// ── 결과 (C8)
function result() {
  if (!S.endAt) { S.endAt = Date.now(); save(); }
  sfx.fanfare?.();
  const t = elapsed(), bi = S.hints <= 2 ? 0 : S.hints <= 5 ? 1 : 2, names = ['금 배지', '은 배지', '동 배지'];
  const SH = [[9.9, 28.7], [21.5, 28.7], [32.9, 28.7]];
  app.className = 'scr-result';
  app.innerHTML = `<img class="full" src="img/result.webp" alt="">
    ${SH.map((p, i) => `<div class="shield ${i === bi ? 'on' : 'off'}" style="left:${p[0]}%;top:${p[1]}%">${i === bi ? `<img src="img/ic/E6-${['gold', 'silver', 'bronze'][i]}.webp" alt="">` : ''}</div>`).join('')}
    <div class="res-badge">${names[bi]}</div>
    <div class="res-box" style="left:9.4%"><small>기록</small><b>${mmss(t)}</b></div>
    <div class="res-box" style="left:27.3%"><small>힌트</small><b>${S.hints}번</b></div>
    <div class="res-paper"><p class="rp-title">1층 1학기관 통과! · ${S.num ? S.num + '번' : '선생님'} · ${LEVELS[S.level].name}</p>
      <table class="restbl"><tr><th>방</th><th>단원</th><th>틀린 횟수</th></tr>
      ${ROOMS.map(r => `<tr><td>${r.icon} ${r.name}</td><td>${r.unit}</td><td>${S.wrong[r.id] || 0}</td></tr>`).join('')}</table>
      <p class="rp-foot">2층 2학기관은 다음 테스트판에서 이어져요.</p></div>
    <button class="btn gold res-again" id="again">처음으로</button>`;
  $('#again').onclick = title;
}

title();
window.__final = { get S() { return S; }, get V() { return V; }, map, hall, result, enter: i => enter(ROOMS[i]), ROOMS, get hallW() { return hallW; } };
