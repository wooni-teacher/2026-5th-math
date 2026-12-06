// 가능성 탐정 사무소 — 마지막 불꽃의 비밀 (스토리 파일 내용을 옮겼어요)
export const A = 'assets/';
export const D = '../detective/assets/'; // 평균 편과 같이 쓰는 캐릭터 그림·3D 모델

export const PEOPLE = {
  hiro:  { name: '히로', img: D + 'chars/hiro.webp', pitch: 1.35 },
  thief: { name: '괴도 울퉁불퉁', img: D + 'chars/ulttung-thief.webp', pitch: 0.6 },
  girl:  { name: '견습 탐정', img: D + 'chars/detective-girl.webp', pitch: 1.1 },
  boy:   { name: '견습 탐정', img: D + 'chars/detective-boy.webp', pitch: 0.95 },
  narr:  { name: '', img: null, pitch: 1 },
};

export const TERMS = ['불가능하다', '~아닐 것 같다', '반반이다', '~일 것 같다', '확실하다'];

// 3D 복도의 문 (평면도 시안 기준: 0 방송실 출발, 위쪽 1·2·4, 아래쪽 3·5, 오른쪽 끝 운동장 출구)
export const SPOTS = [
  { id: 'broadcast', x: -19.4, z: 0,    face: 'w', label: '방송실', no: '0' },
  { id: 'prep',      x: -11,   z: -2.9, face: 'n', label: '준비실', no: '1' },
  { id: 'art',       x: -1,    z: -2.9, face: 'n', label: '미술실', no: '2' },
  { id: 'gym',       x: -4,    z: 2.9,  face: 's', label: '체육 창고', no: '3' },
  { id: 'science',   x: 9,     z: -2.9, face: 'n', label: '과학실', no: '4' },
  { id: 'control',   x: 12,    z: 2.9,  face: 's', label: '방송 조정실', no: '5' },
  { id: 'exit',      x: 19.4,  z: 0,    face: 'e', label: '운동장', no: '★' },
];
export const OPEN_AT = { prep: 0, art: 1, gym: 2, science: 3, control: 4, exit: 6 };

export const PROLOGUE = [
  { bg: A + 'art/cover.webp', lines: [
    { who: 'narr', text: '"불꽃은 딱 한 번 터진다. 그 한 번으로 별을 띄울 수 있을까?"' },
    { who: 'narr', text: '반월 마을 별빛 축제의 마지막 순서는 학교 운동장에 별 모양 불꽃을 띄우는 일이에요.' },
    { who: 'narr', text: '그런데 개막 직전, 불꽃 장치를 조종하는 태블릿에 모르는 사람이 남긴 쪽지가 나타나요.' },
    { letter: '오늘 밤 별을 보고 싶다면 별관으로 와.\n마지막 불꽃은 회전판이 고를 거야.\n\n별이 나올지, 달이 나올지, 구름이 나올지는 네가 알아내 봐!\n\n— 괴도 울퉁불퉁' },
  ]},
  { bg: A + 'art/room5-control.webp', lines: [
    { who: 'narr', text: '견습 탐정과 히로가 별관 방송실에 들어서자, 철컥! 문이 잠겨요.', sfx: 'door' },
    { who: 'narr', text: '벽에는 불꽃 장치에 연결된 다섯 개의 표시등이 있어요.' },
    { who: 'hiro', text: '잠긴 구역을 하나씩 열면서 회전판의 규칙을 알아내야 해요. 마지막에 별이 확실히 나오는 판을 골라야 축제를 시작할 수 있대요… 해 볼 만하달까?' },
  ]},
];

export const OBJECTIVES = [
  '1번 준비실을 조사해요',
  '2번 미술실을 조사해요',
  '3번 체육 창고를 조사해요',
  '4번 과학실을 조사해요',
  '5번 방송 조정실을 조사해요',
  '마지막 추리로 연결할 회전판을 골라요',
  '운동장으로 나가 불꽃을 띄워요',
  '사건 해결!',
];

// 단서 수첩 카드 (방을 풀 때마다 1장씩)
export const CLUES = {
  c1: { icon: '🔵', name: '불가능하다 · 확실하다', text: '파란 공만 든 상자에서 빨간 공은 나올 수 없어요(불가능하다). 파란 공은 반드시 나와요(확실하다).' },
  c2: { icon: '🪜', name: '가능성을 나타내는 말', text: '불가능하다 → ~아닐 것 같다 → 반반이다 → ~일 것 같다 → 확실하다. 별 칸이 많을수록 가능성이 커져요.' },
  c3: { icon: '📐', name: '넓이로 비교하기', text: '칸의 개수가 아니라 별이 차지하는 넓이를 비교해요. 작은 별 칸 3개를 합치면 ¼, 넓은 별 칸 1개는 ½이에요.' },
  c4: { icon: '🔢', name: '가능성을 수로', text: '별이 하나도 없으면 0, 절반이면 ½, 전부 별이면 1이에요.' },
  c5: { icon: '🎬', name: '한 번의 결과', text: '리허설에서 별이 한 번 나왔어도, 달 칸이 남아 있으니 다음에 별이 나올지는 확실하지 않아요.' },
};

