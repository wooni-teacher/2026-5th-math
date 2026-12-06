import { sfx, unlockAudio, isMuted, setMuted } from './audio.js';
import { A, PEOPLE, SUSPECTS, EVIDENCE, PROLOGUE, OBJECTIVES, ROOMS, FINAL, ENDING, EPILOGUE_LOCK, EPILOGUE_END } from './data.js';

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const EV_ORDER = ['footprint', 'acorn', 'stride', 'paintings', 'tail', 'snack', 'cctv', 'torn'];
const SPOT_ROOM = { gym: 'gym', hall: 'hall', art: 'art', store: 'store', security: 'security' };

/* ---------------- 저장 ---------------- */
const KEY = 'detective-u6-v1';
function fresh() {
  return { avatar: null, stage: 0, evidence: [], out: [], warn: [], seen: {}, hints: 0, hintLv: {}, intro: {}, elapsed: 0, pos: null, done: false, prologue: false };
}
let S = fresh();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return Object.assign(fresh(), s); } catch (e) {} return null; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ---------------- 화면 전환 ---------------- */
let current = 'scr-title';
let busy = false;
async function go(id, setup) {
  sfx.whoosh();
  const fade = $('fade');
  fade.classList.add('on');
  await wait(460);
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  current = id;
  if (setup) await setup();
  if (id === 'scr-world') { ensureWorld().then(w => { w.start(); w.resize(); }); } else if (world) world.stop();
  await wait(80);
  fade.classList.remove('on');
  await wait(420);
}

/* ---------------- 대화 ---------------- */
let dlgResolve = null, typing = null;
function portraitOf(who) { return who === 'player' ? PEOPLE[S.avatar || 'girl'] : PEOPLE[who] || PEOPLE.narr; }
function typeLine(line) {
  return new Promise(resolve => {
    const p = portraitOf(line.who);
    const pt = document.querySelector('#dialog .portrait');
    pt.classList.toggle('empty', !p.img);
    $('dlg-img').src = p.img || '';
    $('dlg-img').style.display = p.img ? '' : 'none';
    $('dlg-name').textContent = p.name; $('dlg-name').style.display = p.name ? '' : 'none';
    const el = $('dlg-text'); el.textContent = '';
    $('dialog').classList.remove('hidden');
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
function dialogTap() {
  if (typing) { typing.finish(); return; }
  if (dlgResolve) { const r = dlgResolve; dlgResolve = null; sfx.tap(); r(); }
}
async function say(lines) {
  for (const line of lines) {
    if (line.sfx && sfx[line.sfx]) sfx[line.sfx]();
    if (line.letter) { $('dialog').classList.add('hidden'); await showLetter(line.letter); continue; }
    await typeLine(line);
  }
  $('dialog').classList.add('hidden');
}

/* ---------------- 쪽지·패널·카드 ---------------- */
function showLetter(text) {
  return new Promise(res => {
    sfx.page();
    $('letter-text').textContent = text;
    const ov = $('letter'); ov.classList.remove('hidden');
    const close = () => { ov.removeEventListener('click', close); ov.classList.add('hidden'); sfx.page(); res(); };
    setTimeout(() => ov.addEventListener('click', close), 300);
  });
}
let panelClose = null;
function showPanel(html, mount) {
  return new Promise(res => {
    sfx.page();
    $('panel-body').innerHTML = html;
    $('panel').classList.remove('hidden');
    if (mount) mount($('panel-body'));
    panelClose = () => { $('panel').classList.add('hidden'); panelClose = null; sfx.page(); res(); };
  });
}
function showCard(id, head = '증거 획득!') {
  return new Promise(res => {
    const e = EVIDENCE[id]; sfx.event();
    document.querySelector('#cardpop .cp-head').textContent = head;
    $('cp-img').src = e.icon; $('cp-name').textContent = e.name; $('cp-text').textContent = e.text;
    const ov = $('cardpop'); ov.classList.remove('hidden');
    const close = () => { ov.removeEventListener('click', close); ov.classList.add('hidden'); sfx.tap(); res(); };
    setTimeout(() => ov.addEventListener('click', close), 400);
  });
}
let toastT = 0;
function toast(msg, ms = 2200) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), ms);
}

