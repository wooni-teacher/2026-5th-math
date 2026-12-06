// 평균 탐정 사무소: 사라진 황금 줄넘기 — 스토리와 퍼즐 데이터
// (스토리 문서의 대사·숫자·정답을 그대로 옮겼어요.)

export const A = 'assets/';

export const PEOPLE = {
  hiro:    { name: '히로', img: A + 'chars/hiro.webp', pitch: 1.35 },
  bueong:  { name: '부엉 교장', img: A + 'chars/bueong-principal.webp', pitch: 0.8 },
  goreuni: { name: '고르니 탐정 (무전)', img: A + 'chars/goreuni.webp', pitch: 0.7 },
  thief:   { name: '괴도 울퉁불퉁', img: A + 'chars/ulttung-thief.webp', pitch: 0.6 },
  guri:    { name: '구리', img: A + 'chars/guri.webp', pitch: 0.85 },
  tosil:   { name: '토실', img: A + 'chars/tosil.webp', pitch: 1.2 },
  doto:    { name: '도토', img: A + 'chars/doto.webp', pitch: 1.15 },
  nyang:   { name: '냥냥 선생님', img: A + 'chars/nyangnyang.webp', pitch: 1.05 },
  kkwaegi: { name: '꽥이', img: A + 'chars/kkwaegi.webp', pitch: 1.25 },
  girl:    { name: '견습 탐정', img: A + 'chars/detective-girl.webp', pitch: 1.1 },
  boy:     { name: '견습 탐정', img: A + 'chars/detective-boy.webp', pitch: 0.95 },
  narr:    { name: '', img: null, pitch: 1 },
};

export const SUSPECTS = [
  { id: 'guri',    name: '구리',      job: '너구리 경비원',          claim: '"정문에서 밤새 순찰했어요."', stride: 41, look: '큰 꼬리, 꿀땅콩 과자를 좋아함' },
  { id: 'tosil',   name: '토실',      job: '토끼 육상부 코치',        claim: '"집에서 잤어요."', stride: 72, look: '깡충 뜀, 짧은 꼬리' },
  { id: 'doto',    name: '도토',      job: '다람쥐 매점 주인',        claim: '"밤새 매점에서 과자를 포장했어요. 한 시간에 평균 15봉지씩이요."', stride: 39, look: '큰 꼬리, 반짝이는 물건을 모음' },
  { id: 'nyang',   name: '냥냥 선생님', job: '고양이 미술 선생님',     claim: '"미술실에서 5시간 동안 그림을 그렸어요. 한 시간에 평균 4장씩이요."', stride: 40, look: '긴 꼬리' },
  { id: 'kkwaegi', name: '꽥이',      job: '오리 · 6학년 줄넘기부 주장', claim: '"황금 줄넘기는 내일 내가 받을 거였는데요!"', stride: 24, look: '뒤뚱뒤뚱, 꼬리 거의 없음' },
];

export const EVIDENCE = {
  footprint: { name: '진흙 발자국', icon: A + 'icons/footprint.webp', text: '체육 창고 바닥의 진흙 발자국이 복도로 이어져 있어요.' },
  acorn:     { name: '도토리 껍질', icon: A + 'icons/acorn.webp', text: '줄넘기 상자 틈에서 나온 도토리 껍질 조각이에요.' },
  stride:    { name: '보폭 평균 40cm', icon: A + 'icons/stride.webp', text: '복도 발자국 6곳의 보폭 평균은 40cm예요. 범인의 보폭은 약 40cm예요.' },
  paintings: { name: '냥냥 선생님의 그림', icon: A + 'icons/paintings.webp', text: '5시간 동안 20장, 한 시간에 평균 4장. 10시~11시에는 6장을 그렸어요. 냥냥 선생님의 말은 사실이에요.' },
  tail:      { name: '꼬리 그림자', icon: A + 'icons/tail-shadow.webp', text: '복도 CCTV 10시 20분: 커다란 꼬리를 가진 작은 그림자가 지나갔어요.' },
  snack:     { name: '과자 부스러기', icon: A + 'icons/snack.webp', text: '트로피실의 꿀땅콩 과자 부스러기. 하루 평균은 구리 6봉지, 도토 4봉지예요.' },
  cctv:      { name: '정문 CCTV', icon: A + 'icons/cctv.webp', text: '밤 10시부터 11시까지 구리는 정문 의자에 앉아 한 번도 자리를 뜨지 않았어요.' },
  torn:      { name: '찢긴 포장 기록표', icon: A + 'icons/torn-sheet.webp', text: '평균 15봉지씩 4시간이면 60봉지여야 하는데 실제는 45봉지. 10시~11시에는 0봉지예요.' },
};