export const ROOMS = {
  prep: {
    no: 1, stage: 0, name: '준비실', sub: '빈 주머니의 쪽지', bg: A + 'art/room1-prep.webp',
    letter: '이 상자에서 빨간 공을 꺼낼 수 있을까? 파란 공은? 알맞은 말을 고르면 문이 열리지.',
    intro: [{ who: 'hiro', text: '상자 안에 파란 공만 가득 들어 있어요. 반짝이는 상자를 눌러 볼까요?' }],
    hot: [{ x: 52, y: 58, label: '파란 공 상자', action: 'puzzle' }, { x: 85, y: 82, label: '돋보기', say: [{ who: 'hiro', text: '상자 안을 자세히 보면… 빨간 공은 하나도 없고 전부 파란 공이에요!' }] }],
    hints: ['상자 안에 빨간 공이 하나라도 있나요?', '하나도 없으면 절대 나올 수 없어요. 그런 일은 "불가능하다"고 해요.', '전부 파란 공이면 무엇을 꺼내도 파란 공이에요. 반드시 일어나는 일은 "확실하다"예요.'],
    clue: 'c1',
    solved: [{ who: 'hiro', text: '빨간 공은 하나도 없으니 불가능하고, 전부 파란 공이니 파란 공은 확실해요! 첫 번째 표시등이 켜졌어요.' }],
  },
  art: {
    no: 2, stage: 1, name: '미술실', sub: '뒤섞인 회전판', bg: A + 'art/room2-art.webp',
    letter: '회전판 다섯 장을 섞어 놨지. 별이 나올 가능성이 낮은 판부터 줄 세울 수 있겠어?',
    intro: [{ who: 'hiro', text: '똑같은 크기의 네 칸 회전판이 다섯 장 있어요. 별 칸 수가 다 달라요!' }],
    hot: [{ x: 55, y: 62, label: '회전판 다섯 장', action: 'puzzle' }, { x: 72, y: 22, label: '별 그림', say: [{ who: 'hiro', text: '별 그림이 걸려 있어요. 이 방은 별 칸의 수를 세는 게 중요하겠어요.' }] }],
    boards: [2, 4, 0, 3, 1], // A~E의 별 칸 수
    hints: ['각 판에 별 칸이 몇 개인지 세어 봐요.', '별 칸이 0개인 판은 별이 나올 수 없어요. 가장 먼저 놓아요.', '별 칸 0개 → 1개 → 2개 → 3개 → 4개 순서로 놓으면 돼요.'],
    clue: 'c2',
    solved: [{ who: 'hiro', text: '별 칸이 0개면 불가능, 1개면 아닐 것 같고, 2개면 반반, 3개면 별일 것 같고, 4개면 확실해요! 두 번째 표시등이 켜졌어요.' }],
  },
  gym: {
    no: 3, stage: 2, name: '체육 창고', sub: '별이 더 잘 나오는 판', bg: A + 'art/room3-gym.webp',
    letter: '별 칸이 많은 판이 무조건 좋을까? 화살이 별에 멈출 가능성이 더 높은 판을 골라 봐.',
    intro: [{ who: 'hiro', text: '두 회전판이 있어요. 한 판은 작은 별 칸이 여러 개, 다른 판은 넓은 별 칸이 하나예요.' }],
    hot: [{ x: 50, y: 55, label: '회전판 두 개', action: 'puzzle' }, { x: 88, y: 20, label: '훌라후프', say: [{ who: 'hiro', text: '훌라후프도 동그랗네요. 동그라미를 똑같이 나누면 조각의 넓이도 같아져요.' }] }],
    hints: ['칸의 개수보다 별이 차지하는 넓이를 봐요.', '"별 넓이 모아 보기" 버튼을 눌러 작은 별 칸을 한곳에 모아 봐요.', 'A판의 별 3칸을 모으면 전체의 ¼, B판의 별은 전체의 ½이에요. 더 넓은 쪽은?'],
    clue: 'c3',
    solved: [{ who: 'hiro', text: 'A판은 별 칸이 3개지만 모아 보면 ¼뿐이고, B판은 별 한 칸이 ½이나 차지해요. 넓은 B판이 별이 더 잘 나와요! 세 번째 표시등이 켜졌어요.' }],
  },
  science: {
    no: 4, stage: 3, name: '과학실', sub: '숫자가 사라진 계기판', bg: A + 'art/room4-science.webp',
    letter: '계기판의 숫자를 내가 지워 버렸지. 가능성을 수로 나타낼 줄 알아?',
    intro: [{ who: 'hiro', text: '계기판에 회전판 세 개가 연결돼 있어요. 숫자 카드 0, ½, 1을 알맞은 칸에 끼워야 해요.' }],
    hot: [{ x: 45, y: 45, label: '숫자 계기판', action: 'puzzle' }, { x: 12, y: 78, label: '시험관', say: [{ who: 'hiro', text: '시험관에 눈금이 있어요. 가득 차면 1, 반쯤 차면 ½, 비어 있으면 0이랄까?' }] }],
    boards: [2, 4, 0], answer: ['½', '1', '0'],
    hints: ['별이 하나도 없으면 별이 나올 가능성은 얼마일까요?', '불가능하면 0, 확실하면 1이에요.', '반반이면 ½이에요. 별이 절반인 판에 ½을 놓아요.'],
    clue: 'c4',
    solved: [{ who: 'hiro', text: '절반이면 ½, 전부면 1, 없으면 0! 계기판이 켜지고 마지막 회전판 보관함이 열렸어요.' }],
  },
  control: {
    no: 5, stage: 4, name: '방송 조정실', sub: '한 번뿐인 리허설', bg: A + 'art/room5-control.webp',
    letter: '내가 리허설을 해 봤지. 영상을 봐!',
    intro: [{ who: 'hiro', text: '모니터에 괴도가 남긴 리허설 영상이 있어요. 옆에는 그때 돌린 회전판도 있어요.' }],
    hot: [{ x: 25, y: 42, label: '리허설 영상', action: 'puzzle' }, { x: 62, y: 40, label: '실물 회전판', say: [{ who: 'hiro', text: '실물 회전판을 보니 별 칸이 3개, 달 칸이 1개예요.' }] }],
    hints: ['회전판 칸을 하나하나 다시 봐요. 별만 있나요?', '달 칸이 하나 남아 있어요. 다음에 달에 멈출 수도 있을까요?', '별이 4칸 중 3칸이면 "별일 것 같다"예요. 확실하려면 모든 칸이 별이어야 해요.'],
    clue: 'c5',
    solved: [
      { who: 'player', text: '별이 한 번 나왔어도, 달 칸이 있으니 다음에 별이 나올지는 확실하지 않아!' },
      { who: 'hiro', text: '괴도의 말을 반박했어요! 다섯 번째 표시등까지 모두 켜졌어요. 이제 불꽃 장치에 연결할 회전판을 골라야 해요.' },
    ],
  },
};