/* ---------------- 키패드 ---------------- */
function openKeypad(spec, { onHint } = {}) {
  return new Promise(res => {
    sfx.page();
    $('kp-title').textContent = spec.title; $('kp-q').textContent = spec.q;
    const slots = spec.slots.filter(s => !s.op);
    const vals = slots.map(() => ''); let cur = 0;
    const box = document.querySelector('#keypad .keypad');
    function render() {
      let k = 0;
      $('kp-slots').innerHTML = spec.slots.map(s => {
        if (s.op) return `<div class="op">${s.op}</div>`;
        const i = k++;
        return `<div class="slot ${i === cur ? 'cur' : ''}" data-i="${i}">${s.label ? `<div class="lab">${s.label}</div>` : ''}<div class="val">${vals[i] || ''}</div>${s.suffix ? `<div class="suf">${s.suffix}</div>` : ''}</div>`;
      }).join('');
      $('kp-slots').querySelectorAll('.slot').forEach(el => el.onclick = () => { cur = +el.dataset.i; sfx.tap(); render(); });
    }
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
    $('kp-keys').innerHTML = keys.map(k => `<button class="${k === 'del' ? 'del' : k === 'ok' ? 'ok' : ''}" data-k="${k}">${k === 'del' ? '⌫' : k === 'ok' ? '✓' : k}</button>`).join('')
      + (onHint ? `<button data-k="hint" style="grid-column:span 3;height:48px;font-size:20px;background:#e6f2ee;box-shadow:0 3px 0 #b9d4ca">💡 히로에게 힌트 듣기</button>` : '');
    $('kp-keys').querySelectorAll('button').forEach(b => b.onclick = async () => {
      const k = b.dataset.k;
      if (k === 'hint') { sfx.tap(); $('keypad').classList.add('hidden'); await onHint(); $('keypad').classList.remove('hidden'); return; }
      if (k === 'del') { sfx.key(); if (vals[cur]) vals[cur] = vals[cur].slice(0, -1); else if (cur > 0) { cur--; vals[cur] = vals[cur].slice(0, -1); } render(); return; }
      if (k === 'ok') {
        if (vals.some(v => v === '')) { sfx.wrong(); toast('빈칸을 모두 채워 주세요'); return; }
        const ok = vals.every((v, i) => Number(v) === spec.answer[i]);
        if (ok) {
          sfx.unlock(); box.classList.add('unlocked');
          await wait(700); box.classList.remove('unlocked');
          $('keypad').classList.add('hidden'); res(true);
        } else {
          sfx.wrong(); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
          toast(onHint ? '자물쇠가 꿈쩍도 안 해요. 💡 힌트를 들어 볼까요?' : '다시 생각해 봐요!');
        }
        return;
      }
      sfx.key();
      const len = slots[cur].len || 2;
      if (vals[cur].length >= len) vals[cur] = '';
      vals[cur] += k;
      if (vals[cur].length >= len && cur < slots.length - 1) cur++;
      render();
    });
    $('kp-x').onclick = () => { sfx.tap(); $('keypad').classList.add('hidden'); res(false); };
    render();
    $('keypad').classList.remove('hidden');
  });
}