export const PROLOGUE = [
  { bg: A + 'art/cover.webp', lines: [
    { who: 'narr', text: '체육대회 날 아침, 평균 탐정 사무소에 다급한 손님이 찾아왔어요.' },
    { who: 'bueong', text: '큰일 났어요! 오늘이 체육대회인데, 우승 트로피인 황금 줄넘기가 사라졌어요!' },
    { who: 'goreuni', text: '콜록… 나는 감기 때문에 못 가네. 견습 탐정, 자네가 가 주게. 히로가 함께 갈 걸세.' },
    { who: 'hiro', text: '걱정 마세요. 제가 벽에 붙어서 단서를 다 찾을 거예요… 아마도 말이랄까?' },
  ]},
  { bg: A + 'art/room0-trophy.webp', lines: [
    { who: 'narr', text: '트로피실. 빈 진열장 앞에 진흙 발자국, 열린 창문, 그리고 울퉁불퉁한 글씨의 편지가 놓여 있어요.' },
    { letter: '반짝이는 건 똑같이 나누면 재미없지. 그래서 황금 줄넘기는 내가 가져간다!\n\n나를 잡고 싶으면 별관의 문 다섯 개를 열어 봐라.\n모든 자물쇠는 네가 제일 싫어하는 "평균"으로만 열린다. 크크크.\n\n— 괴도 울퉁불퉁' },
    { who: 'narr', text: '편지를 집어 드는 순간, 철컥! 별관 문이 모두 잠겨요. 벽의 화살표가 체육 창고 쪽을 가리켜요.', sfx: 'door' },
    { who: 'hiro', text: '갇혔어요! 하지만 괴도가 자물쇠마다 단서를 남겼으니, 문을 열수록 범인에게 가까워질 거랄까?' },
  ]},
];

// 단계: 0 시작 → 1 체육 창고 해결 → 2 복도 해결 → 3 미술실 해결 → 4 매점 해결 → 5 경비실 해결(최종 추리)
export const OBJECTIVES = [
  '1번 방 체육 창고를 조사해요',
  '2번 복도의 진흙 발자국을 조사해요',
  '3번 방 미술실을 조사해요',
  '4번 방 매점을 조사해요',
  '5번 방 경비실을 조사해요',
  '최종 추리로 괴도의 정체를 밝혀요',
  '사건 해결!',
];