export const FINAL = {
  boards: { A: ['star', 'moon', 'star', 'star'], B: ['cloud', 'star', 'cloud', 'star'], C: ['star', 'star', 'star', 'star'] },
  desc: { A: '별 3칸, 달 1칸. 리허설에서 별이 나왔던 판', B: '별 2칸, 구름 2칸. 별과 구름이 반반인 판', C: '별 4칸. 어느 칸에 멈춰도 별이 나오는 판' },
  reasons: [
    { id: 'all', text: '모든 칸이 별이다' },
    { id: 'one', text: '별이 나올 가능성이 1이다' },
    { id: 'rehearsal', text: '리허설에서 별이 나왔다' },
    { id: 'three', text: '별 칸이 3칸이나 있다' },
    { id: 'half', text: '별과 구름이 반반이다' },
    { id: 'halfnum', text: '별이 나올 가능성이 ½이다' },
  ],
  answer: { board: 'C', reasons: ['all', 'one'] },
  intro: [
    { who: 'narr', text: '운동장 방송에서 카운트다운이 들려와요. 히로가 조정실에서 찾은 회전판 세 개를 책상에 펼쳐요.' },
    { who: 'hiro', text: 'A판에서 아까 별이 나왔잖아요. 또 돌려도 별이 나올 거랄까?' },
    { who: 'player', text: '달 칸도 남아 있어. 이번에 꼭 별이 나와야 한다면, 어느 곳에 멈춰도 별인 판을 골라야 해.' },
  ],
  wrongA: '리허설 영상과 실제 회전판을 나란히 놓고 봐요. 달이 나올 수 있는 칸을 찾아볼래요?',
  wrongB: 'B판은 별과 구름이 반반이에요. 별이 나올 가능성이 ½이면, 꼭 별이 나온다고 할 수 있을까요?',
  weak: '판은 잘 골랐어요! 그런데 근거가 약해요. 이 판의 칸이 어떤지, 그리고 별이 나올 가능성을 수로 나타내면 얼마인지 골라 볼래요?',
  solved: [
    { who: 'hiro', text: 'C판은 모든 칸이 별이라 어디에 멈춰도 별! 별이 나올 가능성이 1이에요.' },
    { who: 'narr', text: '마지막 회전판을 연결하자, 덜컹! 별관의 문이 열려요.', sfx: 'unlock' },
    { who: 'hiro', text: '운동장 쪽 문이 열렸어요! 복도 끝 ★ 운동장 문으로 나가요!' },
  ],
};

export const ENDING = [
  { bg: A + 'art/ending.webp', lines: [
    { who: 'narr', text: '운동장에 나온 히로가 버튼을 누르자 화살표가 빙글빙글 돌다가 별 칸에 멈춰요. 곧 학교 지붕 위에 커다란 별빛이 펼쳐져요!', sfx: 'fanfare' },
    { letter: '어디에 멈출지까지 맞히다니, 제법인데?\n\n— 괴도 울퉁불퉁' },
    { who: 'hiro', text: '어디에 멈춰도 별이 나오게 골랐다고요. 탐정님, 이번 쪽지는 제가 답장해도 될까요?' },
  ]},
];