/* ---------------- 증거 수첩 ---------------- */
function suspectState(id) {
  if (S.out.includes(id)) return 'out';
  if (S.warn.includes(id)) return 'warn';
  return '';
}
function openNotebook() {
  sfx.page();
  $('nb-ev').innerHTML = EV_ORDER.map(id => {
    const has = S.evidence.includes(id), e = EVIDENCE[id];
    return `<button class="ev ${has ? '' : 'empty'}" data-ev="${has ? id : ''}"><img src="${e.icon}" alt="">${has ? e.name : '???'}</button>`;
  }).join('');
  $('nb-sus').innerHTML = SUSPECTS.map(s => {
    const st = suspectState(s.id);
    return `<button class="sus ${st}" data-sus="${s.id}">${st === 'warn' ? '<span class="tag">의심!</span>' : ''}<img src="${PEOPLE[s.id].img}" alt="">${s.name}${st === 'out' ? '<span class="stamp">✕</span>' : ''}</button>`;
  }).join('');
  $('nb-ev').querySelectorAll('[data-ev]').forEach(b => b.onclick = () => { if (b.dataset.ev) showCard(b.dataset.ev, '증거 카드'); });
  $('nb-sus').querySelectorAll('[data-sus]').forEach(b => b.onclick = () => {
    const s = SUSPECTS.find(x => x.id === b.dataset.sus); const st = suspectState(s.id);
    showPanel(`<h3>${s.name} <span style="font-size:18px;color:#6a809a">${s.job}</span></h3>
      <div style="display:flex;gap:18px;align-items:flex-end;flex-wrap:wrap"><img src="${PEOPLE[s.id].img}" style="height:220px">
      <div style="flex:1;min-width:220px;font-size:19px;line-height:1.7">
        <div><b>사건 날 밤의 주장</b><br>${s.claim}</div>
        <div><b>보폭</b> ${s.stride}cm</div><div><b>겉모습</b> ${s.look}</div>
        <div style="margin-top:8px;color:${st === 'out' ? '#2a7c3f' : st === 'warn' ? '#d45d44' : '#6a809a'}">${st === 'out' ? '✔ 용의자에서 제외됐어요' : st === 'warn' ? '⚠ 지금 가장 의심스러운 용의자예요' : '아직 조사 중이에요'}</div>
      </div></div>`);
  });
  const nb = $('notebook'); nb.classList.remove('hidden');
  const f = $('nb-flip'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}

/* ---------------- 시간 ---------------- */
function fmt(sec) { sec = Math.max(0, Math.floor(sec)); return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; }
setInterval(() => {
  if (current === 'scr-title' || current === 'scr-select' || S.done) return;
  if (document.hidden) return;
  S.elapsed++;
  const left = fmt(40 * 60 - S.elapsed);
  $('hud-timer').textContent = left; $('room-timer').textContent = left;
  if (S.elapsed % 5 === 0) { if (world && current === 'scr-world') S.pos = world.getPos(); save(); }
}, 1000);

/* ---------------- 3D 복도 ---------------- */
let world = null, worldPromise = null, near = null;
function ensureWorld() {
  if (worldPromise) return worldPromise;
  worldPromise = import('./world.js').then(({ createWorld }) => {
    world = createWorld($('world'), { avatar: S.avatar || 'girl', onNear: n => { near = n; renderAct(); renderArrive(); }, onStep: () => sfx.step() });
    world.setStage(S.stage);
    if (S.pos) world.setPos(S.pos.x, S.pos.z);
    return world;
  }).catch(err => { console.error(err); toast('3D 화면을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', 5000); throw err; });
  return worldPromise;
}
function renderArrive() {
  const box = $('arrive');
  if (!near || current !== 'scr-world') { box.classList.remove('on'); return; }
  let img, no, name, sub, state, locked;
  if (near.id === 'trophy') { img = A + 'art/room0-trophy.webp'; no = '출발한 곳'; name = '트로피실'; sub = '괴도가 잠가 버린 방'; state = '🔒 잠김'; locked = true; }
  else {
    const room = ROOMS[SPOT_ROOM[near.id]];
    img = room.bg; no = near.id === 'hall' ? '2번 조사 지점' : `${room.no}번 방`; name = room.name; sub = room.sub;
    locked = !near.open; state = locked ? '🔒 잠김' : (S.stage > room.stage ? '✅ 해결' : '🔓 열림');
  }
  $('arr-img').src = img; $('arr-no').textContent = no; $('arr-name').textContent = name; $('arr-sub').textContent = sub;
  const st = $('arr-state'); st.textContent = state; st.classList.toggle('locked', locked);
  box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
  sfx.arrive();
}
function renderHud() {
  $('hud-obj').textContent = '🎯 ' + OBJECTIVES[Math.min(S.stage, OBJECTIVES.length - 1)];
  renderAct();
}
function renderAct() {
  const b = $('act');
  if (S.stage >= 5 && !S.done) { b.textContent = '🕵️ 최종 추리하기'; b.className = 'act'; b.onclick = () => { sfx.tap(); openFinal(); }; return; }
  if (!near) { b.className = 'act hidden'; return; }
  $('hud-loc-text').textContent = near.id === 'hall' ? '복도 · 진흙 발자국' : near.label + ' 앞';
  if (near.id === 'trophy') {
    b.textContent = '🔒 트로피실'; b.className = 'act locked';
    b.onclick = () => say([{ who: 'hiro', text: '괴도가 잠가 버렸어요. 다른 문을 열어서 단서를 찾아봐요!' }]);
    return;
  }
  const room = ROOMS[SPOT_ROOM[near.id]];
  if (near.open) {
    const solved = S.stage > room.stage;
    b.textContent = (near.id === 'hall' ? '🔍 조사하기: ' : '🚪 들어가기: ') + room.no + ' ' + room.name + (solved ? ' ✅' : '');
    b.className = 'act'; b.onclick = () => { sfx.tap(); enterRoom(SPOT_ROOM[near.id]); };
  } else {
    b.textContent = `🔒 ${room.no} ${room.name}`; b.className = 'act locked';
    b.onclick = () => { sfx.wrong(); say([{ who: 'hiro', text: `아직 잠겨 있어요. 먼저 ${OBJECTIVES[S.stage].replace('해요', '하면').replace('가요', '가면')} 열릴 거랄까?` }]); };
  }
}
async function toWorld(placeId) {
  await go('scr-world', async () => {
    const w = await ensureWorld();
    w.setStage(S.stage);
    if (placeId) w.placeAt(placeId);
    renderHud();
    $('hud-loc-text').textContent = '복도';
  });
  S.pos = world.getPos(); save();
}

// 조이스틱
(function joystick() {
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
  // 바닥 탭으로 이동
  const cv = $('world'); let down = null;
  cv.addEventListener('pointerdown', e => { unlockAudio(); down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && world) world.tap(e.clientX, e.clientY); down = null; });
  // 키보드(컴퓨터에서 확인용)
  const keys = new Set();
  const upd = () => { if (!world) return; let x = 0, z = 0; if (keys.has('ArrowLeft') || keys.has('a')) x--; if (keys.has('ArrowRight') || keys.has('d')) x++; if (keys.has('ArrowUp') || keys.has('w')) z--; if (keys.has('ArrowDown') || keys.has('s')) z++; world.setInput(x, z); };
  addEventListener('keydown', e => { if (current !== 'scr-world') return; keys.add(e.key); upd(); if (e.key === ' ' || e.key === 'Enter') { const b = $('act'); if (!b.classList.contains('hidden')) b.click(); } });
  addEventListener('keyup', e => { keys.delete(e.key); upd(); });
})();