export const ROOMS = {
  gym: {
    no: 1, stage: 0, name: '체육 창고', sub: '고르게의 방', bg: A + 'art/room1-gym.webp',
    letter: '울퉁불퉁한 게 좋은데… 이 상자들을 고르게 만들면 한 상자에 몇 개씩일까? 그 수가 비밀번호다.',
    intro: [{ who: 'hiro', text: '줄넘기 상자 네 개의 높이가 제각각이에요. 상자를 눌러서 줄넘기를 옮겨 볼까요?' }],
    hotspots: [
      { id: 'boxes', x: 51, y: 73, label: '줄넘기 상자', action: 'boxes' },
      { id: 'acorn', x: 13, y: 88, label: '작은 조각', say: [{ who: 'hiro', text: '상자 옆에 도토리 껍질 조각이 떨어져 있어요. 누가 먹다 흘렸을까요?' }] },
      { id: 'prints', x: 61, y: 55, label: '바닥 자국', say: [{ who: 'hiro', text: '바닥의 진흙 발자국이 문밖 복도로 이어져 있어요!' }] },
      { id: 'lock', x: 60, y: 28, label: '문 자물쇠', action: 'lock' },
    ],
    lock: { slots: [{ len: 1, suffix: '개' }], answer: [5], title: '체육 창고 자물쇠', q: '상자를 고르게 하면 한 상자에 몇 개?' },
    boxes: [7, 3, 6, 4],
    hints: [
      '가장 높은 상자에서 하나를 꺼내 가장 낮은 상자에 넣어 보면 어떨까?',
      '7개짜리 상자에서 2개를 3개짜리 상자로 옮기면 둘 다 5개가 되네?',
      '모두 똑같은 높이가 되면, 그 높이가 바로 평균이래!',
    ],
    reward: ['footprint', 'acorn'],
    solved: [
      { who: 'hiro', text: '7 + 3 + 6 + 4 = 20, 20 ÷ 4 = 5! 고르게 하면 한 상자에 5개예요.' },
      { who: 'hiro', text: '창고 바닥의 진흙 발자국이 복도로 이어져 있어요. 복도를 조사해 볼까요?' },
    ],
  },
  hall: {
    no: 2, stage: 1, name: '복도', sub: '발자국의 방', bg: A + 'art/room2-hallway.webp',
    letter: '내 걸음은 들쭉날쭉해서 아무도 못 알아내지. 평균을 구할 줄 안다면 몰라도.',
    intro: [{ who: 'hiro', text: '발자국 사이의 간격을 재 볼까요? 줄자를 눌러 보세요.' }],
    hotspots: [
      { id: 'tape', x: 71, y: 79, label: '줄자', action: 'measure' },
      { id: 'prints', x: 52, y: 63, label: '진흙 발자국', say: [{ who: 'hiro', text: '발자국이 7개 찍혀 있어요. 발자국 사이 간격(보폭)은 6곳이에요.' }] },
      { id: 'lock', x: 81, y: 33, label: '문 자물쇠', action: 'lock' },
    ],
    lock: { slots: [{ len: 2, suffix: 'cm' }], answer: [40], title: '복도 자물쇠', q: '보폭의 평균은 몇 cm?' },
    strides: [38, 42, 40, 37, 43, 40],
    hints: [
      '하나하나는 달라도 평균을 구하면 범인의 평소 걸음을 알 수 있을 거래.',
      '먼저 6개를 모두 더해 볼까? 38 + 42 = 80이니까 짝을 지어 더하면 쉬울지도?',
      '합은 240이야. 몇 개로 나눠야 할까?',
    ],
    reward: ['stride'],
    solved: [
      { who: 'hiro', text: '합 240 ÷ 6 = 40! 범인의 보폭은 약 40cm예요.' },
      { who: 'hiro', text: '용의자들의 보폭과 비교해 봐요. 평균과 3cm 넘게 차이 나는 토실(72cm)과 꽥이(24cm)는 범인이 아니에요!' },
    ],
    eliminate: ['tosil', 'kkwaegi'],
  },
  art: {
    no: 3, stage: 2, name: '미술실', sub: '알리바이의 방', bg: A + 'art/room3-art.webp',
    letter: '고양이 선생님 말이 진짜일까? 평균 공식으로 확인해 봐라.',
    intro: [
      { who: 'nyang', text: '나는 밤 7시부터 12시까지 5시간 동안 미술실에서 그림을 그렸어요. 한 시간에 평균 4장씩이요.' },
      { who: 'hiro', text: '정말일까요? 미술실 CCTV에 시간마다 완성한 그림 수가 남아 있대요.' },
    ],
    hotspots: [
      { id: 'cctv', x: 75, y: 31, label: 'CCTV 화면', action: 'artchart' },
      { id: 'easel', x: 50, y: 36, label: '이젤', say: [{ who: 'hiro', text: '물감이 아직 덜 말랐어요. 밤늦게까지 그린 게 맞나 봐요.' }] },
      { id: 'clock', x: 81, y: 13, label: '시계', say: [{ who: 'hiro', text: '범행 시간은 밤 10시부터 11시 사이예요. 그 시간에 선생님은 뭘 하고 있었을까요?' }] },
      { id: 'lock', x: 50, y: 88, label: '자물쇠', action: 'lock' },
    ],
    lock: { slots: [{ label: '합', len: 2 }, { op: '÷' }, { label: '시간 수', len: 1 }, { op: '=' }, { label: '평균', len: 1 }], answer: [20, 5, 4], title: '미술실 자물쇠', q: '빈칸을 채워 평균 공식을 완성해요.' },
    chart: [['7시', 3], ['8시', 5], ['9시', 4], ['10시', 6], ['11시', 2]],
    hints: [
      '평균은 "모두 더한 값 ÷ 개수"래.',
      '3 + 5 + 4 + 6 + 2는 얼마일까?',
      '20장을 5시간에 고르게 나누면?',
    ],
    reward: ['paintings', 'tail'],
    solved: [
      { who: 'hiro', text: '20 ÷ 5 = 4! 냥냥 선생님 말은 사실이에요. 범행 시간인 10시~11시에 가장 많은 6장을 그렸어요.' },
      { who: 'hiro', text: '그런데 복도 CCTV 10시 20분 화면에… 커다란 꼬리를 가진 작은 그림자가 지나가요!' },
      { who: 'hiro', text: '남은 용의자 구리와 도토 둘 다 꼬리가 커요. 아직 누군지 알 수 없어요.' },
    ],
    eliminate: ['nyang'],
  },
  store: {
    no: 4, stage: 3, name: '매점', sub: '과자 부스러기의 방', bg: A + 'art/room4-store.webp',
    letter: '범인은 꿀땅콩 과자를 하루에 더 많이 먹는 자다. 합만 보고 판단하면 함정에 빠질걸?',
    intro: [{ who: 'hiro', text: '무전이 왔어요! 트로피실에서 꿀땅콩 과자 부스러기가 발견됐대요. 매점 장부를 살펴볼까요?' }],
    hotspots: [
      { id: 'ledger', x: 48, y: 52, label: '매점 장부', action: 'ledger' },
      { id: 'crumbs', x: 69, y: 55, label: '부스러기', say: [{ who: 'hiro', text: '트로피실에서 나온 것과 똑같은 꿀땅콩 과자 부스러기예요.' }] },
      { id: 'jar', x: 71, y: 44, label: '과자 병', say: [{ who: 'hiro', text: '꿀땅콩 과자가 가득해요. 매점에서는 누구나 가져갈 수 있겠죠?' }] },
      { id: 'lock', x: 50, y: 88, label: '자물쇠', action: 'lock' },
    ],
    lock: { slots: [{ label: '구리 평균', len: 1 }, { label: '도토 평균', len: 1 }], answer: [6, 4], title: '매점 자물쇠', q: '하루 평균 몇 봉지씩 먹었을까요?' },
    ledger: [['구리', 4, [6, 5, 7, 6], 24], ['도토', 6, [4, 5, 3, 6, 4, 2], 24]],
    hints: [
      '합이 같아도 며칠 동안 먹었는지가 다르면 어떨까?',
      '날수가 다르면 평균으로 비교해야 공평하대.',
      '구리는 4일, 도토는 6일이야. 각자 24를 날수로 나눠 봐.',
    ],
    reward: ['snack'],
    solved: [
      { who: 'hiro', text: '구리 24 ÷ 4 = 6, 도토 24 ÷ 6 = 4. 합은 같지만 하루 평균은 구리가 더 많아요!' },
      { who: 'hiro', text: '구리 아저씨가 범인일까요? 그런데… 과자는 매점에서 누구나 가져갈 수 있지 않을까?' },
    ],
    suspect: 'guri',
  },
  security: {
    no: 5, stage: 4, name: '경비실', sub: '사라진 숫자의 방', bg: A + 'art/room5-security.webp',
    letter: '마지막 문이다. 사라진 숫자를 찾으면 거짓말쟁이가 보일 거다. …찾을 수 있다면.',
    intro: [
      { who: 'doto', text: '나는 밤 7시부터 11시까지 4시간 동안, 한 시간에 평균 15봉지씩 과자를 포장했어요.' },
      { who: 'hiro', text: '책상 위에 정문 CCTV와 도토의 포장 기록표가 있어요. 둘 다 살펴봐요.' },
    ],
    hotspots: [
      { id: 'cctv', x: 26, y: 53, label: '정문 CCTV', action: 'gatecctv' },
      { id: 'sheet', x: 70, y: 70, label: '포장 기록표', action: 'sheet' },
      { id: 'lock', x: 92, y: 39, label: '문 자물쇠', action: 'lock' },
    ],
    lock: { slots: [{ label: '있어야 할 봉지', len: 2 }, { label: '10시 봉지', len: 2 }], answer: [60, 0], title: '경비실 자물쇠', q: '도토의 말대로라면 몇 봉지? 찢긴 10시 칸은 몇 봉지?' },
    hints: [
      '평균이 15이고 4시간이면, 전부 합한 값은 어떻게 구할까?',
      '평균 × 개수 = 합이래. 15 × 4는?',
      '실제 45봉지에서 7시, 8시, 9시 봉지를 빼면 10시 봉지가 나와.',
    ],
    reward: ['cctv', 'torn'],
    solved: [
      { who: 'hiro', text: '15 × 4 = 60봉지가 있어야 하는데 실제는 45봉지. 45 − 16 − 14 − 15 = 0!' },
      { who: 'hiro', text: '범행 시간인 10시~11시에 도토는 한 봉지도 포장하지 않았어요. "평균 15봉지"는 거짓말이에요!' },
      { who: 'hiro', text: '그리고 정문 CCTV를 보면 구리 아저씨는 그 시간에 정문에 있었어요. 이제 최종 추리를 할 시간이에요!' },
    ],
    clear: ['guri'],
  },
};

