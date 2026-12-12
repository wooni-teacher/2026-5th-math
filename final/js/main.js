import { ROOMS } from './rooms.js';
import { seeded, fr } from './math.js';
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

// ── 시작 화면
function title() {
  app.className = 'scr-title';
  app.innerHTML = `<div class="title-bg"></div><div class="title-box">
    <p class="kicker">탐정 사무소 시리즈 완결편 · 1층 테스트판</p>
    <h1>괴도의 졸업 시험</h1>
    <p class="sub">번호를 고르세요</p>
    <div class="nums">${Array.from({ length: 15 }, (_, i) => `<button class="numb" data-n="${i + 1}">${i + 1}</button>`).join('')}
      <button class="numb teacher" data-n="0">선생님<br>테스트</button></div></div>`;
  app.querySelectorAll('.numb').forEach(b => b.onclick = () => { unlockAudio(); sfx.tap?.(); pickLevel(+b.dataset.n); });
}
function pickLevel(num) {
  app.innerHTML = `<div class="title-bg"></div><div class="title-box">
    <p class="kicker">${num ? num + '번 탐정' : '선생님 테스트 계정 (정답이 보여요)'}</p><h2>난이도를 골라요</h2>
    <div class="levels">${LEVELS.map((l, i) => `<button class="lvl" data-l="${i}"><span class="li">${l.icon}</span><b>${l.name}</b><small>${l.desc}</small></button>`).join('')}</div>
    <button class="btn ghost" id="back">← 번호 다시 고르기</button></div>`;
  app.querySelector('#back').onclick = title;
  app.querySelectorAll('.lvl').forEach(b => b.onclick = () => {
    sfx.page?.();
    S = newState(num, +b.dataset.l);
    try { const old = JSON.parse(localStorage.getItem(key())); if (old && !old.endAt) S = old; } catch (e) {}
    makeVars(); save(); intro();
  });
}
function intro() {
  if (S.done.length || S.seenIntro) return map();
  S.seenIntro = true; save();
  app.className = 'scr-map';
  app.innerHTML = `<div class="title-bg"></div><div class="dlg">
    <p class="who">괴도 울퉁불퉁의 쪽지</p>
    <p>메달은 옥상 금고에 넣어 두었네. 1층과 2층의 문 열두 개를 모두 열면 옥상으로 가는 길이 열리지.<br>1년 동안 배운 것을 다 기억하는지, 이번엔 제대로 시험해 보게.</p>
    <p class="who hiro">🦎 히로</p><p>이 말투… 어디서 들어 본 것 같은데. 일단 1층 1학기관부터 가 봐요!</p>
    <button class="btn gold big" id="go">1층으로</button></div>`;
  app.querySelector('#go').onclick = () => { sfx.door?.(); map(); };
}

// ── 1층 지도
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

// ── 방
function enter(r) { room = r; wall = 0; app.className = 'scr-room'; drawRoom(); }
function drawRoom(dir = 0) {
  const r = room, v = V[r.id], spots = r.spots(v, S.level);
  app.innerHTML = `<div class="wall ${dir ? 'turn' + (dir > 0 ? 'R' : 'L') : ''}" style="background-image:url(img/r${r.id}.webp);background-position:${POS[wall]}"></div>
    <button class="hud nav-l" aria-label="왼쪽 벽"><img src="img/ui-left.webp" alt=""></button><button class="hud nav-r" aria-label="오른쪽 벽"><img src="img/ui-right.webp" alt=""></button>
    <button class="hud hud-nb" aria-label="수첩"><img src="img/ui-note.webp" alt=""></button><button class="hud hud-hint" aria-label="히로 힌트"><img src="img/ui-hiro.webp" alt=""></button>
    <div class="slots">${[0, 1, 2, 3, 4, 5].map(i => { const it = S.items[i]; return `<div class="slot">${it ? `<span title="${ITEMS[it][1]}">${ITEMS[it][0]}</span>` : ''}</div>`; }).join('')}</div>
    <div class="room-head"><button class="btn ghost sm" id="out">← 지도</button><b>${r.id} ${r.name}</b><span>${WALLS[wall]}</span></div>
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
  $('#out', app).onclick = () => { sfx.door?.(); map(); };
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
    <div class="pop-txt">${r.clue.text}</div><button class="btn gold" id="ok">지도로 돌아가기</button></div>`;
  app.appendChild(p);
  $('#ok', p).onclick = () => map();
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

// ── 결과
function result() {
  if (!S.endAt) { S.endAt = Date.now(); save(); }
  sfx.fanfare?.();
  const t = elapsed(), badge = S.hints <= 2 ? ['🥇', '금 배지'] : S.hints <= 5 ? ['🥈', '은 배지'] : ['🥉', '동 배지'];
  app.className = 'scr-map';
  app.innerHTML = `<div class="title-bg"></div><div class="title-box result">
    <p class="kicker">1층 1학기관 통과!</p><h2>${badge[0]} ${badge[1]}</h2>
    <p class="sub">${S.num ? S.num + '번' : '선생님'} · ${LEVELS[S.level].name} · 기록 ${mmss(t)} · 힌트 ${S.hints}번</p>
    <table class="restbl"><tr><th>방</th><th>단원</th><th>틀린 횟수</th></tr>
    ${ROOMS.map(r => `<tr><td>${r.icon} ${r.name}</td><td>${r.unit}</td><td>${S.wrong[r.id] || 0}</td></tr>`).join('')}</table>
    <p class="sub">2층 2학기관은 다음 테스트판에서 이어져요.</p>
    <button class="btn gold big" id="again">처음으로</button></div>`;
  app.querySelector('#again').onclick = title;
}

title();
window.__final = { get S() { return S; }, get V() { return V; }, map, enter: i => enter(ROOMS[i]), ROOMS };