/* ---------------- 방 ---------------- */
let roomId = null;
async function enterRoom(id) {
  if (busy) return; busy = true;
  const room = ROOMS[id]; roomId = id;
  if (world) { S.pos = world.getPos(); save(); }
  await go('scr-room', () => new Promise(res => {
    const img = $('room-bg'); img.onload = res; img.onerror = res; img.src = room.bg;
    $('room-loc').innerHTML = `<span class="pin">📍</span>${room.no} ${room.name} · ${room.sub}`;
    renderHotspots();
    renderLockBtn();
  }));
  busy = false;
  if (!S.intro[id]) {
    S.intro[id] = true; save();
    await showLetter(room.letter);
    await say(room.intro);
  }
}
function renderLockBtn() {
  const room = ROOMS[roomId], solved = S.stage > room.stage;
  $('room-lock').textContent = solved ? '✅ 자물쇠 열림' : '🔒 자물쇠 열기';
  $('room-lock').disabled = solved;
}
function renderHotspots() {
  const room = ROOMS[roomId]; const seen = S.seen[roomId] || {};
  $('room-hotspots').innerHTML = room.hotspots.map(h =>
    `<button class="hot ${seen[h.id] ? 'seen' : ''} ${h.y > 80 ? 'up' : ''}" style="left:${h.x}%;top:${h.y}%" data-h="${h.id}">${h.action === 'lock' ? '🔒' : '🔍'}<span class="lab">${h.label}</span></button>`).join('');
  $('room-hotspots').querySelectorAll('.hot').forEach(b => b.onclick = () => { unlockAudio(); hotspot(b.dataset.h); });
}
async function hotspot(hid) {
  const room = ROOMS[roomId]; const h = room.hotspots.find(x => x.id === hid);
  S.seen[roomId] = S.seen[roomId] || {}; S.seen[roomId][hid] = true; save();
  sfx.tap(); renderHotspots();
  if (h.say) return say(h.say);
  if (h.action === 'lock') return tryLock();
  if (h.action === 'boxes') return boxPuzzle(room);
  if (h.action === 'measure') return measurePanel(room);
  if (h.action === 'artchart') return showPanel(`<h3>📹 미술실 CCTV 기록</h3><p style="font-size:18px;margin:0 0 6px">시간마다 완성한 그림 수 (장)</p>
      <div class="bars">${room.chart.map(([t, n]) => `<div class="bar"><div class="num">${n}</div><div class="col" style="height:${n * 34}px">${'<i></i>'.repeat(n)}</div></div>`).join('')}</div>
      <div class="bars-x">${room.chart.map(([t]) => `<div>${t}</div>`).join('')}</div>
      <p class="note">냥냥 선생님: "한 시간에 평균 4장씩 그렸어요." 정말일까요?</p>`);
  if (h.action === 'ledger') return showPanel(`<h3>📖 매점 장부: 꿀땅콩 과자</h3>
      <table class="dtable"><tr><th>이름</th><th>기록한 날</th><th>날마다 먹은 봉지</th><th>합</th></tr>
      ${room.ledger.map(([n, d, a, s]) => `<tr><td>${n}</td><td>${d}일</td><td>${a.join(', ')}</td><td>${s}</td></tr>`).join('')}</table>
      <p class="note">합은 똑같이 24봉지! 그런데 하루 평균은 누가 더 많을까요?</p>`);
  if (h.action === 'gatecctv') return showPanel(`<h3>📹 정문 CCTV</h3>
      <div class="cctv"><div><span class="rec">● REC</span> CCTV 01 · 정문 · 밤 10:00 ~ 11:00</div>
      <img src="${A}chars/guri.webp" alt=""><div>구리가 정문 의자에 앉아 꿀땅콩 과자를 먹고 있어요.<br>10시부터 11시까지 한 번도 자리를 뜨지 않았어요.</div></div>`);
  if (h.action === 'sheet') return showPanel(`<h3>📋 도토의 포장 기록표</h3>
      <div class="sheet"><table class="dtable"><tr><th>시각</th><th>7시</th><th>8시</th><th>9시</th><th>10시</th></tr>
      <tr><td>포장한 봉지</td><td>16</td><td>14</td><td>15</td><td class="torn">찢김</td></tr></table></div>
      <p style="font-size:19px;margin-top:14px">📦 매점 창고에서 실제로 센 과자: <b>모두 45봉지</b></p>
      <p class="note">도토: "4시간 동안 한 시간에 평균 15봉지씩 포장했어요."</p>`);
}
function boxPuzzle(room) {
  const counts = room.boxes.slice(); let sel = -1;
  return showPanel(`<h3>📦 줄넘기 상자 고르게 하기</h3><p style="margin:0;font-size:18px">줄넘기가 많은 상자를 누르고, 적은 상자를 누르면 하나가 옮겨 가요.</p>
    <div class="boxes" id="bx"></div><div class="boxes-msg" id="bx-msg"></div>
    <div style="text-align:center"><button class="btn ghost" id="bx-reset" style="color:#1f2f5a;border-color:#ccc">처음 상태로</button></div>`, body => {
    const draw = () => {
      body.querySelector('#bx').innerHTML = counts.map((c, i) => `<button class="box ${sel === i ? 'sel' : ''}" data-i="${i}"><div class="stack">${'<div class="rope"></div>'.repeat(c)}</div><div class="tub">${c}개</div></button>`).join('');
      body.querySelectorAll('.box').forEach(b => b.onclick = () => {
        const i = +b.dataset.i;
        if (sel === -1) { if (counts[i] > 0) { sel = i; sfx.tap(); } }
        else if (sel === i) { sel = -1; sfx.tap(); }
        else { counts[sel]--; counts[i]++; sel = -1; sfx.key(); }
        draw();
        const even = counts.every(c => c === counts[0]);
        body.querySelector('#bx-msg').textContent = even ? `✨ 모두 ${counts[0]}개! 고르게 된 이 높이가 바로 평균이에요.` : '';
        if (even) sfx.event();
      });
    };
    body.querySelector('#bx-reset').onclick = () => { counts.splice(0, 4, ...room.boxes); sel = -1; sfx.tap(); body.querySelector('#bx-msg').textContent = ''; draw(); };
    draw();
  });
}
function measurePanel(room) {
  const shown = room.strides.map(() => false);
  return showPanel(`<h3>📏 줄자로 보폭 재기</h3><p style="margin:0;font-size:18px">발자국 사이를 눌러 간격을 재요.</p>
    <div class="gaps" id="gp"></div><p class="note" id="gp-note"></p>`, body => {
    const draw = () => {
      body.querySelector('#gp').innerHTML = room.strides.map((v, i) => `<div class="gap">${i === 0 ? '<span class="fp">👣</span>' : ''}<button class="${shown[i] ? 'on' : ''}" data-i="${i}">${shown[i] ? v + 'cm' : '?'}</button><span class="fp">👣</span></div>`).join('');
      body.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (!shown[+b.dataset.i]) { shown[+b.dataset.i] = true; sfx.key(); draw(); } });
      if (shown.every(Boolean)) body.querySelector('#gp-note').textContent = `보폭 6곳: ${room.strides.join('cm, ')}cm. 평균은 몇 cm일까요?`;
    };
    draw();
  });
}
async function roomHint(room) {
  const lv = S.hintLv[roomId] || 0;
  if (S.stage > room.stage) return say([{ who: 'hiro', text: '이 방의 자물쇠는 이미 열었어요! 복도로 나가서 다음 방으로 가 볼까요?' }]);
  const text = room.hints[Math.min(lv, room.hints.length - 1)];
  if (lv < room.hints.length) { S.hintLv[roomId] = lv + 1; S.hints++; save(); }
  return say([{ who: 'hiro', text: `힌트 ${Math.min(lv + 1, 3)}단계: ${text}` }]);
}
async function tryLock() {
  const room = ROOMS[roomId];
  if (S.stage > room.stage) { toast('이미 열린 자물쇠예요'); return; }
  const ok = await openKeypad(room.lock, { onHint: () => roomHint(room) });
  if (!ok) return;
  await solveRoom(room);
}
async function solveRoom(room) {
  S.stage = room.stage + 1;
  (room.eliminate || []).forEach(id => { if (!S.out.includes(id)) S.out.push(id); });
  if (room.suspect && !S.warn.includes(room.suspect)) S.warn.push(room.suspect);
  (room.clear || []).forEach(id => { S.warn = S.warn.filter(x => x !== id); if (!S.out.includes(id)) S.out.push(id); });
  save(); renderLockBtn();
  await say(room.solved);
  for (const ev of room.reward) { if (!S.evidence.includes(ev)) { S.evidence.push(ev); save(); await showCard(ev); } }
  if (room.eliminate) { toast('📒 증거 수첩에서 용의자가 줄었어요!'); openNotebook(); await waitClose('notebook'); }
  if (room.suspect) { toast('📒 구리가 가장 의심스러운 용의자로 표시됐어요!'); openNotebook(); await waitClose('notebook'); }
  if (room.id === 'security' || room.no === 5) { await goFinal(); return; }
  toast('🚪 다음 문이 열렸어요!');
  await toWorld(Object.keys(SPOT_ROOM).find(k => SPOT_ROOM[k] === roomId));
}
function waitClose(id) { return new Promise(res => { const el = $(id); const iv = setInterval(() => { if (el.classList.contains('hidden')) { clearInterval(iv); res(); } }, 150); }); }