export const FINAL = {
  culprit: 'doto',
  evidence: ['stride', 'tail', 'torn'],
  wrong: {
    guri: '과자 부스러기만 보고 잡으면 안 돼요! 10시~11시 정문 CCTV를 다시 봐요.',
    nyang: '선생님 말은 평균으로 확인했잖아요. 10시에 그림을 6장이나 그렸대요.',
    tosil: '보폭이 72cm라 평균 40cm와 너무 달라요.',
    kkwaegi: '보폭이 24cm라 평균 40cm와 너무 달라요.',
  },
  weak: '범인은 맞는 것 같은데, 증거가 약해요. 보폭, 꼬리, 그리고 도토가 10시에 어디 있었는지 보여 주는 카드가 필요하지 않을까?',
};

export const ENDING = [
  { bg: A + 'art/room5-security.webp', lines: [
    { who: 'player', text: '괴도 울퉁불퉁, 당신의 정체는 바로… 매점 주인 도토예요!' },
    { who: 'doto', text: '히익! 어, 어떻게 알았지?' },
    { who: 'player', text: '첫째, 범인의 보폭 평균은 40cm인데 도토 씨는 39cm예요. 둘째, 10시 20분 복도에 큰 꼬리 그림자가 지나갔어요.' },
    { who: 'player', text: '셋째, 한 시간에 평균 15봉지씩 4시간 포장했다면 60봉지가 있어야 하는데 실제로는 45봉지뿐이에요. 10시부터 11시까지 한 봉지도 포장하지 않은 거죠. 그 시간에 트로피실에 있었던 거예요!' },
    { who: 'hiro', text: '그리고 트로피실의 꿀땅콩 과자 부스러기도 도토 씨가 일부러 뿌렸을 거예요. 구리 아저씨가 좋아하는 과자니까요… 맞을까?' },
    { who: 'doto', text: '…맞아요. 반짝이는 황금 줄넘기를 보니까 도토리처럼 내 창고에 꼭 숨겨 두고 싶었어요. 똑같이 나누는 건 손해 보는 것 같아서 싫었거든요.' },
    { who: 'narr', text: '황금 줄넘기는 학교 뒤 큰 참나무 구멍, 도토의 도토리 창고에서 발견됐어요. 체육대회는 무사히 열렸어요!', sfx: 'fanfare' },
  ]},
  { bg: A + 'art/room4-store.webp', lines: [
    { who: 'doto', text: '미안한 마음으로 오늘 응원하러 온 친구들에게 꿀땅콩 과자를 나눠 줄게요. 과자 45봉지를 우리 반 15명에게 고르게 나누면 한 명에게 몇 봉지씩일까요?' },
  ]},
];

export const EPILOGUE_LOCK = { slots: [{ label: '한 명에게', len: 2, suffix: '봉지' }], answer: [3], title: '마지막 문제', q: '과자 45봉지를 15명에게 고르게 나누면?', hints: ['고르게 나누는 건 평균과 같아!', '45 ÷ 15를 계산해 봐.', '15 × 3 = 45야.'] };

export const EPILOGUE_END = [
  { who: 'hiro', text: '45 ÷ 15 = 3! 한 명에게 3봉지씩이에요.' },
  { who: 'goreuni', text: '평균은 울퉁불퉁한 것을 고르게 만드는 힘이라네. 오늘 자네는 그 힘으로 진실도 고르게 밝혀냈군. 견습 딱지는 이제 떼도 되겠어!' },
];
