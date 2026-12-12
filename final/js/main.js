import { ROOMS } from './rooms.js?v=11';
import { ROOMS2 } from './rooms2.js?v=11';
import { seeded, fr } from './math.js?v=11';
import { sfx, unlockAudio } from '../../s2/u6/detective/js/audio.js';
import { unlock as unlockSnd, startBgm, stopBgm, fx, openSound } from './snd.js?v=11';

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
const ALL = [...ROOMS, ...ROOMS2];
const FLOOR = { 1: ROOMS, 2: ROOMS2 };
const FNAME = { 1: '1층 1학기관', 2: '2층 2학기관' };
const ITEMS = { paren: ['<b class="paren">( )</b>', '괄호 카드'], ruler: [ic('it-item-ruler'), '자'], ticket: [ic('it-item-group-ticket'), '단체 승차권'], cup: [ic('it-item-measuring-cup'), '계량컵'], mirror: [ic('it-item-hand-mirror'), '손거울'], tape: [ic('it-item-packing-tape'), '포장 테이프'] };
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
  return { num, level, t0: Date.now(), done: [], solved: {}, facts: {}, items: [], flags: {}, opened: {}, hints: 0, hintIdx: {}, wrong: {}, streak: 0, lockUntil: 0, endAt: 0, floor: 1 };
}
function makeVars() {
  V = {};
  for (const r of ALL) V[r.id] = r.gen(seeded(`${S.num}|${today}|${S.level}|${r.id}`));
  // 옥상 금고 번호 = ★ 세 방(계산실 목표 수, 물탱크 수문 번호, 설계실 넓이)의 평균. 수문 번호는 나누어떨어지게 골라요.
  const R = seeded(`${S.num}|${today}|${S.level}|plate`), T = V['1-1'].T, A = V['1-6'].A;
  const ok = []; for (let n = 10; n <= 60; n++) if ((T + n + A) % 3 === 0) ok.push(n);
  V['1-5'].plate = R.pick(ok); V.meta = (T + V['1-5'].plate + A) / 3;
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
    <button class="btn gold big start" id="start">START</button>`;
  // 표지 배경음악: 브라우저는 첫 터치 뒤에만 소리를 내 줘요
  startBgm(); app.onpointerdown = () => { unlockAudio(); startBgm(); };
  $('#start').onclick = () => { unlockAudio(); startBgm(); sfx.whoosh?.(); pickLevel(DEV); };
}
// 번호 고르기 없이, 태블릿마다 숫자 씨앗을 하나 정해 두어요 (아이마다 문제 숫자가 달라요)
const DEV = (() => { try { let d = +localStorage.getItem('final-device'); if (!d) { d = 100 + Math.floor(Math.random() * 9900); localStorage.setItem('final-device', d); } return d; } catch (e) { return 100 + Math.floor(Math.random() * 9900); } })();
const who = () => (S.num === 0 ? '선생님 테스트' : '견습 탐정');
// C2 난이도 선택: 책상 위 배지 세 개를 탭해요
const BADGE_BOX = [[15.6, 37, 16, 33], [37.8, 31, 20.4, 40], [63, 25, 26.4, 47]];
function pickLevel(num) {
  app.className = 'scr-level';
  app.innerHTML = `<img class="full" src="img/level.webp" alt="">
    <div class="level-head"><p class="kicker">${num ? '견습 탐정의 졸업 시험' : '선생님 테스트 계정 (정답이 보여요)'}</p><h2>난이도 배지를 골라요</h2></div>
    ${LEVELS.map((l, i) => `<button class="badge-hit" data-l="${i}" style="left:${BADGE_BOX[i][0]}%;top:${BADGE_BOX[i][1]}%;width:${BADGE_BOX[i][2]}%;height:${BADGE_BOX[i][3]}%"></button>
      <div class="badge-cap" style="left:${BADGE_BOX[i][0] + BADGE_BOX[i][2] / 2}%"><b>${l.name}</b><small>${l.desc}</small></div>`).join('')}
    <button class="btn ghost sm level-back" id="back">← 처음으로</button>
    <button class="btn ghost sm level-test" id="test">${num ? '선생님 테스트' : '학생 모드로'}</button>`;
  $('#back').onclick = title;
  $('#test').onclick = () => { sfx.tap?.(); pickLevel(num ? 0 : DEV); };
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
// ── 대화창: 초상화 + 이름표 + 한 글자씩 나오는 말풍선 + 말소리 (탐정 사무소 1·2편과 같은 방식)
const CH = '../s2/u6/detective/assets/chars/';
const PEOPLE = {
  hiro: { name: '히로', img: CH + 'hiro.webp', pitch: 1.35 },
  bueong: { name: '부엉 교장', img: CH + 'bueong-principal.webp', pitch: 0.8 },
  radio: { name: '고르니 탐정 (무전)', img: CH + 'goreuni.webp', pitch: 0.7 },
  goreuni: { name: '고르니 탐정', img: CH + 'goreuni.webp', pitch: 0.7 },
  guri: { name: '구리', img: CH + 'guri.webp', pitch: 0.85 },
  doto: { name: '도토', img: CH + 'doto.webp', pitch: 1.15 },
  nyang: { name: '냥냥 선생님', img: CH + 'nyangnyang.webp', pitch: 1.05 },
  narr: { name: '', img: null, pitch: 1 },
};
const personOf = w => (w === 'player' ? { name: '견습 탐정', img: CH + `detective-${S.avatar || 'girl'}.webp`, pitch: S.avatar === 'boy' ? 0.95 : 1.1 } : PEOPLE[w] || PEOPLE.narr);
function letter(text, head = '괴도의 쪽지') {
  return new Promise(res => {
    sfx.page?.();
    const o = document.createElement('div'); o.className = 'talk-ov';
    o.innerHTML = `<div class="letter"><div class="seal"></div><div class="letter-head">${head}</div><p>${text}</p><div class="tap">화면을 누르면 닫혀요</div></div>`;
    app.appendChild(o); o.onclick = () => { sfx.tap?.(); o.remove(); res(); };
  });
}
async function say(lines, { last } = {}) {
  const box = document.createElement('div'); box.className = 'talk';
  box.innerHTML = `<div class="tk-pt"><img alt=""><div class="tk-name"></div></div><div class="tk-bubble"><p></p><button class="tk-next">계속 ▶</button></div>`;
  for (let n = 0; n < lines.length; n++) {
    const L = lines[n];
    if (L.sfx) sfx[L.sfx]?.();
    if (L.letter) { box.remove(); await letter(L.letter, L.head); continue; }
    if (!box.isConnected) app.appendChild(box);
    const p = personOf(L.who), im = box.querySelector('img'), nm = box.querySelector('.tk-name'), el = box.querySelector('p'), nx = box.querySelector('.tk-next');
    box.classList.toggle('noimg', !p.img); if (p.img) im.src = p.img;
    nm.textContent = p.name; nm.style.display = p.name ? '' : 'none';
    nx.textContent = n === lines.length - 1 && last ? last : '계속 ▶';
    box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
    await new Promise(res => {
      const text = L.text; let i = 0; el.textContent = '';
      let iv = setInterval(() => {
        i++; el.textContent = text.slice(0, i);
        if (i % 2 === 0 && text[i - 1] !== ' ') sfx.blip?.(p.pitch);
        if (i >= text.length) { clearInterval(iv); iv = null; }
      }, 32);
      box.onclick = () => {
        if (iv) { clearInterval(iv); iv = null; el.textContent = text; return; }
        sfx.tap?.(); res();
      };
    });
  }
  box.remove();
}

// 알림 글을 대화창용 글자로 바꿔요 (분수는 3/4처럼)
const plain = h => String(h).replace(/<span class="fr"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, ' $1/$2').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/ +/g, ' ').trim();
let talking = Promise.resolve();
const talk = (m, who = 'hiro', snd) => (talking = talking.then(() => say([{ who, text: plain(m), sfx: snd }])));

function intro() {
  app.onpointerdown = null; stopBgm(2);
  if (S.done.length || S.seenIntro) return hall();
  S.seenIntro = true; save();
  app.className = 'scr-map';
  app.innerHTML = `<img class="full" src="img/cover-still.webp" alt="">`;
  say([
    { who: 'bueong', text: '탐정님, 큰일 났어요! 내일 졸업식에 쓸 졸업 메달이 사라졌어요. 대신 이 쪽지가 남아 있었어요.', sfx: 'event' },
    { letter: '메달은 옥상 금고에 넣어 두었네.\n1층과 2층의 문 열두 개를 모두 열면 옥상으로 가는 길이 열리지.\n1년 동안 배운 것을 다 기억하는지, 이번엔 제대로 시험해 보게.' },
    { who: 'hiro', text: '“시험해 보게”…? 이 말투, 어디서 들어 본 것 같은데 말이죠.' },
    { who: 'player', text: '일단 1층 1학기관부터 가 보자, 히로!' },
  ], { last: '1층으로 ▶' }).then(() => { sfx.door?.(); hall(); });
}

// ── 1층 복도 (3D)
let hallCanvas = document.createElement('canvas'); hallCanvas.className = 'hall-cv';
let hallW = null, hallAv = null, hallNear = null;
const DEBUG = /debug/.test(location.search);
function hallStop() { if (hallW) hallW.stop(); }
async function hall(placeId) {
  app.onpointerdown = null; stopBgm();
  room = null;
  app.className = 'scr-hall';
  const f = S.floor || 1, rs = FLOOR[f], n = rs.filter(r => S.done.includes(r.id)).length;
  app.innerHTML = `<div class="hall-head f${f}"><b>${FNAME[f]}</b><span>${who()} · ${LEVELS[S.level].name} · 열린 방 ${n}/6 · 전체 ${S.done.length}/12</span></div>
    <button class="hud hud-map" aria-label="지도"><img src="img/ic/18-completed-school-map.webp" alt=""></button>
    <button class="hud hud-nb" aria-label="수첩"><img src="img/ui-note.webp" alt=""></button>
    <div id="joy" class="joy"><div class="joy-knob"></div></div>
    <button id="act" class="act hidden"></button>
    ${DEBUG ? '<div class="dbg"></div>' : ''}`;
  app.prepend(hallCanvas);
  $('.hud-map', app).onclick = mapPop;
  $('.hud-nb', app).onclick = notebook;
  const floorDone = () => FLOOR[S.floor || 1].every(r => S.done.includes(r.id));
  try {
    if (!hallW || hallAv !== S.avatar) {
      const { createHall } = await import('./hall.js?v=11');
      hallW = createHall(hallCanvas, {
        avatar: S.avatar || 'girl', floor: f, isDone: id => S.done.includes(id), allDone: () => (S.floor === 2 ? S.done.length === ALL.length : floorDone()),
        onNear: s => { hallNear = s; renderAct(); }, onStep: () => sfx.step?.(), debug: null,
      });
      hallAv = S.avatar;
      if (S.hallPos && S.hallPos.f === f && !placeId) hallW.setPos(S.hallPos.x, S.hallPos.z);
    } else hallW.setFloor(f);
  } catch (e) { console.warn('3D 복도를 열 수 없어 지도로 보여 줘요', e); noGL = true; return map(); }
  hallW.debugEl = $('.dbg', app);
  if (DEBUG) hallW._dbg = setInterval(() => { const a = hallW._actors.player; const d = $('.dbg', app); if (d) d.textContent = `속도 ${a.speed.toFixed(2)} · 재생 ${a.ts.toFixed(2)} · 걷기 비율 ${(a.speed / a.spec.speed).toFixed(2)} · 머리 뼈 ${a.head ? '찾음' : '없음'}`; }, 200);
  if (placeId) hallW.placeAt(placeId);
  hallW.start(); hallW.refresh(); hallNear = null; renderAct();
  bindHallInput();
}
function goFloor(f) {
  saveHallPos(); S.floor = f; save(); sfx.door?.();
  hall(f === 2 ? 'down' : 'stairs').then(() => {
    if (f === 2 && !S.seen2) { S.seen2 = true; save(); hallStop(); say([{ who: 'hiro', text: '여기가 2층 2학기관이에요! 2학기에 배운 것들로 잠긴 방이 여섯 개래요.' }, { who: 'radio', text: '콜록… 자네, 1층을 벌써 다 열었군. 2층 방들도 꼼꼼히 살펴보게. 단서는 늘 가까이 있다네.', sfx: 'blip' }]).then(() => hallW?.start()); }
    else talk(f === 2 ? '2층 2학기관에 올라왔어요!' : '1층 1학기관으로 내려왔어요.');
  });
}
function renderAct() {
  const b = $('#act', app); if (!b) return;
  const s = hallNear, f = S.floor || 1;
  if (!s) { b.className = 'act hidden'; return; }
  if (s.id === 'down') {
    b.className = 'act'; b.innerHTML = '1층으로 내려가기 ↓';
    b.onclick = () => goFloor(1); return;
  }
  if (s.id === 'stairs') {
    const ok = f === 1 ? ROOMS.every(r => S.done.includes(r.id)) : S.done.length === ALL.length;
    b.className = 'act' + (ok ? '' : ' locked');
    b.innerHTML = f === 1 ? (ok ? '2층으로 올라가기 ↑' : '🔒 1층 여섯 방을 모두 열면 올라갈 수 있어요')
      : (ok ? '옥상으로 올라가기 ↑' : `🔒 열두 방을 모두 열면 옥상 문이 열려요 (${S.done.length}/12)`);
    b.onclick = () => { if (!ok) return sfx.wrong?.(); if (f === 1) goFloor(2); else { saveHallPos(); hallStop(); sfx.door?.(); roof(); } };
    return;
  }
  const r = ALL.find(x => x.id === s.id), d = S.done.includes(r.id);
  b.className = 'act';
  b.innerHTML = `${r.icon} ${r.id} ${r.name} ${d ? '· 열림 ✓' : '들어가기'}`;
  b.onclick = () => { saveHallPos(); hallStop(); sfx.door?.(); enter(r); };
}
function saveHallPos() { if (hallW) { S.hallPos = { ...hallW.getPos(), f: S.floor || 1 }; save(); } }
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
  const f = S.floor || 1, rs = FLOOR[f];
  const p = document.createElement('div'); p.className = 'pop';
  p.innerHTML = `<div class="pop-card wide map-card"><p class="pop-title">${FNAME[f]} 지도</p>
    <div class="map-img"><img src="img/map${f}.webp" alt="">${rs.map((r, i) => { const pin = Object.values(MAP_PIN)[i], d = S.done.includes(r.id); return `<span class="pin ${d ? 'ok' : ''}" style="left:${pin[0]}%;top:${pin[1]}%">${d ? '✓' : r.id}</span>`; }).join('')}</div>
    <button class="btn gold" id="ok">닫기</button></div>`;
  app.appendChild(p); $('#ok', p).onclick = () => p.remove();
}

// ── 1층 지도 (3D를 열 수 없는 기기에서 대신 보여 줘요)
function map() {
  room = null;
  app.className = 'scr-map';
  const f = S.floor || 1, rs = FLOOR[f], all = rs.every(r => S.done.includes(r.id));
  app.innerHTML = `<div class="map-head"><b>${FNAME[f]}</b><span>${who()} · ${LEVELS[S.level].name} · 열린 방 ${rs.filter(r => S.done.includes(r.id)).length}/6 · 🔑 ${S.done.length}</span>
      <button class="btn ghost sm" id="nb">📒 수첩</button></div>
    <div class="map-grid">${rs.map((r, i) => {
      const d = S.done.includes(r.id);
      return `<button class="room-card ${d ? 'done' : ''}" data-i="${i}" style="background-image:url(img/r${r.id}.webp)">
        <span class="rc-tag">${r.id}</span><span class="rc-name">${r.icon} ${r.name}</span><span class="rc-unit">${r.unit}</span>${d ? '<span class="rc-ok">열림 ✓</span>' : ''}</button>`;
    }).join('')}</div>
    <div class="map-foot">${all ? `<button class="btn gold big" id="fin">${f === 1 ? '2층 계단 문 열기 →' : '옥상 문 열기 →'}</button>` : `<span>여섯 방을 모두 열면 ${f === 1 ? '2층 계단' : '옥상'} 문이 열려요.</span>`}${f === 2 ? ' <button class="btn ghost sm" id="dn">1층으로 ↓</button>' : ''}</div>`;
  app.querySelectorAll('.room-card').forEach(b => b.onclick = () => { sfx.door?.(); enter(rs[+b.dataset.i]); });
  app.querySelector('#nb').onclick = notebook;
  if (f === 2) app.querySelector('#dn').onclick = () => { S.floor = 1; save(); map(); };
  if (all) app.querySelector('#fin').onclick = () => { if (f === 1) { S.floor = 2; save(); map(); } else roof(); };
}
let noGL = false;
const back = id => (noGL ? map() : hall(id));

// ── 방
function enter(r) { room = r; wall = 0; app.className = 'scr-room'; drawRoom(); }
function drawRoom(dir = 0) {
  const r = room, v = V[r.id], spots = r.spots(v, S.level);
  app.innerHTML = `<div class="wall ${dir ? 'turn' + (dir > 0 ? 'R' : 'L') : ''}" style="background-image:url(img/r${r.id}.webp);background-position:${POS[wall]}"></div>
    <button class="hud nav-l" aria-label="왼쪽 벽"><img src="img/ui-left.webp" alt=""></button><button class="hud nav-r" aria-label="오른쪽 벽"><img src="img/ui-right.webp" alt=""></button>
    <button class="hud hud-nb" aria-label="수첩"><img src="img/ui-note.webp" alt=""></button><button class="hud hud-hint" aria-label="히로 힌트"><img src="img/ui-hiro.webp" alt=""></button>
    <div class="slots">${[0, 1, 2, 3, 4, 5].map(i => { const it = S.items[i]; return `<div class="slot">${it ? `<span title="${ITEMS[it][1]}">${ITEMS[it][0]}</span>` : ''}</div>`; }).join('')}</div>
    <div class="room-head"><button class="btn ghost sm" id="out">← 복도</button><b>${r.id} ${r.name}</b><span>${WALLS[wall]}</span></div>
    ${S.num === 0 ? `<div class="ans">정답: ${r.answer(v, V)}</div>` : ''}`;
  const w = $('.wall', app);
  for (const sp of spots.filter(s => s.wall === wall)) {
    if (sp.label) {
      const l = document.createElement('div'); l.className = 'label ' + (sp.label.cls || ''); place(l, sp.label.box); l.innerHTML = `<div>${sp.label.html}</div>`; w.appendChild(l);
    }
    if (sp.sprite) {
      const im = document.createElement('img'); im.className = 'sprite'; im.dataset.name = sp.name; im.src = `img/o-${sp.img}-closed.webp`; place(im, sp.box);
      if (S.opened[r.id + sp.name] && !sp.still) im.src = `img/o-${sp.openImg || sp.img + '-open'}.webp`;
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
  if (sp.kind === 'decoy') return talk(sp.text, 'player');
  if (sp.kind === 'note') { addFact(r.id, sp.fact); return; }
  if (sp.kind === 'measure') {
    if (S.level > 0 && !S.items.includes('ruler')) return talk('길이를 잴 도구가 필요해요. 계산실 어딘가에 있지 않을까요?');
    addFact(r.id, `평면도: 아랫변 ${sp.trap.b}칸 = ${sp.trap.b}m (한 칸 1m)`);
    return popup({ icon: '📏', html: `자로 재 보니 아랫변은 <b class="num">${sp.trap.b}</b>칸이에요.<br><small>평면도 한 칸은 1m예요.</small>` });
  }
  if (sp.kind === 'tool') {
    if (S.level > 0 && !S.items.includes(sp.needItem)) return talk(sp.needMsg);
    addFact(r.id, sp.fact); return popup({ icon: '📏', html: sp.html });
  }
  if (sp.kind === 'puzzle') return openPuzzle(sp);
  if (sp.need) { const m = sp.need(api0); if (m) return talk(m); }
  // reveal
  S.opened[r.id + sp.name] = true;
  if (sp.flag) S.flags[sp.flag] = true;
  addItem(sp.item); addFact(r.id, sp.fact); save();
  popup({ img: sp.img, openImg: sp.openImg, html: sp.html, pizza: sp.pizza, title: sp.name, still: sp.still, icon: sp.icon });
  if (sp.sprite && !sp.still) { const im = [...app.querySelectorAll('.sprite')].find(x => x.dataset.name === sp.name); if (im) im.src = `img/o-${sp.openImg || sp.img + '-open'}.webp`; }
}
const api0 = { roomSolved: id => S.done.includes(id) };

function popup({ img, openImg, html, pizza, icon, title: t, still }) {
  const p = document.createElement('div'); p.className = 'pop';
  p.innerHTML = `<div class="pop-card">${t ? `<p class="pop-title">${t}</p>` : ''}
    ${img ? `<div class="pop-img"><img src="img/o-${img}-closed.webp" alt="">${pizza ? pizzaSvg(...pizza) : ''}</div>` : icon ? `<div class="pop-icon">${icon}</div>` : ''}
    <div class="pop-txt">${html}</div><button class="btn gold" id="ok">확인</button></div>`;
  app.appendChild(p);
  if (img && !still) setTimeout(() => { $('img', p).src = `img/o-${openImg || img + '-open'}.webp`; p.classList.add('opened'); openSound(img); }, 380);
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
  if (S.solved[r.id]?.[sp.key]) return talk('여긴 이미 풀었어요!');
  const pz = document.createElement('div'); pz.className = 'pz';
  pz.innerHTML = `<div class="pz-bg" style="background-image:url(img/l${r.id}.webp)"></div><div class="pz-ov"></div>
    <div class="pz-panel"></div><button class="btn ghost sm pz-x">← 돌아가기</button>${S.num === 0 ? `<div class="ans">정답: ${r.answer(v, V)}</div>` : ''}`;
  app.appendChild(pz);
  const panel = $('.pz-panel', pz), ov = $('.pz-ov', pz);
  const close = () => pz.remove();
  $('.pz-x', pz).onclick = close;
  const P = {
    V: v, L: S.level, R: seeded(`${S.num}|${r.id}|opts`), el: panel, all: V, pop: popup,
    panel(h) { panel.innerHTML = h + '<p class="msg"></p>'; lockCheck(); },
    overlay(cls, box) { const d = document.createElement('div'); d.className = 'ov ' + cls; place(d, box); ov.appendChild(d); return d; },
    has: it => S.items.includes(it), flag: f => !!S.flags[f],
    solved: k => !!S.solved[r.id]?.[k], roomSolved: id => S.done.includes(id),
    sfx: n => sfx[n]?.(),
    say(m) { talk(m); },
    good(m) { S.streak = 0; sfx.unlock?.(); talk(m, 'player'); },
    bad(m) {
      S.wrong[r.id] = (S.wrong[r.id] || 0) + 1; S.streak++; sfx.wrong?.();
      talk(m);
      if (S.streak >= 3) { S.streak = 0; S.lockUntil = Date.now() + 30000; lockCheck(); }
      save();
    },
    close(m) { close(); talk(m); },
    done() {
      (S.solved[r.id] ||= {})[sp.key] = true; S.streak = 0; save(); sfx.unlock?.();
      close();
      const keys = Object.keys(r.puzzles);
      if (keys.every(k => S.solved[r.id][k])) finishRoom(); else talk('찰칵! 하나가 풀렸어요. 아직 잠긴 곳이 남았어요.');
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
  const plate = r.id === '1-5' && S.level >= 2;
  if (plate) setTimeout(() => fx.water(), 300);
  if (plate) addFact('1-5', `수문 안쪽 번호판: ${V['1-5'].plate}번 (옥상 ★ 숫자)`);
  const p = document.createElement('div'); p.className = 'pop';
  p.innerHTML = `<div class="pop-card clue"><p class="pop-title">🔑 ${r.name} 문이 열렸어요!</p>
    ${plate ? `<div class="plate"><img src="img/o-1-5-sluice-open.webp" alt=""><span>수문 번호판 <b class="num">${V['1-5'].plate}</b></span></div>` : ''}
    <div class="pop-icon">${r.clue.img ? `<img class="clue-img" src="img/ic/${r.clue.img}.webp" alt="">` : r.clue.icon}</div><p class="pop-sub">숨은 단서 · ${r.clue.title}</p>
    <div class="pop-txt">${r.clue.text}</div><button class="btn gold" id="ok">복도로 돌아가기</button></div>`;
  app.appendChild(p);
  $('#ok', p).onclick = async () => {
    await back(r.id);
    if (FLOOR[S.floor || 1].every(x => S.done.includes(x.id))) {
      hallStop();
      await say(S.floor === 2
        ? [{ who: 'hiro', text: '열두 방을 모두 열었어요! 이제 복도 끝 계단으로 옥상에 올라가요.', sfx: 'unlock' }, { who: 'player', text: '괴도가 누군지, 옥상에서 밝혀 보자.' }]
        : [{ who: 'hiro', text: '1층 방을 모두 열었어요! 복도 끝 계단으로 2층에 올라가요.', sfx: 'unlock' }]);
      hallW?.start();
    }
  };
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
  const body = ALL.filter(r => S.facts[r.id]?.length || S.done.includes(r.id)).map(r =>
    `<div class="nb-room"><b>${r.id} ${r.name}</b>${(S.facts[r.id] || []).map(f => `<p>· ${f}</p>`).join('')}${S.done.includes(r.id) ? `<p class="nb-clue">${r.clue.img ? `<img class="ic" src="img/ic/${r.clue.img}.webp" alt="">` : r.clue.icon} ${r.clue.title}</p>` : ''}</div>`).join('');
  p.innerHTML = `<div class="pop-card wide"><p class="pop-title">📒 탐정 수첩</p><div class="nb">${body || '<p>아직 적은 단서가 없어요. 방을 둘러보며 물건을 탭해 봐요.</p>'}</div>
    <div class="nb-items">${S.items.map(i => `<span>${ITEMS[i][0]} ${ITEMS[i][1]}</span>`).join('')}</div><button class="btn gold" id="ok">닫기</button></div>`;
  app.appendChild(p);
  $('#ok', p).onclick = () => p.remove();
}

// ── 옥상 최종 추리
const SUSPECTS = [
  { id: 'doto', name: '도토', img: 'E3-1-doto', who: '1편의 진짜 괴도' },
  { id: 'bueong', name: '부엉 교장', img: 'E3-2-bueong', who: '졸업식을 준비하는 의뢰인' },
  { id: 'nyang', name: '냥냥 선생님', img: 'E3-3-nyangnyang', who: '졸업 메달을 만든 선생님' },
  { id: 'guri', name: '구리', img: 'E3-4-guri', who: '경비원' },
  { id: 'goreuni', name: '고르니 탐정', img: 'E3-5-goreuni', who: '감기로 늘 무전만 하는 탐정' },
];
// 고르니 탐정을 가리키는 증거: 짧은 발자국, “자네” 메모, 등딱지 자국·그림자, 레시피 카드, 거울 속 등딱지, 감기약, 무전 기록
const GOOD = ['1-2', '1-4', '1-5', '2-1', '2-2', '2-3', '2-5', '2-6'];
const SAY = (who, txt, cls = '') => `<p class="who ${cls}">${who}</p><p>${txt}</p>`;
function roofScene(bg, inner, cls = '') {
  room = null; app.className = 'scr-roof ' + cls;
  app.innerHTML = `<img class="full" src="img/end/${bg}.webp" alt="">${inner}`;
}
function roof() {
  // 옥상 3D 장면을 위해 복도 3D를 잠시 내려놓아요 (태블릿 메모리 아끼기)
  if (hallW) { hallW.dispose(); hallW = null; hallCanvas = document.createElement('canvas'); hallCanvas.className = 'hall-cv'; }
  if (!S.roof) { S.roof = { step: 0 }; save(); }
  sfx.arrive?.();
  const menu = () => {
    roofScene('E1-vault', `<div class="roof-menu"><button class="btn ghost" id="down">← 2층 복도</button><button class="btn gold big" id="go">괴도 지목하기</button></div>`);
    $('#down').onclick = () => { S.floor = 2; save(); back('stairs'); };
    $('#go').onclick = () => { sfx.page?.(); suspects(); };
  };
  roofScene('E1-vault', '');
  if (S.roof.talked) return menu();
  say([
    { who: 'radio', text: '콜록… 자네, 옥상까지 왔군. 이제 마지막이네. 괴도가 누군지 맞혀 보게.', sfx: 'blip' },
    { who: 'hiro', text: '무전기는 여기 의자 위에 있는데… 목소리는 어디서 나는 걸까요?' },
    { who: 'player', text: '열두 방에서 모은 단서 카드로 범인을 밝혀 보자!' },
  ]).then(() => { S.roof.talked = true; save(); menu(); });
}
function suspects() {
  roofScene('E1-vault', `<div class="sus-wrap"><h2 class="sus-title">괴도 울퉁불퉁은 누구일까요?</h2>
    <div class="cards">${SUSPECTS.map(c => `<button class="scard" data-id="${c.id}"><img src="img/end/${c.img}.webp" alt=""><b>${c.name}</b></button>`).join('')}</div>
    <p class="sus-sub">카드를 탭해서 한 명을 지목해요</p></div>`, 'dim');
  app.querySelectorAll('.scard').forEach(b => b.onclick = () => { sfx.tap?.(); evidence(b.dataset.id); });
}
function evidence(sid) {
  const sus = SUSPECTS.find(c => c.id === sid), pick = new Set();
  roofScene('E1-vault', `<div class="roof-panel"><div class="ev-head"><img src="img/end/${sus.img}.webp" alt=""><div><p class="pop-title">${sus.name}을(를) 지목했어요</p><p class="sub">그렇게 생각한 증거 카드 3장을 골라요.</p></div></div>
    <div class="evs">${ALL.map(r => `<button class="ev" data-id="${r.id}"><img src="img/ic/${r.clue.img}.webp" alt=""><b>${r.clue.title}</b><small>${r.id} ${r.name}</small></button>`).join('')}</div>
    <p class="msg"></p><div class="row"><button class="btn ghost" id="re">← 다시 지목</button><button class="btn gold" id="sub" disabled>증거 내기 (0/3)</button></div></div>`, 'dim');
  const msg = $('.msg', app), sub = $('#sub');
  app.querySelectorAll('.ev').forEach(b => b.onclick = () => {
    const id = b.dataset.id; sfx.tap?.();
    if (pick.has(id)) pick.delete(id); else if (pick.size < 3) pick.add(id);
    app.querySelectorAll('.ev').forEach(e => e.classList.toggle('on', pick.has(e.dataset.id)));
    sub.disabled = pick.size !== 3; sub.textContent = `증거 내기 (${pick.size}/3)`;
  });
  $('#re').onclick = suspects;
  sub.onclick = () => {
    const bad = m => { S.wrong.roof = (S.wrong.roof || 0) + 1; save(); sfx.wrong?.(); msg.className = 'msg no'; msg.innerHTML = ''; say([{ who: 'hiro', text: m }]); };
    if (sid === 'doto') return bad('도토 씨는 이번엔 운동장 청소 봉사를 했다고 매점 장부에 적혀 있어요. 1편의 범인이라고 이번에도 범인일까요?');
    if (sid === 'guri') return bad('구리 아저씨도 도토 씨와 함께 봉사 중이었어요.');
    if (sid !== 'goreuni') return bad('쪽지 말투를 다시 읽어 봐요. ‘자네’라고 부르는 사람은 누구였죠?');
    if (![...pick].every(id => GOOD.includes(id))) return bad('말투, 등딱지, 감기약처럼 고르니 탐정만 가리키는 증거를 골라 봐요.');
    sfx.unlock?.(); S.roof.accused = true; save();
    S.level >= 2 ? metaVault() : reveal();
  };
}
// 명탐정: 완성된 지도 + 거꾸로 쓴 쪽지 + 금고 다이얼
function metaVault() {
  const note = '별이 붙은 세 방에서 얻은 수의 평균이 금고 번호일세.';
  let seen = false, d = [0, 0];
  roofScene('E2-mirror-note', `<div class="mnote"><p class="rev">${note}</p></div>
    <div class="mglass ${S.items.includes('mirror') ? '' : 'hide'}"><p>${note}</p></div>
    <div class="roof-side"><p class="pop-title">금고에 쪽지가 붙어 있어요</p>
      <p class="sub">글씨가 거꾸로 쓰여 있어요.</p>
      <button class="btn" id="mir">${ic('04-item-hand-mirror')} 손거울로 비추기</button>
      <button class="btn" id="mp">${ic('18-completed-school-map')} 완성된 학교 지도</button>
      <div class="vdial">${d.map((x, i) => `<div class="dg"><button data-i="${i}" data-s="1">▲</button><b id="d${i}">0</b><button data-i="${i}" data-s="-1">▼</button></div>`).join('')}</div>
      <button class="btn gold" id="open">금고 다이얼 돌리기</button><p class="msg"></p></div>`);
  $('#mir').onclick = () => {
    if (!S.items.includes('mirror')) { sfx.wrong?.(); return talk('거꾸로 쓴 글씨는 거울에 비춰야 읽혀요. 2층 거울방 화장대를 다시 살펴볼까요?'); }
    seen = true; sfx.event?.(); app.classList.add('mirror-on'); addFact('roof', `금고 쪽지: ${note}`);
  };
  $('#mp').onclick = () => {
    sfx.page?.();
    const STAR = { '1-1': 1, '1-5': 1, '1-6': 1 };
    const p = document.createElement('div'); p.className = 'pop';
    p.innerHTML = `<div class="pop-card wide map-card"><p class="pop-title">열쇠 조각 열두 개를 맞춘 지도</p>
      <div class="map-img"><img src="img/map1.webp" alt="">${ROOMS.map((r, i) => { const pin = Object.values(MAP_PIN)[i]; return STAR[r.id] ? `<span class="pin star" style="left:${pin[0]}%;top:${pin[1]}%">★</span>` : ''; }).join('')}</div>
      <p class="sub">★ 계산실 · 물탱크 · 설계실</p><button class="btn gold" id="ok">닫기</button></div>`;
    app.appendChild(p); $('#ok', p).onclick = () => p.remove();
  };
  app.querySelectorAll('.vdial button').forEach(b => b.onclick = () => { const i = +b.dataset.i; d[i] = (d[i] + +b.dataset.s + 10) % 10; $('#d' + i).textContent = d[i]; sfx.tap?.(); });
  $('#open').onclick = () => {
    const m = $('.msg', app);
    if (d[0] * 10 + d[1] === V.meta) { fx.vault(); return reveal(); }
    S.wrong.roof = (S.wrong.roof || 0) + 1; save(); sfx.wrong?.();
    talk(seen ? '금고가 꿈쩍도 안 해요. ★ 방에서 얻은 세 수를 수첩에서 찾아봐요.' : '쪽지에 금고 번호의 단서가 있을 것 같아요.');
  };
}
// 반전: 고르니 탐정 GLB가 금고 뒤에서 걸어 나와요
async function reveal() {
  const LINES = [
    ['goreuni', '허허, 들켰군. 감기는 핑계였네. 1편의 진짜 괴도는 도토였지. 그 사건을 혼자 해결하는 자네를 보고, 2편부터는 내가 괴도 울퉁불퉁의 이름을 빌렸네.'],
    ['goreuni', '자네가 혼자 힘으로 평균과 가능성, 그리고 1년 동안 배운 수학을 다 쓸 수 있는지 시험해 보고 싶었거든. 내 등딱지처럼 울퉁불퉁했던 문제들을 모두 고르게 풀어냈구먼.'],
    ['hiro', '역시! 사건 날마다 감기라니 수상하다 했달까?'],
  ];
  roofScene('E1-vault', `<canvas class="goreuni-cv"></canvas>`);
  let g = null, i = 0;
  const next = () => {
    if (i) return; i = 1;
    say(LINES.map(([who, text], k) => ({ who, text, sfx: k === 0 ? 'event' : null })), { last: '금고 열기 🔓' }).then(() => { g?.stop(); fx.vault(); setTimeout(ending, 700); });
  };
  try {
    const { createGoreuni } = await import('./roof.js?v=11');
    g = createGoreuni($('.goreuni-cv'), { onArrive: () => { sfx.event?.(); setTimeout(next, 900); }, onStep: () => sfx.step?.() });
    g.start(); setTimeout(() => g.walk(), 700);
    setTimeout(() => { if (i === 0) next(); }, 9000);   // 모델이 늦게 뜨는 기기도 이야기는 이어져요
  } catch (e) { console.warn(e); app.querySelector('.full').src = 'img/end/E4-reveal.webp'; next(); }
}
function ending() {
  sfx.fanfare?.();
  roofScene('E5-ending', '');
  say([
    { who: 'bueong', text: '졸업 메달도 찾고, 우리 학교에 정식 탐정도 생겼네요!' },
    { who: 'doto', text: '이번엔 제가 범인 아니었죠? 축하하는 뜻으로 꿀땅콩 과자는 모두에게 고르게 나눠 드릴게요!' },
    { who: 'goreuni', text: '자네, 이제 견습 딱지는 떼게. 내년에는 6학년 사건이 기다리고 있네.' },
    { who: 'player', text: '고르니 탐정님, 1년 동안 고마웠어요!' },
    { who: 'hiro', text: '탐정님, 6학년에도 제가 조수 해도 될까요? …당연하달까?' },
  ], { last: '정식 탐정 배지 받기 🏅' }).then(result);
}

// ── 결과 (C8)
// 결과 종이의 줄 12개 위치(화면 세로 %): 위 여섯 줄 1학기, 아래 여섯 줄 2학기
const RP_LINE = [31.8, 35.85, 39.9, 43.95, 48, 52.05, 57.15, 61.2, 65.25, 69.3, 73.35, 77.4];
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
    <p class="rp-title">졸업 시험 통과! · ${who()} · ${LEVELS[S.level].name}</p>
    ${ALL.map((r, i) => { const w = S.wrong[r.id] || 0; return `<div class="rp-row ${w >= 3 ? 'hi' : ''}" style="top:${RP_LINE[i] - 2.9}%"><span>${r.icon} ${r.name}</span><span>${r.unit}</span><span>${w}번</span></div>`; }).join('')}
    <p class="rp-foot">옥상 추리 틀린 횟수 ${S.wrong.roof || 0}번 · 3번 넘게 틀린 단원은 빨갛게 보여요</p>
    <button class="btn gold res-again" id="again">처음으로</button>`;
  $('#again').onclick = title;
}

title();
window.__final = { get S() { return S; }, finish: () => finishRoom(), get V() { return V; }, map, hall, result, roof: () => roof(), goFloor, enter: i => enter(ALL[i]), ROOMS: ALL, get hallW() { return hallW; } };