/* ---------------- 최종 추리 ---------------- */
let pickSus = null, pickEv = [];
async function goFinal() {
  if (world) world.stop();
  await go('scr-scene', () => { $('scene-bg').src = A + 'art/room5-security.webp'; });
  await say([{ who: 'hiro', text: '이제 괴도 울퉁불퉁의 정체를 밝힐 시간이에요! 범인을 고르고, 그렇게 생각한 증거 3장을 골라 주세요… 할 수 있을 거랄까?' }]);
  openFinal();
}
function openFinal() {
  pickSus = null; pickEv = [];
  sfx.page();
  const draw = () => {
    $('fin-sus').innerHTML = SUSPECTS.map(s => `<button class="pick ${pickSus === s.id ? 'on' : ''}" data-s="${s.id}"><img src="${PEOPLE[s.id].img}" alt="">${s.name}</button>`).join('');
    $('fin-ev').innerHTML = EV_ORDER.filter(id => S.evidence.includes(id)).map(id => `<button class="pick ${pickEv.includes(id) ? 'on' : ''}" data-e="${id}"><img src="${EVIDENCE[id].icon}" alt="">${EVIDENCE[id].name}</button>`).join('');
    $('fin-slots').innerHTML = `<div class="fslot">${pickSus ? `<img src="${PEOPLE[pickSus].img}">` : '👤'}</div>` + [0, 1, 2].map(i => `<div class="fslot">${pickEv[i] ? `<img src="${EVIDENCE[pickEv[i]].icon}">` : '📄'}</div>`).join('');
    $('fin-submit').disabled = !(pickSus && pickEv.length === 3);
    $('fin-sus').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { pickSus = b.dataset.s; sfx.tap(); draw(); });
    $('fin-ev').querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
      const id = b.dataset.e; sfx.tap();
      if (pickEv.includes(id)) pickEv = pickEv.filter(x => x !== id);
      else if (pickEv.length < 3) pickEv.push(id); else toast('증거는 3장까지 고를 수 있어요');
      draw();
    });
  };
  draw();
  $('final').classList.remove('hidden');
}
async function submitFinal() {
  $('final').classList.add('hidden');
  if (pickSus !== FINAL.culprit) {
    sfx.wrong();
    await say([{ who: 'hiro', text: FINAL.wrong[pickSus] }]);
    $('final').classList.remove('hidden'); return;
  }
  const good = FINAL.evidence.every(e => pickEv.includes(e));
  if (!good) {
    sfx.wrong();
    await say([{ who: 'hiro', text: FINAL.weak }]);
    pickEv = []; openFinalKeep(); return;
  }
  await playEnding();
}
function openFinalKeep() { const s = pickSus; openFinal(); pickSus = s; document.querySelector(`#fin-sus [data-s="${s}"]`)?.click(); }

