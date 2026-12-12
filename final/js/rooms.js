// 1층 1학기관 여섯 방: 숫자 만들기, 벽의 물건, 퍼즐
// box = [왼쪽%, 위%, 너비%, 높이%] (벽 한 면 기준)
import { Frac, fr, frF, gcd, lcm } from './math.js?v=11';

const N = 0, E = 1, S = 2, W = 3;
const big = s => `<b class="num">${s}</b>`;

// 보기 버튼 공통
function choices(P, q, opts, onPick) {
  P.panel(`<p class="q">${q}</p><div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}">${o.html}</button>`).join('')}</div>`);
  P.el.querySelectorAll('.opt').forEach(b => b.onclick = () => onPick(opts[+b.dataset.i], b));
}

export const ROOMS = [
  // ───────────────────────── 1-1 계산실
  {
    id: '1-1', name: '계산실', unit: '자연수의 혼합 계산', icon: '🧮',
    clue: { icon: '🔌', img: '06-clue-radio-charger', title: '무전기 충전기', text: '계산 기계 옆에 탐정 사무소 무전기 충전기가 꽂혀 있었어요. 왜 여기에 있을까요?' },
    gen(R) {
      for (;;) {
        const c = R.int(2, 5), d = R.pick([2, 3].filter(x => x !== c));
        const mult = []; for (let x = 10; x <= 30; x++) if (x % c === 0) mult.push(x);
        const a = R.pick(mult), b = R.pick(mult);
        if (a === b) continue;
        const T = (a + b) / c * d, nop = a + b / c * d;
        if (T !== nop && T <= 99) return { a, b, c, d, T, nop };
      }
    },
    answer: V => `괄호 (${V.a} + ${V.b}) → ${V.T}, 괄호 없이 ${V.nop}`,
    spots: (V, L) => [
      { wall: N, box: [25, 5, 52, 85], kind: 'puzzle', key: 'main', name: '계산 기계' },
      { wall: N, box: [80, 62, 18, 26], kind: 'decoy', text: '작은 서랍장이에요. 안은 비어 있어요.' },
      { wall: E, box: [17, 12, 70, 56], kind: 'note', name: '칠판',
        label: { box: [24, 22, 56, 34], cls: 'chalk', html: `목표 ${big(V.T)}${L >= 2 ? '<small class="dis">12월 18일 청소 당번</small>' : ''}` },
        fact: `칠판: 계산 기계의 목표 수는 ${V.T}` },
      { wall: S, box: [55, 60, 12, 9], kind: 'reveal', name: '책상 서랍', img: 'drawer', html: '괄호 카드 한 쌍 <b class="num">( )</b> 이 들어 있어요!', item: 'paren' },
      { wall: S, box: [14, 60, 12, 28], kind: 'decoy', text: '연필과 지우개만 있어요.' },
      { wall: S, box: [69, 10, 22, 80], kind: 'reveal', name: '사물함', img: 'door', html: '<img class="ic big" src="img/ic/01-item-ruler.webp" alt=""><br><b>자</b>를 찾았어요. 길이를 잴 때 쓸 수 있겠어요.', item: 'ruler' },
      { wall: W, box: [23, 12, 54, 60], kind: 'note', name: '포스터',
        label: { box: [28, 22, 44, 40], cls: 'poster', html: '괄호 ( ) 안을<br>가장 먼저 계산해요!' + (L >= 2 ? '<small class="dis sticky">× 3 을 꼭 넣을 것</small>' : '') },
        fact: '포스터: 괄호 안을 가장 먼저 계산해요' },
    ],
    hints: V => [
      '칠판에 적힌 목표 수를 확인하고, 괄호 카드를 서랍에서 찾아요.',
      `목표는 ${V.T}예요. 괄호로 묶을 두 수를 바꿔 가며 계산해 봐요.`,
      `(${V.a} + ${V.b})를 먼저 계산하면 ${V.a + V.b}, 그다음 ÷ ${V.c} × ${V.d}를 해요.`,
    ],
    known: V => `목표 수 ${V.T}`,
    puzzles: {
      main(P) {
        const V = P.V, toks = [V.a, '+', V.b, '÷', V.c, '×', V.d];
        let br = null, pick = null;
        const val = () => {
          const nums = [0, 2, 4, 6].map(i => new Frac(toks[i])), ops = [1, 3, 5].map(i => toks[i]);
          const run = (ns, os) => { // ×÷ 먼저, 그다음 +
            ns = ns.slice(); os = os.slice();
            for (let i = 0; i < os.length;) if (os[i] !== '+') { ns.splice(i, 2, os[i] === '×' ? ns[i].mul(ns[i + 1]) : ns[i].div(ns[i + 1])); os.splice(i, 1); } else i++;
            return ns.reduce((s, x) => s.add(x));
          };
          if (!br) return run(nums, ops);
          const [i, j] = br, inner = run(nums.slice(i, j + 1), ops.slice(i, j));
          return run([...nums.slice(0, i), inner, ...nums.slice(j + 1)], [...ops.slice(0, i), ...ops.slice(j)]);
        };
        const screen = P.overlay('screen', [21, 19, 57, 28]);
        const draw = (res = '') => {
          let h = '';
          toks.forEach((t, k) => {
            const ni = k % 2 === 0 ? k / 2 : -1;
            if (br && ni === br[0]) h += '<span class="br">(</span>';
            h += ni >= 0 ? `<button class="tok ${pick === ni ? 'on' : ''}" data-n="${ni}">${t}</button>` : `<span class="op">${t}</span>`;
            if (br && ni === br[1]) h += '<span class="br">)</span>';
          });
          screen.innerHTML = `<div class="expr">${h}</div><div class="res">${res}</div>`;
          screen.querySelectorAll('.tok').forEach(b => b.onclick = () => {
            if (P.L >= 1 && !P.has('paren')) return P.say('괄호 카드가 없어요. 어느 서랍에 있지 않을까요?');
            const n = +b.dataset.n;
            if (pick === null) { pick = n; br = null; draw(); P.sfx('tap'); }
            else { const i = Math.min(pick, n), j = Math.max(pick, n); pick = null; br = i === j ? null : [i, j]; draw(); P.sfx('tap'); }
          });
        };
        draw();
        P.panel(`<p class="q">${P.L === 0 ? `목표 수 <b>${V.T}</b>가 나오도록 ` : '칠판의 목표 수가 나오도록 '}괄호를 끼워요.<br><small>괄호로 묶을 첫 수와 마지막 수를 차례로 탭해요.</small></p>
          <div class="row"><button class="btn" id="clr">괄호 빼기</button><button class="btn gold" id="go">계산하기</button></div>`);
        P.el.querySelector('#clr').onclick = () => { br = null; pick = null; draw(); };
        P.el.querySelector('#go').onclick = () => {
          if (!br) return P.say('괄호를 먼저 끼워 주세요.');
          const v = val(); draw(`= ${frF(v)}`);
          if (v.eq(new Frac(V.T))) { P.good('계산 기계가 목표 수를 띄웠어요!'); setTimeout(step2, 900); }
          else P.bad(`${frF(v)}이(가) 나왔어요. 목표 수와 달라요.`);
        };
        const step2 = () => {
          const set = new Set([V.nop]); const opts = [{ html: V.nop, ok: true }];
          for (const x of [V.T, V.a + V.b, V.nop + V.d, V.nop - 1, (V.a + V.b) * V.d]) if (!set.has(x) && x > 0 && opts.length < 4) { set.add(x); opts.push({ html: x }); }
          choices(P, `이번엔 괄호를 모두 빼면 ${toks.join(' ')} 는 얼마일까요?`, P.R.shuffle(opts), o => o.ok ? P.done() : P.bad('다시 계산해 봐요. ×, ÷를 + 보다 먼저 해요.'));
        };
      },
    },
  },

  // ───────────────────────── 1-2 시계탑
  {
    id: '1-2', name: '시계탑', unit: '약수와 배수', icon: '🕰️',
    clue: { icon: '👣', img: '07-clue-short-stride', title: '짧은 발자국', text: '시계탑 바닥에 아주 짧은 보폭의 발자국이 남아 있어요. 아주 천천히 걸은 흔적이에요.' },
    gen(R) {
      const set = [4, 6, 8, 9, 10, 12, 15], pairs = [];
      for (const p of set) for (const q of set) if (p < q && q % p && lcm(p, q) <= 40) pairs.push([p, q]);
      const [p, q] = R.shuffle(R.pick(pairs));
      for (;;) {
        const g = R.int(4, 8), m1 = R.int(2, 9), m2 = R.int(2, 9);
        if (m1 === m2 || gcd(m1, m2) !== 1) continue;
        const n1 = g * m1, n2 = g * m2;
        if (n1 >= 12 && n1 <= 40 && n2 >= 12 && n2 <= 40) return { p, q, L: lcm(p, q), n1, n2, g };
      }
    },
    answer: V => `3시 ${V.L}분, 친구 ${V.g}명`,
    spots: (V, L) => [
      { wall: N, box: [26, 2, 48, 88], kind: 'puzzle', key: 'main', name: '큰 시계' },
      { wall: N, box: [9, 62, 17, 28], kind: 'decoy', text: '작은 서랍장이에요. 태엽 열쇠만 굴러다녀요.' },
      { wall: E, box: [19, 16, 16, 42], kind: 'reveal', name: '큰 종', img: 'bell', fact: `큰 종: ${V.p}분마다 울려요`,
        html: `종 안쪽에 새겨진 글씨: <b>“큰 종은 ${big(V.p)}분마다 울린다”</b>${L >= 2 ? '<br><small class="dis">종 무게 10kg</small>' : ''}` },
      { wall: E, box: [38, 8, 32, 46], kind: 'decoy', text: '작은 종을 걸던 고리예요. 작은 종은 수리하러 갔대요. 관리 일지에 적혀 있지 않을까요?' },
      { wall: S, box: [57, 46, 32, 44], kind: 'reveal', name: '관리 일지', img: 'logbook', fact: `관리 일지: 작은 종은 ${V.q}분마다, 3시 정각에 두 종이 함께 울림`,
        html: `<b>관리 일지</b><br>· 작은 종은 ${big(V.q)}분마다 울린다<br>· 오늘 <b>3시 정각</b>에 두 종이 함께 울렸다` },
      { wall: S, box: [14, 5, 38, 85], kind: 'decoy', text: L >= 2 ? '계단은 모두 12칸이에요.' : '시계탑 꼭대기로 가는 나선 계단이에요.' },
      { wall: W, box: [19, 30, 24, 38], kind: 'reveal', name: '사탕 바구니', fact: `사탕 ${V.n1}개`, html: `사탕을 세어 보니 ${big(V.n1)}개예요.` },
      { wall: W, box: [69, 8, 10, 17], kind: 'reveal', name: '초콜릿 상자', img: 'choco-box', fact: `초콜릿 ${V.n2}개`, html: `초콜릿이 모두 ${big(V.n2)}개 들어 있어요.` },
    ],
    hints: V => [
      '큰 종과 관리 일지에서 두 종이 울리는 간격을 찾아요.',
      `${V.p}과 ${V.q}의 공배수 중 가장 작은 수를 구해요. 사탕·초콜릿은 공약수 중 가장 큰 수예요.`,
      `${V.p}, ${V.q}의 최소공배수는 ${V.L}이에요. ${V.n1}, ${V.n2}의 최대공약수는 ${V.g}예요.`,
    ],
    known: V => `큰 종 ${V.p}분, 작은 종 ${V.q}분, 3시 정각에 함께 / 사탕 ${V.n1}개, 초콜릿 ${V.n2}개`,
    puzzles: {
      main(P) {
        const V = P.V; let m = 0;
        const svg = P.overlay('svg', [0, 0, 100, 100]);
        const draw = () => {
          const ma = m * 6, ha = 90 + m * 0.5;
          svg.innerHTML = `<svg viewBox="0 0 1672 941" preserveAspectRatio="none"><circle cx="835" cy="446" r="285" fill="#f7e9cc"/>
            <g transform="rotate(${ha} 835 446)"><rect x="823" y="276" width="24" height="185" rx="12" fill="#5b3a26"/></g>
            <g transform="rotate(${ma} 835 446)"><rect x="827" y="186" width="16" height="275" rx="8" fill="#7a4a2c"/></g>
            <circle cx="835" cy="446" r="30" fill="#d9a441"/></svg>`;
          P.el.querySelector('#tm').textContent = `3시 ${m}분`;
        };
        P.panel(`<p class="q">${P.L === 0 ? `큰 종 ${V.p}분, 작은 종 ${V.q}분마다 울려요. 3시 정각 다음에 ` : '두 종이 '}다시 함께 울리는 시각에 분침을 맞춰요.</p>
          <div class="row"><button class="btn" data-d="-5">−5분</button><button class="btn" data-d="-1">−1분</button><b id="tm" class="tm"></b><button class="btn" data-d="1">+1분</button><button class="btn" data-d="5">+5분</button></div>
          <div class="row"><button class="btn gold" id="go">종 울리기</button></div>`);
        P.el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { m = (m + +b.dataset.d + 60) % 60; P.sfx('tap'); draw(); });
        draw();
        P.el.querySelector('#go').onclick = () => m === V.L ? (P.good('딩—동! 두 종이 함께 울렸어요!'), setTimeout(step2, 900)) : P.bad(`3시 ${m}분에는 두 종이 함께 울리지 않아요.`);
        const step2 = () => {
          svg.innerHTML = ''; let k = 1;
          P.panel(`<p class="q">${P.L === 0 ? `사탕 ${V.n1}개와 초콜릿 ${V.n2}개를` : '바구니의 사탕과 상자의 초콜릿을'} 남김없이 똑같이 나눠 줄 수 있는 <b>가장 많은</b> 친구 수는?</p>
            <div class="row"><button class="btn" data-d="-1">−</button><b id="k" class="tm"></b><button class="btn" data-d="1">+</button></div>
            <div class="row"><button class="btn gold" id="go2">나눠 주기</button></div>`);
          const show = () => P.el.querySelector('#k').textContent = `${k}명`; show();
          P.el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { k = Math.max(1, Math.min(20, k + +b.dataset.d)); P.sfx('tap'); show(); });
          P.el.querySelector('#go2').onclick = () => {
            if (k === V.g) return P.done();
            if (V.n1 % k === 0 && V.n2 % k === 0) P.bad(`${k}명에게도 똑같이 나눌 수 있지만, 더 많은 친구에게 나눌 수 있어요.`);
            else P.bad(`${k}명에게는 남김없이 똑같이 나눌 수 없어요.`);
          };
        };
      },
    },
  },

  // ───────────────────────── 1-3 기차역
  {
    id: '1-3', name: '기차역', unit: '규칙과 대응', icon: '🚂',
    clue: { icon: '🎫', img: '08-clue-train-group-ticket', title: '사무소 단체 승차권', text: '매표소에 “평균 탐정 사무소 단체 승차권”이 남아 있어요. 누가 예약했을까요?' },
    gen(R) { const w = R.pick([4, 6, 8]), k = R.int(6, 12); return { w, k, W: w * k }; },
    answer: V => `바퀴 수 = 칸 수 × ${V.w}, ${V.k}칸`,
    spots: (V, L) => [
      { wall: N, box: [10, 32, 86, 58], kind: 'reveal', name: '기차', fact: `기차 3칸 바퀴 ${V.w * 3}개`, html: `기차 3칸의 바퀴를 모두 세어 보니 ${big(V.w * 3)}개예요.` },
      { wall: E, box: [20, 18, 62, 62], kind: 'note', name: '시간표판',
        label: { box: [24, 30, 54, 40], cls: 'table', html: `<table><tr><th>칸 수</th><td>1</td><td>2</td></tr><tr><th>바퀴 수</th><td>${V.w}</td><td>${V.w * 2}</td></tr></table>` },
        fact: `시간표판: 1칸 바퀴 ${V.w}개, 2칸 바퀴 ${V.w * 2}개` },
      { wall: S, box: [60, 49, 11, 10], kind: 'decoy', text: L >= 2 ? '종이 더미: “512호 기차, 한 칸에 승객 20명”' : '빈 승차권 종이 더미예요.' },
      { wall: S, box: [36, 71, 30, 17], kind: 'reveal', name: '매표소 서랍', img: 'drawer2', html: '<img class="ic big" src="img/ic/02-item-group-ticket.webp" alt=""><br><b>단체 승차권</b>을 찾았어요.', item: 'ticket' },
      { wall: W, box: [18, 50, 31, 42], kind: 'reveal', name: '분실물 바구니', img: 'basket-lid', fact: `정비 기록: 바퀴 ${V.W}개`,
        html: `<b>정비 기록</b><br>“바퀴가 모두 ${big(V.W)}개인 기차를 만들 것”` },
      { wall: W, box: [60, 5, 20, 86], kind: 'puzzle', key: 'main', name: '신호기' },
    ],
    hints: V => [
      '시간표판에서 칸 수와 바퀴 수의 규칙을 찾고, 분실물 바구니의 정비 기록을 확인해요.',
      `한 칸이 늘 때마다 바퀴가 ${V.w}개씩 늘어나요.`,
      `바퀴 수 = 칸 수 × ${V.w}. 바퀴 ${V.W}개 → ${V.W} ÷ ${V.w} = ${V.k}칸.`,
    ],
    known: V => `1칸 바퀴 ${V.w}개, 2칸 ${V.w * 2}개 / 필요한 바퀴 ${V.W}개`,
    puzzles: {
      main(P) {
        const V = P.V;
        const opts = P.R.shuffle([
          { html: `바퀴 수 = 칸 수 × ${V.w}`, ok: true }, { html: `바퀴 수 = 칸 수 + ${V.w}` },
          { html: `바퀴 수 = 칸 수 × ${V.w + 2}` }, { html: `칸 수 = 바퀴 수 × ${V.w}` }]);
        choices(P, '칸 수와 바퀴 수 사이의 규칙 카드를 골라요.', opts, o => o.ok ? (P.good('규칙 카드가 딱 맞았어요!'), setTimeout(step2, 800)) : P.bad('시간표판의 1칸, 2칸을 넣어 확인해 봐요.'));
        const step2 = () => {
          let k = 3;
          P.panel(`<p class="q">${P.L === 0 ? `바퀴가 모두 ${V.W}개가 되도록` : '정비 기록에 맞게'} 레버로 기차 칸을 이어 붙여요.</p>
            <div class="train" id="tr"></div>
            <div class="row"><button class="btn" data-d="-1">칸 떼기</button><b id="k" class="tm"></b><button class="btn" data-d="1">칸 붙이기</button></div>
            <div class="row"><button class="btn gold" id="go">신호 켜기</button></div>`);
          const show = () => { P.el.querySelector('#k').textContent = `${k}칸`; P.el.querySelector('#tr').textContent = '🚃'.repeat(k); };
          show();
          P.el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { k = Math.max(1, Math.min(15, k + +b.dataset.d)); P.sfx('tap'); show(); });
          P.el.querySelector('#go').onclick = () => k === V.k ? P.done() : P.bad('신호등이 빨간색이에요. 바퀴 수가 맞지 않아요.');
        };
      },
    },
  },

  // ───────────────────────── 1-4 피자 가게
  {
    id: '1-4', name: '피자 가게', unit: '약분과 통분', icon: '🍕',
    clue: { icon: '📝', img: '09-clue-short-note', title: '“자네” 말투 메모', text: '주문서 아래에 “자네 몫은 따로 남겨 두겠네”라는 메모가 있어요. 누구 말투일까요?' },
    gen(R) {
      let p, q, k;
      do { q = R.int(3, 6); p = R.int(1, q - 1); k = R.int(2, 6); } while (gcd(p, q) !== 1 || q * k > 30);
      let a, b, c, d;
      do { b = R.int(2, 12); d = R.int(2, 12); a = R.int(1, b - 1); c = R.int(1, d - 1); }
      while (b === d || a * d === b * c || Math.abs(a / b - c / d) < 0.04 || Math.abs(a / b - c / d) > 0.3);
      return { p, q, k, P: p * k, Q: q * k, a, b, c, d, big: a * d > b * c ? 'A' : 'B' };
    },
    answer: V => `${V.p}/${V.q}, 더 많은 쪽 ${V.big}`,
    spots: (V, L) => [
      { wall: N, box: [30, 5, 44, 88], kind: 'puzzle', key: 'main', name: '화덕 앞 피자 판' },
      { wall: N, box: [77, 30, 15, 42], kind: 'decoy', text: L >= 2 ? '도마 뒤에 메뉴판: “피자 한 판 12,000원”' : '나무 도마예요.' },
      { wall: E, box: [42, 16, 22, 32], kind: 'note', name: '주문서',
        label: { box: [43, 18, 20, 27], cls: 'order', html: `주문서<br>${fr(V.P, V.Q)} 판` }, fact: `주문서: ${V.Q}분의 ${V.P}판` },
      { wall: E, box: [15, 17, 15, 24], kind: 'decoy', text: '토마토와 올리브 병이에요.' },
      { wall: S, box: [30, 27, 18, 32], kind: 'decoy', text: L >= 2 ? '계산대 화면: “배달 번호 1234”' : '오래된 계산대예요.' },
      { wall: S, box: [32, 69, 42, 19], kind: 'reveal', name: '계산대 서랍', img: 'counter-drawer', openImg: 'counter-drawer-open-cup', html: '<b>계량컵</b>을 찾았어요. 2층 주방에서 쓸 수 있겠어요.', item: 'cup' },
      { wall: W, box: [24, 33, 26, 26], kind: 'reveal', name: '피자 상자 A', img: 'pizza-box-a', sprite: true, fact: `상자 A: ${V.b}조각 중 ${V.a}조각`,
        pizza: [V.a, V.b], html: `상자 A: 똑같이 ${V.b}조각으로 나눈 피자 중 ${big(V.a)}조각이 남았어요.` },
      { wall: W, box: [52, 33, 26, 26], kind: 'reveal', name: '피자 상자 B', img: 'pizza-box-b', sprite: true, fact: `상자 B: ${V.d}조각 중 ${V.c}조각`,
        pizza: [V.c, V.d], html: `상자 B: 똑같이 ${V.d}조각으로 나눈 피자 중 ${big(V.c)}조각이 남았어요.` },
    ],
    hints: V => [
      '냉장고의 주문서와 선반의 피자 상자 두 개를 확인해요.',
      `분모와 분자를 둘의 최대공약수로 나눠요. 두 상자는 분모를 같게 통분해서 비교해요.`,
      `${V.Q}분의 ${V.P} = ${V.q}분의 ${V.p}. A는 ${V.b}분의 ${V.a}, B는 ${V.d}분의 ${V.c} → 통분하면 ${V.a * V.d}/${V.b * V.d}와 ${V.c * V.b}/${V.b * V.d}.`,
    ],
    known: V => `주문서 ${V.Q}분의 ${V.P}판 / 상자 A ${V.b}분의 ${V.a}, 상자 B ${V.d}분의 ${V.c}`,
    puzzles: {
      main(P) {
        const V = P.V, seen = new Set([`${V.p}/${V.q}`]);
        const opts = [{ html: fr(V.p, V.q), ok: true }];
        if (V.k % 2 === 0 && V.k > 2) { opts.push({ html: fr(V.P / 2, V.Q / 2), half: true }); seen.add(`${V.P / 2}/${V.Q / 2}`); }
        for (let t = 0; opts.length < 4 && t < 200; t++) {
          const d = P.R.int(2, 9), n = P.R.int(1, d - 1); if (gcd(n, d) !== 1 || seen.has(`${n}/${d}`) || n * V.q === d * V.p) continue;
          seen.add(`${n}/${d}`); opts.push({ html: fr(n, d) });
        }
        choices(P, `주문서의 ${P.L === 0 ? fr(V.P, V.Q) : ''} 판을 <b>기약분수</b>로 나타내면?`, P.R.shuffle(opts),
          o => o.ok ? (P.good('정답! 주문서가 맞게 고쳐졌어요.'), setTimeout(step2, 800)) : P.bad(o.half ? '크기는 같지만 아직 더 약분할 수 있어요.' : '분모와 분자를 같은 수로 나눠 봐요.'));
        const step2 = () => choices(P, `${P.L === 0 ? `상자 A(${fr(V.a, V.b)}판)와 상자 B(${fr(V.c, V.d)}판)` : '상자 A와 상자 B'} 중 피자가 더 많은 쪽은?`,
          [{ html: '상자 A', v: 'A' }, { html: '상자 B', v: 'B' }, { html: '똑같아요', v: '=' }],
          o => o.v === V.big ? P.done() : P.bad('두 분수의 분모를 같게 만들어 비교해 봐요.'));
      },
    },
  },

  // ───────────────────────── 1-5 물탱크
  {
    id: '1-5', name: '물탱크', unit: '분수의 덧셈과 뺄셈', icon: '💧',
    clue: { icon: '🐢', img: '10-clue-wet-shell-print', title: '등딱지 자국', text: '물탱크 옆 젖은 바닥에 둥글고 울퉁불퉁한 자국이 찍혀 있어요.' },
    gen(R) {
      const all = [[1, 2], [1, 3], [1, 4], [1, 6]];
      const pick = R.shuffle(all), use = pick.slice(0, 2);
      const T = new Frac(1, use[0][1]).add(new Frac(1, use[1][1]));
      let m, n, x, y;
      do { m = R.int(2, 3); n = R.pick([4, 5, 6, 8]); x = R.int(1, n - 2); y = R.int(x + 1, n - 1); } while (gcd(x, n) !== 1 && x !== 1);
      // 앞 3개(견습·정식)에 정답 물통 2개가 꼭 들어가고, 4번째는 명탐정용 물통
      return { jugs: [...R.shuffle([pick[0][1], pick[1][1], pick[2][1]]), pick[3][1]], tn: T.n, td: T.d, m, n, x, y };
    },
    answer: V => `목표 ${V.tn}/${V.td}L, 뺄셈 ${V.m - 1}과 ${V.n + V.x - V.y}/${V.n}`,
    spots: (V, L) => [
      { wall: N, box: [32, 4, 42, 88], kind: 'puzzle', key: 'main', name: '물탱크',
        label: { box: [35, 27, 24, 22], cls: 'float', html: `${fr(V.tn, V.td)}<span class="u">L</span>` } },
      { wall: E, box: [26, 29, 56, 44], kind: 'reveal', name: '선반 가림판', img: 'shelf-cover', sprite: true, openImg: 'shelf-cover-up',
        fact: `물통: ${V.jugs.slice(0, L >= 2 ? 4 : 3).map(d => `${d}분의 1L`).join(', ')}`,
        html: `가림판 뒤에 물통이 있어요. 눈금을 읽어 보니<br>${V.jugs.slice(0, L >= 2 ? 4 : 3).map(d => fr(1, d) + 'L').join(' &nbsp; ')}`, flag: 'jugs' },
      { wall: S, box: [27, 8, 50, 82], kind: 'puzzle', key: 'gate', name: '수문' },
      { wall: W, box: [31, 66, 32, 20], kind: 'decoy', text: '젖은 바닥에 둥글고 울퉁불퉁한 자국이 찍혀 있어요…' },
      { wall: W, box: [34, 2, 46, 40], kind: 'decoy', text: '물이 똑똑 떨어지는 파이프예요.' },
    ],
    hints: V => [
      '가림판 뒤의 물통 눈금과 탱크의 목표 눈금을 확인해요.',
      `목표 ${V.tn}/${V.td}L가 되는 두 물통을 찾아 통분해서 더해요. 수문은 받아내림이 있는 뺄셈이에요.`,
      `${V.m}과 ${V.x}/${V.n}은 ${V.m - 1}과 ${V.n + V.x}/${V.n}로 바꿔서 ${V.y}/${V.n}을 빼요.`,
    ],
    known: V => `목표 ${V.tn}/${V.td}L / 물통 ${V.jugs.map(d => '1/' + d).join(', ')}L`,
    puzzles: {
      main(P) {
        const V = P.V, T = new Frac(V.tn, V.td), jugs = V.jugs.slice(0, P.L >= 2 ? 4 : 3);
        const know = P.L === 0 || P.flag('jugs');
        let used = [], sum = new Frac(0);
        const fill = P.overlay('tank', [61, 37, 32, 42]);
        const draw = () => {
          fill.innerHTML = `<div class="water" style="height:${Math.min(1, sum.v) * 100}%"></div><div class="mark" style="bottom:${T.v * 100}%"><span>목표</span></div>`;
          P.el.querySelector('#sum').innerHTML = `지금 탱크: ${frF(sum)} L`;
          P.el.querySelectorAll('.jug').forEach(b => b.disabled = used.includes(+b.dataset.i));
        };
        P.panel(`<p class="q">물통을 골라 부어서 탱크를 ${P.L === 0 ? `<b>${fr(V.tn, V.td)}L</b>` : '목표 눈금'}에 딱 맞춰요. (물통마다 한 번씩)</p>
          <div class="row">${jugs.map((d, i) => `<button class="btn jug" data-i="${i}">🫙 ${know ? fr(1, d) + 'L' : '?L'}</button>`).join('')}</div>
          <div class="row"><b id="sum" class="tm"></b><button class="btn" id="emp">비우기</button><button class="btn gold" id="go">수문 확인</button></div>`);
        P.el.querySelectorAll('.jug').forEach(b => b.onclick = () => {
          if (!know) return P.say('물통 눈금을 모르겠어요. 물통이 어디 숨어 있을까요?');
          const i = +b.dataset.i; used.push(i); sum = sum.add(new Frac(1, jugs[i])); P.sfx('whoosh'); draw();
        });
        P.el.querySelector('#emp').onclick = () => { used = []; sum = new Frac(0); draw(); };
        P.el.querySelector('#go').onclick = () => sum.eq(T) ? P.done() : P.bad(sum.cmp(T) > 0 ? '물이 넘쳤어요!' : '아직 목표 눈금에 모자라요.');
        draw();
      },
      gate(P) {
        const V = P.V;
        if (!P.solved('main')) return P.close('수문이 꽉 잠겨 있어요. 물탱크부터 목표 눈금에 맞춰야 해요.');
        const ans = new Frac(V.m * V.n + V.x - V.y, V.n), seen = new Set([ans.n + '/' + ans.d]);
        const opts = [{ html: frF(ans), ok: true }];
        const cand = [new Frac(V.m * V.n + V.y - V.x, V.n), new Frac((V.m - 1) * V.n + (V.y - V.x), V.n), new Frac(V.m * V.n - V.x - V.y, V.n), ans.add(new Frac(1)), ans.sub(new Frac(1, V.n))];
        for (const c of cand) { const k = c.n + '/' + c.d; if (c.n > 0 && !seen.has(k) && opts.length < 4) { seen.add(k); opts.push({ html: frF(c) }); } }
        choices(P, `수문을 열려면 ${fr(V.x, V.n, V.m)}L 에서 ${fr(V.y, V.n)}L 를 덜어 내야 해요. 남는 물은?`, P.R.shuffle(opts),
          o => o.ok ? P.done() : P.bad(`${V.x}/${V.n}에서 ${V.y}/${V.n}을 뺄 수 없으면 자연수에서 1을 받아내려요.`));
      },
    },
  },

  // ───────────────────────── 1-6 설계실
  {
    id: '1-6', name: '설계실', unit: '다각형의 넓이', icon: '📐',
    clue: { icon: '🔖', img: '11-clue-detective-stamp', title: '탐정 사무소 도장', text: '평면도 구석에 탐정 사무소 도장이 찍혀 있어요. 설계도를 만든 사람은…?' },
    gen(R) {
      for (;;) {
        const t = R.int(3, 7), b = t + R.int(2, 6), h = R.int(2, 8);
        if ((t + b) * h % 2 === 0 && (t + b) * h / 2 <= 99 && b <= 12) return { t, b, h, A: (t + b) * h / 2 };
      }
    },
    answer: V => `윗변 ${V.t}, 아랫변 ${V.b}, 높이 ${V.h} → ${V.A}㎡`,
    spots: (V, L) => {
      const memo = `메모: “비밀 방의 높이는 ${big(V.h)}m”`;
      return [
        { wall: N, box: [31, 7, 44, 84], kind: 'measure', name: '평면도', trap: V },
        { wall: E, box: [27, 10, 51, 74], kind: 'note', name: '설계 포스터',
          label: { box: [32, 26, 40, 40], cls: 'poster', html: `비밀 방 설계도<br>윗변 ${big(V.t)}m` }, fact: `설계 포스터: 윗변 ${V.t}m` },
        { wall: E, box: [80, 40, 16, 52], kind: 'decoy', text: '둘둘 만 도면이에요. 펼쳐 보니 1층 지도예요.' },
        { wall: S, box: [7, 44, 18, 38], kind: 'reveal', name: '서랍장', img: 'drawer3',
          html: L >= 2 ? '서랍 바닥에 낙서: “높이는 발밑에 숨겨 두었네”' : memo, fact: L >= 2 ? null : `메모: 높이 ${V.h}m` },
        { wall: S, box: [27, 80, 50, 16], kind: 'reveal', name: '바닥 덮개', img: '1-6-floor-hatch', openImg: '1-6-floor-hatch-edge',
          need: L >= 2 ? (P => P.roomSolved('1-5') ? null : '바닥 덮개가 물에 잠겨 꽉 끼어 있어요. 물탱크 방을 먼저 해결해야 할 것 같아요.') : null,
          html: L >= 2 ? memo : '먼지만 쌓여 있어요.', fact: L >= 2 ? `메모: 높이 ${V.h}m` : null },
        { wall: S, box: [26, 28, 58, 34], kind: 'puzzle', key: 'main', name: '설계 책상' },
        { wall: W, box: [16, 8, 30, 64], kind: 'decoy', text: L >= 2 ? '창문 아래 쪽지: “창문 너비 1.5m”' : '창밖으로 운동장이 보여요.' },
        { wall: W, box: [56, 6, 32, 82], kind: 'decoy', text: L >= 2 ? '문에 붙은 쪽지: “문 높이 2m”' : '복도로 나가는 문이에요.' },
      ];
    },
    hints: V => [
      '포스터, 서랍, 평면도에서 사다리꼴의 윗변·아랫변·높이를 모아요. 아랫변은 자로 재야 해요.',
      '사다리꼴의 넓이 = (윗변 + 아랫변) × 높이 ÷ 2',
      `(${V.t} + ${V.b}) × ${V.h} ÷ 2 = ${V.A}`,
    ],
    known: V => `윗변 ${V.t}m, 아랫변 ${V.b}m, 높이 ${V.h}m`,
    puzzles: {
      main(P) {
        const V = P.V; let d = [0, 0];
        // 책상 위 모눈종이를 학생 숫자에 맞는 사다리꼴로 다시 그려요 (원근에 맞춘 사각형)
        const q = { tl: [12.5, 26.5], tr: [67.5, 26.5], br: [69, 71], bl: [10.5, 71] }, C = 14, Rw = 9;
        const at = (u, v) => [0, 1].map(k => (1 - v) * ((1 - u) * q.tl[k] + u * q.tr[k]) + v * ((1 - u) * q.bl[k] + u * q.br[k]));
        const pt = (c, r) => at(c / C, r / Rw).join(',');
        let g = '';
        for (let c = 0; c <= C; c++) g += `<line x1="${at(c / C, 0)[0]}" y1="${at(c / C, 0)[1]}" x2="${at(c / C, 1)[0]}" y2="${at(c / C, 1)[1]}"/>`;
        for (let r = 0; r <= Rw; r++) g += `<line x1="${at(0, r / Rw)[0]}" y1="${at(0, r / Rw)[1]}" x2="${at(1, r / Rw)[0]}" y2="${at(1, r / Rw)[1]}"/>`;
        const c0 = Math.floor((C - V.b) / 2), r0 = Math.floor((Rw - V.h) / 2), off = Math.floor((V.b - V.t) / 2);
        const poly = [pt(c0 + off, r0), pt(c0 + off + V.t, r0), pt(c0 + V.b, r0 + V.h), pt(c0, r0 + V.h)].join(' ');
        P.overlay('svg', [0, 0, 100, 100]).innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon points="${[q.tl, q.tr, q.br, q.bl].map(p => p.join(',')).join(' ')}" fill="#f8efdf"/>
          <g stroke="#7d8fa8" stroke-width=".8" vector-effect="non-scaling-stroke" fill="none">${g.replace(/<line /g, '<line vector-effect="non-scaling-stroke" ')}</g>
          <polygon points="${poly}" fill="rgba(90,140,220,.15)" stroke="#1d3f8f" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`;
        const lock = P.overlay('dial', [79.5, 50, 14, 15]);
        const draw = () => lock.innerHTML = d.map((x, i) => `<div class="dg"><button data-i="${i}" data-s="1">▲</button><b>${x}</b><button data-i="${i}" data-s="-1">▼</button></div>`).join('');
        lock.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; d[i] = (d[i] + +b.dataset.s + 10) % 10; P.sfx('tap'); draw(); };
        draw();
        P.panel(`<p class="q">${P.L === 0 ? `윗변 ${V.t}m, 아랫변 ${V.b}m, 높이 ${V.h}m인 ` : ''}사다리꼴 비밀 방의 넓이(㎡)를 자물쇠에 맞춰요.</p>
          <div class="row"><button class="btn gold" id="go">자물쇠 열기</button></div>`);
        P.el.querySelector('#go').onclick = () => (d[0] * 10 + d[1] === V.A) ? P.done() : P.bad('자물쇠가 열리지 않아요.');
      },
    },
  },
];
