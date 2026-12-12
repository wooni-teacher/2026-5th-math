// 2층 2학기관 여섯 방
import { Frac, fr, frF, gcd } from './math.js?v=11';

const N = 0, E = 1, S = 2, W = 3;
const big = s => `<b class="num">${s}</b>`;
const dec = (x, p = 2) => (+x.toFixed(p)).toString();          // 1.50 → 1.5
const FRIENDS = ['토끼', '곰', '여우', '판다', '펭귄'];

function choices(P, q, opts, onPick) {
  P.panel(`<p class="q">${q}</p><div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}">${o.html}</button>`).join('')}</div>`);
  P.el.querySelectorAll('.opt').forEach(b => b.onclick = () => onPick(opts[+b.dataset.i], b));
}
// 정답과 겹치지 않는 보기 만들기
function uniqOpts(P, right, cands, key = x => String(x), show = x => String(x)) {
  const seen = new Set([key(right)]), out = [{ html: show(right), ok: true }];
  for (const c of cands) { const k = key(c); if (!seen.has(k) && out.length < 4) { seen.add(k); out.push({ html: show(c) }); } }
  return P.R.shuffle(out);
}

// ── 2-5: 전개도 SVG (b만 직육면체로 접혀요)
const NETS = {
  a: [[0, 1], [1, 1], [2, 1], [3, 1], [0, 0], [1, 0]],          // 윗면 자리에 두 면이 겹쳐요
  b: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]],          // 십자 모양
  c: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 1]],          // 다섯 면이 한 줄이라 겹쳐요
};
export function netSvg(k) {
  const c = NETS[k], mx = Math.max(...c.map(p => p[0])) + 1, my = Math.max(...c.map(p => p[1])) + 1, u = 20;
  return `<svg class="net" viewBox="-2 -2 ${mx * u + 4} ${my * u + 4}">${c.map(([x, y]) => `<rect x="${x * u}" y="${y * u}" width="${u}" height="${u}" fill="#fff6e3" stroke="#6b8f7a" stroke-width="1.4"/>`).join('')}</svg>`;
}
// ── 2-3: 선대칭 반쪽 조각 SVG
function halfSvg(widths, side, extra = '') { // side: -1 = 주어진 왼쪽 반, 1 = 오른쪽에 붙일 조각
  const cell = 14, h = widths.length * cell; let d = '';
  widths.forEach((w, r) => { const x = side < 0 ? 40 - w * cell : 40; d += `<rect x="${x}" y="${6 + r * cell}" width="${w * cell}" height="${cell}"/>`; });
  return `<svg viewBox="0 0 80 ${h + 12}" class="piece">${extra}<g fill="#bfe0f2" stroke="#4a7ba6" stroke-width="1.2">${d}</g></svg>`;
}
// ── 2-3: 합동 삼각형 SVG
function triSvg(V) {
  const { a, b, c } = V; // a = ㄴㄷ, b = ㄷㄱ, c = ㄱㄴ
  const B = [0, 0], C = [a, 0], ang = Math.acos((a * a + c * c - b * b) / (2 * a * c)), A = [c * Math.cos(ang), -c * Math.sin(ang)];
  const xs = [A[0], B[0], C[0]], ys = [A[1], B[1], C[1]], x0 = Math.min(...xs), y0 = Math.min(...ys);
  const k = Math.min(150 / (Math.max(...xs) - x0), 115 / (Math.max(...ys) - y0)), P = p => [22 + (p[0] - x0) * k, 32 + (p[1] - y0) * k];
  const T1 = [A, B, C].map(P);
  const T2 = T1.map(([x, y]) => [380 - x, 190 - y]); // 180° 돌린 합동 삼각형
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const lab = (p, t, dx = 0, dy = 0) => `<text x="${p[0] + dx}" y="${p[1] + dy}">${t}</text>`;
  const m1 = [mid(T1[1], T1[2]), mid(T1[2], T1[0]), mid(T1[0], T1[1])];
  return `<svg viewBox="0 0 380 190" class="tri"><g fill="#fff6e3" stroke="#7a4a2c" stroke-width="2">
    <polygon points="${T1.map(p => p.join(',')).join(' ')}"/><polygon points="${T2.map(p => p.join(',')).join(' ')}"/></g>
    <g font-size="15" fill="#3a2a1a" text-anchor="middle">
    ${lab(T1[0], 'ㄱ', 0, -6)}${lab(T1[1], 'ㄴ', -10, 12)}${lab(T1[2], 'ㄷ', 10, 12)}
    ${lab(T2[0], 'ㄹ', 0, 18)}${lab(T2[1], 'ㅁ', 12, -4)}${lab(T2[2], 'ㅂ', -12, -4)}
    <g fill="#b4441b">${lab(m1[0], a + 'cm', 0, 16)}${lab(m1[1], b + 'cm', 18, 0)}${lab(m1[2], c + 'cm', -18, 0)}</g>
    ${lab(mid(T2[1], T2[2]), '?', 0, -8)}</g></svg>`;
}

export const ROOMS2 = [
  // ───────────────────────── 2-1 놀이공원
  {
    id: '2-1', name: '놀이공원', unit: '수의 범위와 어림하기', icon: '🎢',
    clue: { icon: '🐢', img: '12-clue-window-shell-shadow', title: '창문의 등딱지 그림자', text: '매표소 창문에 커다랗고 둥근 등딱지 그림자가 비쳤어요. 누가 지나간 걸까요?' },
    gen(R) {
      const base = R.int(135, 150);
      const hs = R.shuffle([base, Math.round((base - 0.1) * 10) / 10, base + R.int(2, 9) + R.int(0, 9) / 10, base + R.int(10, 14), base - R.int(2, 6) - R.int(1, 9) / 10]).map(x => Math.round(x * 10) / 10);
      let n; do { n = R.int(200, 499); } while (n % 10 === 0);
      return { base, hs, n, up: Math.ceil(n / 10), down: Math.floor(n / 10), h: Math.floor(n / 100), t: Math.floor(n % 100 / 10), o: n % 10 };
    },
    answer: V => `탈 수 있음: ${FRIENDS.filter((_, i) => V.hs[i] >= V.base).join('·')} / 올림 ${V.up}봉지, 버림 ${V.down}봉지`,
    spots: (V, L) => [
      { wall: N, box: [22, 3, 55, 88], kind: 'puzzle', key: 'main', name: '롤러코스터 입구' },
      { wall: N, box: [77, 16, 13, 78], kind: 'note', name: '키 재기 막대', label: { box: [48, 6, 27, 9], cls: 'tag', html: `${V.base}cm 이상 탈 수 있어요` }, fact: `롤러코스터: 키 ${V.base}cm 이상` },
      { wall: E, box: [10, 48, 36, 44], kind: 'reveal', name: '벤치', fact: `${FRIENDS[0]} ${V.hs[0]}cm, ${FRIENDS[1]} ${V.hs[1]}cm`,
        html: `벤치 위 친구 카드<br>${FRIENDS[0]} ${big(V.hs[0])}cm · ${FRIENDS[1]} ${big(V.hs[1])}cm${L >= 2 ? '<br><small class="dis">토끼 몸무게 32kg</small>' : ''}` },
      { wall: E, box: [48, 3, 48, 90], kind: 'reveal', name: '회전목마', fact: `${FRIENDS[2]} ${V.hs[2]}cm`, html: `회전목마 표 뒤에 적힌 키<br>${FRIENDS[2]} ${big(V.hs[2])}cm` },
      { wall: S, box: [25, 8, 50, 85], kind: 'reveal', name: '매표소', fact: `${FRIENDS[3]} ${V.hs[3]}cm, ${FRIENDS[4]} ${V.hs[4]}cm`,
        html: `매표소 창문 쪽지<br>${FRIENDS[3]} ${big(V.hs[3])}cm · ${FRIENDS[4]} ${big(V.hs[4])}cm${L >= 2 ? '<br><small class="dis">펭귄 나이 11살</small>' : ''}` },
      { wall: W, box: [12, 10, 77, 80], kind: 'reveal', name: '사탕 창고', fact: `사탕: 100개 상자 ${V.h}, 10개 봉지 ${V.t}, 낱개 ${V.o} → ${V.n}개`,
        html: `사탕 창고를 세어 보니<br>100개 상자 ${big(V.h)}개 · 10개 봉지 ${big(V.t)}개 · 낱개 ${big(V.o)}개` },
    ],
    hints: V => [
      '키 재기 막대의 기준과 벤치·회전목마·매표소의 친구 키를 모아요. 사탕 창고도 세어 봐요.',
      `‘이상’은 기준과 같은 수도 들어가요. 10개씩 담을 때, 모두 담으려면 올림, 꽉 찬 봉지만 세면 버림이에요.`,
      `${V.base}cm와 같거나 큰 친구만 탈 수 있어요. 사탕 ${V.n}개 → 올림 ${V.up}봉지, 버림 ${V.down}봉지.`,
    ],
    known: V => `기준 ${V.base}cm 이상 / ${FRIENDS.map((f, i) => `${f} ${V.hs[i]}`).join(', ')} / 사탕 ${V.n}개`,
    puzzles: {
      main(P) {
        const V = P.V, pick = FRIENDS.map(() => null);
        if (P.L >= 2 && !P.has('ticket')) return P.close('롤러코스터 게이트에 “단체 승차권을 보여 주세요”라고 쓰여 있어요. 1층 기차역에서 본 것 같은데…');
        const draw = () => {
          P.panel(`<p class="q">롤러코스터를 ${P.L === 0 ? `(${V.base}cm 이상)` : ''} 탈 수 있는 친구는 초록 칸, 탈 수 없는 친구는 빨간 칸으로 보내요.</p>
            <div class="row">${FRIENDS.map((f, i) => `<button class="btn card ${pick[i] === true ? 'yes' : pick[i] === false ? 'no' : ''}" data-i="${i}">${f}${P.L === 0 ? ` ${V.hs[i]}` : ''}<br><small>${pick[i] === true ? '✓ 탈 수 있음' : pick[i] === false ? '✗ 탈 수 없음' : '탭해서 고르기'}</small></button>`).join('')}</div>
            <div class="row"><button class="btn gold" id="go">게이트 열기</button></div>`);
          P.el.querySelectorAll('.card').forEach(b => b.onclick = () => { const i = +b.dataset.i; pick[i] = pick[i] === true ? false : true; P.sfx('tap'); draw(); });
          P.el.querySelector('#go').onclick = () => {
            if (pick.includes(null)) return P.say('모든 친구를 칸에 보내 주세요.');
            pick.every((p, i) => p === (V.hs[i] >= V.base)) ? (P.good('게이트가 열렸어요!'), setTimeout(step2, 800)) : P.bad('틀린 칸에 간 친구가 있어요. ‘이상’의 뜻을 떠올려 봐요.');
          };
        };
        const step2 = () => choices(P, `사탕 ${P.L === 0 ? V.n + '개' : '창고의 사탕'}를 10개씩 봉지에 <b>모두</b> 담으려면 봉지가 몇 개 필요할까요?`,
          uniqOpts(P, V.up, [V.down, V.up + 1, V.h * 10, V.up - 2], x => x, x => x + '봉지'),
          o => o.ok ? (P.good('사탕 기계가 돌아가요!'), setTimeout(step3, 800)) : P.bad('남는 사탕도 봉지에 담아야 해요.'));
        const step3 = () => choices(P, '그중 10개가 꽉 찬 봉지는 몇 개일까요?',
          uniqOpts(P, V.down, [V.up, V.down - 1, V.h * 10 + V.t + 1, V.down + 2], x => x, x => x + '봉지'),
          o => o.ok ? P.done() : P.bad('10개가 안 되는 봉지는 빼고 세요.'));
        draw();
      },
    },
  },

  // ───────────────────────── 2-2 주방
  {
    id: '2-2', name: '주방', unit: '분수의 곱셈', icon: '🍪',
    clue: { icon: '📜', img: '13-clue-recipe-card', title: '레시피 카드', text: '레시피 카드 뒷면에 “자네가 좋아하는 과자일세”라고 적혀 있어요. 또 그 말투예요.' },
    gen(R) { let p, q; do { q = R.pick([3, 4, 5, 6]); p = R.int(1, q - 1); } while (gcd(p, q) !== 1); return { p, q }; },
    answer: (V, all) => { const f = new Frac(V.p, V.q), t = k => { const x = f.mul(k), w = Math.floor(x.n / x.d), r = x.n - w * x.d; return (w ? w + (r ? ' ' : '') : '') + (r ? `${r}/${x.d}` : ''); };
      return `8인분 ${t(new Frac(2))}, 2인분 ${t(new Frac(1, 2))}, 6인분 ${t(new Frac(3, 2))}컵` + (all ? ` / 오븐(명탐정) ${all['1-2'].L}분` : ''); },
    spots: (V, L) => [
      { wall: N, box: [32, 8, 42, 80], kind: 'puzzle', key: 'main', name: '오븐' },
      { wall: N, box: [69, 3, 24, 23], kind: 'decoy', text: L >= 2 ? '병에 붙은 쪽지: “설탕 2컵”' : '사탕이 든 유리병이에요.' },
      { wall: E, box: [39, 6, 31, 86], kind: 'reveal', name: '냉장고', img: '2-2-fridge-door',
        fact: '초대장: 손님 8명', html: '냉장고에 붙은 졸업 파티 초대장<br>“손님 <b class="num">8</b>명이 와요!”' },
      { wall: E, box: [74, 12, 22, 55], kind: 'decoy', text: '오븐 장갑과 컵케이크예요.' },
      { wall: S, box: [27, 34, 53, 58], kind: 'reveal', name: '식탁 주문서', fact: '주문서: 2인분 하나, 6인분 하나', html: '식탁 위 주문서<br>“<b>2인분</b> 하나, <b>6인분</b> 하나 더 구워 주세요”' },
      { wall: S, box: [68, 12, 21, 30], kind: 'decoy', text: L >= 2 ? '액자 아래 쪽지: “오븐 온도 180도”' : '졸업 축하 액자예요.' },
      { wall: W, box: [13, 32, 17, 32], kind: 'reveal', name: '밀가루 봉지', fact: `레시피(4인분): 밀가루 ${V.q}분의 ${V.p}컵`,
        html: `밀가루 봉지에 끼워진 레시피 카드<br>4인분 밀가루 ${fr(V.p, V.q)}컵` },
      { wall: W, box: [42, 55, 50, 12], kind: 'decoy', text: '크기가 다른 그릇들이에요.' },
    ],
    hints: V => [
      '밀가루 봉지의 레시피(4인분)와 냉장고 초대장, 식탁 주문서를 확인해요.',
      '8인분은 4인분의 2배, 2인분은 2분의 1배, 6인분은 2분의 3배예요.',
      `${V.q}분의 ${V.p} × 2, × 1/2, × 3/2를 각각 계산해요.`,
    ],
    known: V => `4인분 밀가루 ${V.p}/${V.q}컵 / 손님 8명 / 2인분·6인분 주문`,
    puzzles: {
      main(P) {
        const V = P.V, f = new Frac(V.p, V.q);
        if (P.L >= 1 && !P.has('cup')) return P.close('밀가루를 잴 계량컵이 없어요. 1층 피자 가게 계산대에 있었던 것 같아요.');
        const ask = (q, k, wrongs, next, msg) => {
          const right = f.mul(k);
          choices(P, q, uniqOpts(P, right, wrongs.map(w => w), x => x.n + '/' + x.d, x => frF(x) + '컵'),
            o => o.ok ? (P.good('밀가루가 딱 맞아요!'), setTimeout(next, 800)) : P.bad(msg));
        };
        const s1 = () => ask(`${P.L === 0 ? `4인분이 ${fr(V.p, V.q)}컵일 때 ` : ''}손님 8명이 먹을 8인분 밀가루는?`, new Frac(2),
          [f.add(new Frac(2)), new Frac(V.p * 2, V.q * 2), f.mul(new Frac(4)), f.mul(new Frac(1, 2))], s2, '8인분은 4인분의 몇 배일까요?');
        const s2 = () => ask('2인분 밀가루는?', new Frac(1, 2), [f.mul(new Frac(2)), new Frac(V.p, V.q + 2), f.sub(new Frac(1, 2 * V.q)), new Frac(1, 2)], s3, '2인분은 4인분의 2분의 1이에요.');
        const s3 = () => ask('6인분 밀가루는?', new Frac(3, 2), [f.mul(new Frac(3)), f.mul(new Frac(2, 3)), f.add(new Frac(2, V.q)), f.mul(new Frac(5, 4))], P.L >= 2 ? s4 : P.done, '6인분은 4인분의 2분의 3배예요.');
        const s4 = () => { // 명탐정: 오븐 타이머 = 1-2 시계탑의 두 종이 다시 함께 울리기까지 걸린 시간
          let m = 0; const dial = P.overlay('timer', [77.5, 38, 15, 14]);
          P.panel(`<p class="q">반죽 완성! 오븐 문에 쪽지: “굽는 시간은 <b>시계탑의 두 종이 다시 함께 울리기까지 걸린 시간</b>일세.”</p>
            <div class="row"><button class="btn" data-d="-5">−5</button><button class="btn" data-d="-1">−1</button><b id="tm" class="tm"></b><button class="btn" data-d="1">+1</button><button class="btn" data-d="5">+5</button></div>
            <div class="row"><button class="btn gold" id="go">굽기 시작</button></div>`);
          const show = () => { P.el.querySelector('#tm').textContent = `${m}분`; dial.textContent = m; };
          P.el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { m = Math.max(0, Math.min(60, m + +b.dataset.d)); P.sfx('tap'); show(); });
          show();
          P.el.querySelector('#go').onclick = () => m === P.all['1-2'].L ? P.done() : P.bad('과자가 덜 익거나 탈 것 같아요. 시계탑에서 구한 시간을 떠올려 봐요.');
        };
        s1();
      },
    },
  },

  // ───────────────────────── 2-3 거울방
  {
    id: '2-3', name: '거울방', unit: '합동과 대칭', icon: '🪞',
    clue: { icon: '🐢', img: '14-clue-mirror-shell', title: '거울 속 등딱지', text: '거울 조각을 맞추자, 거울 속에 누군가의 울퉁불퉁한 등딱지가 비쳤어요.' },
    gen(R) {
      let w; do { w = Array.from({ length: 5 }, () => R.int(1, 3)); } while (new Set(w).size < 2 || w.join() === w.slice().reverse().join());
      let a, b, c; do { a = R.int(4, 12); b = R.int(3, 12); c = R.int(3, 12); } while (a + b <= c + 1 || a + c <= b + 1 || b + c <= a + 1 || a === b || b === c || a === c);
      return { w, a, b, c };
    },
    answer: V => `선대칭 조각, 금색 열쇠, 변 ㅁㅂ = ${V.a}cm`,
    spots: (V, L) => [
      { wall: N, box: [31, 3, 40, 88], kind: 'puzzle', key: 'main', name: '깨진 거울' },
      { wall: N, box: [12, 63, 18, 25], kind: 'decoy', text: '작은 수납장이에요. 비어 있어요.' },
      { wall: E, box: [23, 8, 59, 76], kind: 'reveal', name: '커튼', icon: '🎭', flag: 'tri',
        fact: `커튼 뒤 그림: 합동인 삼각형 ㄱㄴㄷ (ㄴㄷ ${V.a}cm, ㄷㄱ ${V.b}cm, ㄱㄴ ${V.c}cm)`, html: `커튼 뒤에 합동인 두 삼각형 그림이 있어요.${triSvg(V)}` },
      { wall: S, box: [27, 58, 50, 14], kind: 'reveal', name: '화장대 서랍', img: '2-3-vanity-drawer', flag: 'keys', item: 'mirror',
        html: '서랍 속에 모양이 다른 열쇠 세 개와 <b>손거울</b>이 들어 있어요.' },
      { wall: S, box: [36, 5, 30, 46], kind: 'decoy', text: '동그란 거울이에요. 금은 가지 않았어요.' },
      { wall: W, box: [73, 16, 16, 56], kind: 'reveal', name: '해 그림 액자', img: '2-3-frame', flag: 'half',
        fact: '액자 뒤: 거울 문양은 선대칭도형', html: `액자 뒤에 거울 문양의 왼쪽 반이 그려져 있어요. “거울 문양은 <b>선대칭도형</b>이다”${halfSvg(V.w, -1, '<line x1="40" y1="0" x2="40" y2="90" stroke="#e2463a" stroke-dasharray="3 3"/>')}` },
      { wall: W, box: [16, 7, 18, 34], kind: 'decoy', text: '구름 모양 액자예요.' },
      { wall: W, box: [52, 12, 18, 28], kind: 'decoy', text: '타원형 액자예요.' },
    ],
    hints: V => [
      '액자 뒤, 커튼 뒤, 화장대 서랍을 열어 단서를 모아요.',
      '선대칭도형은 대칭축으로 접으면 완전히 겹쳐요. 점대칭도형은 180° 돌리면 처음과 같아요. 합동인 도형에서 대응변의 길이는 같아요.',
      `왼쪽 반을 거울에 비춘 모양을 고르고, 금색 열쇠를 골라요. 변 ㅁㅂ의 대응변은 ㄴㄷ(${V.a}cm)이에요.`,
    ],
    known: V => `거울 문양은 선대칭도형 / 삼각형 ㄴㄷ ${V.a}, ㄷㄱ ${V.b}, ㄱㄴ ${V.c}cm`,
    puzzles: {
      main(P) {
        const V = P.V;
        const s1 = () => {
          if (P.L >= 1 && !P.flag('half')) return P.say('거울 문양이 어떤 모양인지 모르겠어요. 방 어딘가에 그림이 있지 않을까요?'), P.panel('<p class="q">거울 문양 그림을 먼저 찾아요.</p>');
          const flipV = V.w.slice().reverse(), alt = V.w.map((x, i) => i === 2 ? (x % 3) + 1 : x);
          const opts = P.R.shuffle([
            { html: halfSvg(V.w, 1), ok: true }, { html: halfSvg(V.w.map(x => x % 3 + 1), 1) }, { html: halfSvg(flipV, 1) }, { html: halfSvg(alt, 1) }]);
          P.panel(`<p class="q">거울 문양의 왼쪽 반이에요. 선대칭도형이 되도록 오른쪽에 붙일 조각을 골라요.</p>
            <div class="row">${halfSvg(V.w, -1, '<line x1="40" y1="0" x2="40" y2="90" stroke="#e2463a" stroke-dasharray="3 3"/>')}<span class="tm">→</span></div>
            <div class="opts four">${opts.map((o, i) => `<button class="opt" data-i="${i}">${o.html}</button>`).join('')}</div>`);
          P.el.querySelectorAll('.opt').forEach(b => b.onclick = () => opts[+b.dataset.i].ok ? (P.good('거울 조각이 딱 맞았어요!'), setTimeout(s2, 800)) : P.bad('대칭축으로 접었을 때 완전히 겹쳐야 해요.'));
        };
        const s2 = () => {
          if (P.L >= 1 && !P.flag('keys')) { P.panel('<p class="q">거울 틀을 여는 열쇠가 필요해요. 열쇠는 어디 있을까요?</p>'); return; }
          P.panel('<p class="q">거울 틀 자물쇠는 <b>180° 돌려도 처음과 똑같은</b> 열쇠로만 열려요. 오른쪽 접시에서 열쇠를 탭해요.</p>');
          [['gold', 63.5, 61, 7, 26], ['silver', 73.5, 61, 7, 26], ['copper', 83.5, 61, 8.5, 26]].forEach(([k, x, y, w, h]) => {
            const b = P.overlay('keyhit', [x, y, w, h]); b.onclick = () => k === 'gold' ? (P.good('딸깍! 열쇠가 돌아가요.'), b.parentNode.querySelectorAll('.keyhit').forEach(e => e.remove()), setTimeout(s3, 800)) : P.bad('180° 돌리면 모양이 달라져요.');
          });
        };
        const s3 = () => {
          if (P.L >= 1 && !P.flag('tri')) { P.panel('<p class="q">마지막 칸에는 삼각형 그림이 필요해요. 커튼 뒤를 살펴볼까요?</p>'); return; }
          choices(P, `삼각형 ㄱㄴㄷ과 삼각형 ㄹㅁㅂ은 합동이에요. 변 ㅁㅂ의 길이는?${P.L === 0 ? triSvg(V) : ''}`,
            uniqOpts(P, V.a, [V.b, V.c, V.a + 1, V.a - 1], x => x, x => x + 'cm'),
            o => o.ok ? P.done() : P.bad('ㅁ은 ㄴ, ㅂ은 ㄷ과 대응해요.'));
        };
        s1();
      },
    },
  },

  // ───────────────────────── 2-4 매점
  {
    id: '2-4', name: '매점', unit: '소수의 곱셈', icon: '🍬',
    clue: { icon: '📒', img: '15-clue-shop-ledger', title: '매점 장부', text: '“사건 날 밤 7시~10시, 도토·구리 운동장 청소 봉사” — 부엉 교장의 확인 도장이 찍혀 있어요. 도토와 구리는 알리바이가 있어요.' },
    gen(R) {
      let r; do { r = R.int(101, 299); } while (r % 10 === 0);
      const k = R.int(3, 6), wt = R.int(1, 9) / 10 + 0.05, n = R.pick([2, 4, 6, 8]);
      const px = R.int(2, 9) / 10, py = R.int(2, 9) / 10;
      return { r: r / 100, k, wt: Math.round(wt * 100) / 100, n, tot: Math.round(n * wt * 10) / 10, px, py };
    },
    answer: V => `리본 ${dec(V.r * V.k)}m, 과자 ${dec(V.tot, 1)}kg, 포장지 ${dec(V.px * V.py)}㎡`,
    spots: (V, L) => [
      { wall: N, box: [29, 38, 34, 17], kind: 'reveal', name: '리본 롤', fact: `리본 한 롤 ${V.r}m`, html: `리본 꼬리표: “한 롤 ${big(V.r)}m”` },
      { wall: N, box: [27, 20, 36, 16], kind: 'reveal', name: '과자 봉지', fact: `과자 한 봉지 ${V.wt}kg`, html: `과자 봉지 무게표: 한 봉지 ${big(V.wt)}kg` },
      { wall: N, box: [28, 57, 32, 21], kind: 'tool', name: '포장지', needItem: 'ruler', needMsg: '포장지 길이를 잴 도구가 없어요. 1층 계산실의 자가 있으면 좋겠어요.',
        fact: `포장지 가로 ${V.px}m, 세로 ${V.py}m`, html: `자로 재 보니 포장지 가로 ${big(Math.round(V.px * 100))}cm, 세로 ${big(Math.round(V.py * 100))}cm` },
      { wall: N, box: [64, 56, 12, 16], kind: 'reveal', name: '바구니', item: 'tape', html: '바구니 속에서 <b>포장 테이프</b>를 찾았어요. 상자 창고에서 쓸 수 있겠어요.' },
      { wall: E, box: [30, 14, 42, 80], kind: 'puzzle', key: 'main', name: '저울' },
      { wall: S, box: [33, 56, 36, 21], kind: 'reveal', name: '계산대 서랍', img: '2-4-drawer', fact: '매점 장부: 사건 날 밤 도토·구리 운동장 청소 봉사 (부엉 교장 확인)',
        html: '서랍 속 매점 장부<br>“사건 날 밤 7시~10시, <b>도토·구리 운동장 청소 봉사</b>” — 부엉 교장 확인 도장' },
      { wall: S, box: [38, 10, 26, 30], kind: 'decoy', text: L >= 2 ? '계산대 화면: “리본 한 롤 1,200원”' : '오래된 계산대예요.' },
      { wall: W, box: [24, 14, 17, 26], kind: 'note', name: '메모 1', label: { box: [25, 17, 15, 20], cls: 'memo', html: `주문<br>리본 ${V.k}롤` }, fact: `주문: 리본 ${V.k}롤` },
      { wall: W, box: [43, 14, 17, 26], kind: 'note', name: '메모 2', label: { box: [44, 17, 15, 20], cls: 'memo', html: `주문<br>과자 ${V.n}봉지` }, fact: `주문: 과자 ${V.n}봉지` },
      { wall: W, box: [63, 14, 17, 26], kind: 'note', name: '메모 3', label: { box: [64, 17, 15, 20], cls: 'memo', html: `주문<br>포장지 1장${L >= 2 ? '<br><small>과자 1봉지 900원</small>' : ''}` }, fact: '주문: 포장지 1장' },
    ],
    hints: V => [
      '게시판 주문 메모, 진열대의 리본 꼬리표와 과자 무게표, 포장지 길이를 모아요.',
      '(소수) × (자연수), (소수) × (소수)를 계산해요. cm는 m로 바꿔요 (100cm = 1m).',
      `리본 ${V.r} × ${V.k}, 과자 ${V.wt} × ${V.n}, 포장지 ${V.px} × ${V.py}`,
    ],
    known: V => `리본 한 롤 ${V.r}m × ${V.k}롤 / 과자 ${V.wt}kg × ${V.n}봉지 / 포장지 ${V.px}m × ${V.py}m`,
    puzzles: {
      main(P) {
        const V = P.V, rib = Math.round(V.r * V.k * 100) / 100;
        const s1 = () => choices(P, `주문한 리본 ${P.L === 0 ? `(${V.r}m × ${V.k}롤)` : ''}은 모두 몇 m일까요?`,
          uniqOpts(P, rib, [Math.round((V.r + V.k) * 100) / 100, rib * 10, Math.round(V.r * (V.k + 1) * 100) / 100, Math.round(rib * 10) / 100], x => x.toFixed(2), x => dec(x) + 'm'),
          o => o.ok ? (P.good('리본 포장 완료!'), setTimeout(s2, 800)) : P.bad('소수점 위치를 다시 확인해요.'));
        const s2 = () => {
          let c = [0, 0, 0]; const w = [1, 0.5, 0.1];
          const left = P.overlay('pan', [24, 30, 20, 9]), right = P.overlay('pan', [57, 30, 20, 9]);
          left.textContent = `과자 ${V.n}봉지`;
          P.panel(`<p class="q">저울 왼쪽에 과자 ${V.n}봉지를 올렸어요. 오른쪽에 추를 올려 수평을 맞춰요.</p>
            <div class="row">${w.map((x, i) => `<button class="btn" data-i="${i}">+ ${x}kg 추</button>`).join('')}<button class="btn" id="rs">추 내리기</button></div>
            <div class="row"><b id="st" class="tm"></b><button class="btn gold" id="go">맞췄어요</button></div>`);
          const sum = () => Math.round((c[0] + c[1] * 0.5 + c[2] * 0.1) * 10) / 10;
          const show = () => {
            const s = sum(); right.textContent = `${dec(s, 1)}kg`;
            P.el.querySelector('#st').textContent = s < V.tot ? '← 왼쪽이 무거워요' : s > V.tot ? '오른쪽이 무거워요 →' : '수평이에요!';
          };
          P.el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { c[+b.dataset.i]++; P.sfx('tap'); show(); });
          P.el.querySelector('#rs').onclick = () => { c = [0, 0, 0]; show(); };
          P.el.querySelector('#go').onclick = () => sum() === V.tot ? (P.good('수평! 과자 무게가 맞아요.'), left.remove(), right.remove(), setTimeout(s3, 800)) : P.bad('아직 수평이 아니에요.');
          show();
        };
        const area = Math.round(V.px * V.py * 100) / 100;
        const s3 = () => choices(P, '포장지 한 장의 넓이는 몇 ㎡일까요?',
          uniqOpts(P, area, [area * 10, Math.round((V.px + V.py) * 100) / 100, area * 100, Math.round(2 * (V.px + V.py) * 100) / 100], x => x.toFixed(4), x => dec(x, 4) + '㎡'),
          o => o.ok ? P.done() : P.bad('cm를 m로 바꿔서 가로 × 세로를 해요.'));
        s1();
      },
    },
  },

  // ───────────────────────── 2-5 상자 창고
  {
    id: '2-5', name: '상자 창고', unit: '직육면체', icon: '📦',
    clue: { icon: '💊', img: '16-clue-sealed-cold-medicine', title: '뜯지 않은 감기약', text: '열린 상자 속에 한 번도 뜯지 않은 감기약이 있어요. 1·2편 내내 감기라던 사람이 약을 먹지 않았어요.' },
    gen(R) { return { order: R.shuffle(['a', 'b', 'c']) }; },
    answer: V => `십자 전개도 상자(${'가나다'[V.order.indexOf('b')]}), 6·12·8, 보이지 않는 모서리 3`,
    spots: (V, L) => [
      { wall: N, box: [12, 18, 80, 72], kind: 'decoy', text: '빈 상자들이 높이 쌓여 있어요.' },
      ...V.order.map((k, i) => ({ wall: E, box: [8 + i * 30, 50, 26, 40], kind: 'reveal', name: `상자 ${'가나다'[i]}`, img: `2-5-box-${k}`, sprite: true, still: true,
        fact: `상자 ${'가나다'[i]}에 전개도가 붙어 있음`, html: `상자 ${'가나다'[i]} 옆면에 전개도가 붙어 있어요.<br>${netSvg(k)}` })),
      { wall: S, box: [14, 28, 76, 64], kind: 'puzzle', key: 'main', name: '작업대' },
      { wall: W, box: [45, 10, 50, 80], kind: 'decoy', text: '선반에 끈과 작은 상자들이 있어요.' },
      { wall: W, box: [11, 3, 30, 62], kind: 'decoy', text: '창밖으로 나무가 보여요.' },
    ],
    hints: V => [
      '동쪽 벽 상자 세 개에 붙은 전개도를 살펴봐요.',
      '전개도를 접었을 때 겹치는 면이 없어야 해요. 직육면체는 면 6개, 모서리 12개, 꼭짓점 8개예요.',
      `십자 모양 전개도가 붙은 상자 ${'가나다'[V.order.indexOf('b')]}가 접혀요.`,
    ],
    known: () => '상자 가·나·다에 서로 다른 전개도',
    puzzles: {
      main(P) {
        const V = P.V;
        const s1 = () => {
          const opts = V.order.map((k, i) => ({ k, html: `상자 ${'가나다'[i]}<br>${netSvg(k)}` }));
          choices(P, '작업대에서 접어 보니 직육면체가 되는 전개도는 어느 상자에 붙어 있었을까요?', opts, o => {
            if (o.k !== 'b') return P.bad('접으면 면이 겹쳐요. 다른 전개도를 접어 봐요.');
            if (P.L >= 2 && !P.has('tape')) return P.say('접은 상자가 자꾸 벌어져요. 테이프로 붙여야 할 것 같아요. 매점에 있었던가요?');
            P.good('상자가 딱 접혔어요!'); P.pop({ img: '2-5-box-b', html: '상자를 열자 안에 <b>한 번도 뜯지 않은 감기약</b>이 들어 있어요!' }); setTimeout(s2, 900);
          });
        };
        const s2 = () => {
          const c = [0, 0, 0], ans = [6, 12, 8], nm = ['면', '모서리', '꼭짓점'];
          P.panel(`<p class="q">접은 직육면체를 돌려 보며 세어요.</p>
            ${nm.map((n, i) => `<div class="row"><b class="lbl">${n}</b><button class="btn" data-i="${i}" data-d="-1">−</button><b class="tm" id="c${i}">0개</b><button class="btn" data-i="${i}" data-d="1">+</button></div>`).join('')}
            <div class="row"><button class="btn gold" id="go">확인</button></div>`);
          P.el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const i = +b.dataset.i; c[i] = Math.max(0, c[i] + +b.dataset.d); P.el.querySelector('#c' + i).textContent = c[i] + '개'; P.sfx('tap'); });
          P.el.querySelector('#go').onclick = () => c.every((x, i) => x === ans[i]) ? (P.L >= 2 ? (P.good('맞아요!'), setTimeout(s3, 800)) : P.done()) : P.bad('면·모서리·꼭짓점을 하나씩 다시 세어 봐요.');
        };
        const s3 = () => choices(P, '직육면체의 겨냥도를 그릴 때, <b>보이지 않는</b> 모서리는 몇 개일까요?',
          uniqOpts(P, 3, [9, 4, 6, 12], x => x, x => x + '개'), o => o.ok ? P.done() : P.bad('겨냥도에서 점선으로 그리는 모서리를 세어요.'));
        s1();
      },
    },
  },

  // ───────────────────────── 2-6 탐정 사무소
  {
    id: '2-6', name: '탐정 사무소', unit: '평균과 가능성', icon: '🔍',
    clue: { icon: '📡', img: '17-clue-radio-reception-log', title: '무전 수신 기록', text: '사무소 무전기 수신 기록을 보니, 고르니 탐정의 무전은 모두 옥상에서 보낸 것이었어요.' },
    gen(R) {
      for (;;) {
        const s = [R.int(12, 20) * 5, R.int(12, 20) * 5, R.int(12, 20) * 5], x = R.int(12, 20) * 5, tot = s[0] + s[1] + s[2] + x;
        if (tot % 4 === 0) {
          const cat = R.int(0, 4), r = [0, R.int(1, 2), 3, R.int(4, 5), 4][cat], b = [4, 5 - r, 3, 6 - r, 0][cat];
          return { s, x, M: tot / 4, red: r, blue: b, cat };
        }
      }
    },
    answer: V => `${V.x}점, ${['불가능하다', '~아닐 것 같다', '반반이다', '~일 것 같다', '확실하다'][V.cat]}`,
    spots: (V, L) => [
      { wall: N, box: [38, 22, 30, 30], kind: 'note', name: '의자 메모', label: { box: [43, 26, 20, 14], cls: 'sticky2', html: `“평균 ${V.M}점이면<br>합격일세”` }, fact: `고르니 탐정 메모: 평균 ${V.M}점이면 합격` },
      { wall: N, box: [32, 68, 45, 17], kind: 'reveal', name: '책상 서랍', img: '2-6-desk-drawer', fact: `시험지: ${V.s[2]}점`, html: `서랍 속 견습 탐정 시험지: ${big(V.s[2])}점` },
      { wall: N, box: [56, 47, 10, 15], kind: 'reveal', name: '1편 수첩', img: '2-6-notebook-a', fact: `1편 수첩: 퀴즈 ${V.s[0]}점`, html: `1편 사건 수첩: “평균 퀴즈 ${big(V.s[0])}점”${L >= 2 ? '<br><small class="dis">1편 사건 해결 25분</small>' : ''}` },
      { wall: N, box: [67, 47, 10, 15], kind: 'reveal', name: '2편 수첩', img: '2-6-notebook-b', fact: `2편 수첩: 퀴즈 ${V.s[1]}점`, html: `2편 사건 수첩: “가능성 퀴즈 ${big(V.s[1])}점”` },
      { wall: E, box: [27, 42, 22, 22], kind: 'decoy', text: '1편 사건의 황금 줄넘기예요. 그리운걸!' },
      { wall: E, box: [55, 32, 18, 32], kind: 'decoy', text: '2편 사건의 마지막 불꽃 등불이에요.' },
      { wall: S, box: [14, 7, 24, 46], kind: 'decoy', text: L >= 2 ? '무전기 아래 쪽지: “사무소 전화 1234”' : '사무소 무전기예요. 고르니 탐정 목소리가 여기로 들어왔어요.' },
      { wall: S, box: [49, 18, 34, 36], kind: 'decoy', text: '무전 수신 기록기예요. 기록을 뽑으려면 비밀번호가 필요해요.' },
      { wall: S, box: [12, 58, 20, 32], kind: 'reveal', name: '구슬 상자 서랍', fact: `구슬 상자: 빨강 ${V.red}, 파랑 ${V.blue}`, html: `서랍 속 구슬 상자<br>빨간 구슬 ${big(V.red)}개, 파란 구슬 ${big(V.blue)}개` },
      { wall: W, box: [28, 2, 52, 92], kind: 'puzzle', key: 'main', name: '회전판과 자물쇠' },
    ],
    hints: V => [
      '1편·2편 수첩, 책상 서랍 시험지, 의자 메모, 구슬 상자를 확인해요.',
      '(평균) × (개수) = (합계). 구슬은 빨간 구슬이 나올 가능성을 말로 나타내요.',
      `${V.M} × 4 = ${V.M * 4}, ${V.M * 4} − ${V.s[0] + V.s[1] + V.s[2]} = ${V.x}`,
    ],
    known: V => `점수 ${V.s.join(', ')} / 목표 평균 ${V.M}점 / 빨강 ${V.red}, 파랑 ${V.blue}`,
    puzzles: {
      main(P) {
        const V = P.V; let d = [0, 0, 0];
        const lock = P.overlay('dial three', [19.5, 47, 20.5, 17]);
        const draw = () => lock.innerHTML = d.map((x, i) => `<div class="dg"><button data-i="${i}" data-s="1">▲</button><b>${x}</b><button data-i="${i}" data-s="-1">▼</button></div>`).join('');
        lock.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; d[i] = (d[i] + +b.dataset.s + 10) % 10; P.sfx('tap'); draw(); };
        draw();
        P.panel(`<p class="q">${P.L === 0 ? `퀴즈 ${V.s.join('점, ')}점, □점의 평균이 ${V.M}점이 되려면` : '네 번째 퀴즈 점수가 몇 점이어야 평균이 합격 점수가 될까요?'} 자물쇠에 맞춰요.</p>
          <div class="row"><button class="btn gold" id="go">자물쇠 열기</button></div>`);
        P.el.querySelector('#go').onclick = () => (d[0] * 100 + d[1] * 10 + d[2] === V.x) ? (P.good('딸깍!'), lock.remove(), setTimeout(s2, 800)) : P.bad('자물쇠가 열리지 않아요.');
        const s2 = () => choices(P, `${P.L === 0 ? `빨간 구슬 ${V.red}개, 파란 구슬 ${V.blue}개가 든` : '구슬'} 상자에서 구슬 1개를 꺼낼 때, <b>빨간 구슬</b>이 나올 가능성은? 회전판 화살표를 맞춰요.`,
          ['불가능하다', '~아닐 것 같다', '반반이다', '~일 것 같다', '확실하다'].map((t, i) => ({ html: t, ok: i === V.cat })),
          o => o.ok ? P.done() : P.bad('빨간 구슬과 파란 구슬의 수를 비교해 봐요.'));
      },
    },
  },
];