/* ---------------- 엔딩 ---------------- */
async function playScenes(scenes) {
  for (const sc of scenes) {
    await go('scr-scene', () => new Promise(res => { const im = $('scene-bg'); im.onload = res; im.onerror = res; im.src = sc.bg; }));
    await say(sc.lines);
  }
}
async function playEnding() {
  await playScenes(ENDING);
  let tries = 0;
  for (;;) {
    const ok = await openKeypad(EPILOGUE_LOCK, { onHint: () => say([{ who: 'hiro', text: EPILOGUE_LOCK.hints[Math.min(tries++, 2)] }]) });
    if (ok) break;
  }
  await say(EPILOGUE_END);
  S.done = true; S.stage = 6; save();
  showResult();
}
function showResult() {
  sfx.fanfare();
  $('res-time').textContent = fmt(S.elapsed);
  $('res-hint').textContent = S.hints;
  $('res-msg').textContent = S.hints === 0 ? '힌트 없이 해결한 명탐정! 견습 딱지는 이제 안녕!' : S.hints <= 5 ? '히로와 함께 멋지게 해결했어요. 훌륭한 탐정이에요!' : '끝까지 포기하지 않고 진실을 밝혔어요. 다음엔 힌트를 줄여 볼까요?';
  $('result').classList.remove('hidden');
}

/* ---------------- 시작 ---------------- */
async function newGame() {
  S = fresh(); save();
  await go('scr-select');
}
async function pickAvatar(av) {
  S.avatar = av; save();
  if (world) world.setAvatar(av);
  await playScenes(PROLOGUE);
  S.prologue = true; save();
  await toWorld('trophy');
  await say([{ who: 'hiro', text: '조이스틱이나 바닥을 눌러서 움직여요. 문 앞에 가면 들어가기 버튼이 나와요. 먼저 1번 체육 창고로 가 볼까요?' }]);
}
async function continueGame() {
  if (!S.prologue) { await go('scr-select'); return; }
  await toWorld(S.pos ? null : 'trophy');
}

/* ---------------- 이벤트 연결 ---------------- */
function bind() {
  document.addEventListener('pointerdown', unlockAudio, { capture: true });
  $('dialog').addEventListener('click', dialogTap);
  $('panel-x').onclick = () => panelClose && panelClose();
  $('panel').addEventListener('click', e => { if (e.target.id === 'panel') panelClose && panelClose(); });
  $('nb-x').onclick = () => { sfx.page(); $('notebook').classList.add('hidden'); };
  $('notebook').addEventListener('click', e => { if (e.target.id === 'notebook') { sfx.page(); $('notebook').classList.add('hidden'); } });
  $('btn-note').onclick = $('room-note').onclick = () => openNotebook();
  $('btn-hint').onclick = () => { sfx.tap(); const room = Object.values(ROOMS).find(r => r.stage === S.stage);
    say([{ who: 'hiro', text: S.stage >= 5 ? '모든 문을 열었어요! 아래의 최종 추리하기 버튼을 눌러요.' : `지금 할 일: ${OBJECTIVES[S.stage]}. 화면 위쪽의 노란 글자를 따라가면 돼요. ${room ? room.no + '번 표지판을 찾아봐요!' : ''}` }]); };
  $('room-hint').onclick = () => { sfx.tap(); roomHint(ROOMS[roomId]); };
  $('room-lock').onclick = () => { sfx.tap(); tryLock(); };
  $('room-exit').onclick = () => { sfx.tap(); toWorld(null); };
  $('btn-mute').onclick = () => { setMuted(!isMuted()); $('btn-mute').textContent = isMuted() ? '🔇' : '🔊'; };
  $('btn-mute').textContent = isMuted() ? '🔇' : '🔊';
  $('btn-map').onclick = () => showPanel(`<h3>🗺️ 별관 지도</h3><img src="${A}art/map.webp" style="width:100%;border-radius:14px"><p class="note">🎯 ${OBJECTIVES[Math.min(S.stage, 6)]}</p>`);
  $('btn-new').onclick = () => { unlockAudio(); sfx.tap(); newGame(); };
  $('btn-continue').onclick = () => { unlockAudio(); sfx.tap(); continueGame(); };
  document.querySelectorAll('.sel-card').forEach(c => c.onclick = () => { unlockAudio(); sfx.event(); pickAvatar(c.dataset.av); });
  $('fin-submit').onclick = () => { sfx.tap(); submitFinal(); };
  $('fin-x').onclick = () => { sfx.page(); $('final').classList.add('hidden'); if (current !== 'scr-world') toWorld(null); };
  $('res-again').onclick = () => { sfx.tap(); $('result').classList.add('hidden'); newGame(); };
}

bind();
const saved = load();
if (saved && saved.avatar && !saved.done) { S = saved; $('btn-continue').classList.remove('hidden'); }
// 그림 미리 불러오기
setTimeout(() => {
  [...Object.values(ROOMS).map(r => r.bg), A + 'art/room0-trophy.webp', A + 'art/map.webp', ...Object.values(EVIDENCE).map(e => e.icon), ...Object.values(PEOPLE).filter(p => p.img).map(p => p.img)]
    .forEach(src => { const i = new Image(); i.src = src; });
}, 800);
// 테스트용 (콘솔에서 상태 확인)
window.__detective = { get state() { return S; }, enterRoom, toWorld, openFinal };
