// 완결편 3D 복도 — C5 복도 시안을 참고한 1층 1학기관
// 캐릭터 움직임 규칙 7가지(발 미끄러짐·출발과 멈춤·회전·상체 기울기·고개 돌리기·히로 따라오기·발밑 그림자)를 적용했어요.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MODEL_BASE = '../s2/u6/detective/assets/models/';
const MODELS = {
  // 선생님이 만든 새 캐릭터 (final/assets/models)
  girl: { url: 'detective-girl.glb', height: 1.78, stride: 1.2, speed: 2.2, base: 'assets/models/' },
  boy:  { url: 'detective-boy.glb',  height: 1.78, stride: 1.2, speed: 2.2, base: 'assets/models/' },
  hiro: { url: 'hiro.glb',           height: 1.1,  stride: 0.75, speed: 2.6, base: 'assets/models/' },
};
const DEG = Math.PI / 180;
const MAX_TURN = 540 * DEG;           // 초당 최대 회전
const BOUND = { x: 2.15, zMin: -22.4, zMax: 1.6 };

// 문 자리: 왼쪽 벽(x−) 1·2·3번 방, 오른쪽 벽(x+) 4·5·6번 방. 'down'은 복도 시작의 내려가는 계단
const mk = f => [
  { id: `${f}-1`, side: -1, z: -3,  sign: `H${f}-1-sign` },
  { id: `${f}-2`, side: -1, z: -10, sign: `H${f}-2-sign` },
  { id: `${f}-3`, side: -1, z: -17, sign: `H${f}-3-sign` },
  { id: `${f}-4`, side: 1,  z: -3,  sign: `H${f}-4-sign` },
  { id: `${f}-5`, side: 1,  z: -10, sign: `H${f}-5-sign` },
  { id: `${f}-6`, side: 1,  z: -17, sign: `H${f}-6-sign` },
  { id: 'stairs', side: 0, z: -22.6 },
];
export const HALL1 = mk(1);
export const HALL2 = [...mk(2), { id: 'down', side: 0, z: 1.4 }];
// 층마다 색: 1층 주황과 나무색, 2층 하늘색과 민트
const THEME = {
  1: { bg: 0xf3c99a, wall: 0xfbecd6, trim: 0xe2793f, trimDk: 0xc75f2c, ceil: 0xfdf3e4, shade: 0xd9a441, hemi: [0xfff1dc, 0xc98552], light: 0xffcf88, step: [0xf6dfbf, 0xefd2aa], up: '2층 ↑' },
  2: { bg: 0xbfe3ec, wall: 0xeef8f4, trim: 0x7cc7b8, trimDk: 0x4f9fa0, ceil: 0xf6fbf9, shade: 0x9fd3e6, hemi: [0xf2fbff, 0x7fb5b8], light: 0xfff0d0, step: [0xe3f3ee, 0xcfe9e2], up: '옥상 ↑' },
};

const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const shortest = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const expK = (dt, rate) => 1 - Math.exp(-dt * rate);

function shadowTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(40,20,8,1)'); gr.addColorStop(0.55, 'rgba(40,20,8,.55)'); gr.addColorStop(1, 'rgba(40,20,8,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}
function sunTexture() { // 창살 모양 햇빛 자국
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const g = cv.getContext('2d');
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.fillStyle = 'rgba(255,236,170,.9)'; g.fillRect(12 + j * 122, 10 + i * 82, 110, 70); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function badgeTexture() { // 풀었을 때 간판 옆에 붙는 초록 체크
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#4caf6d'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(34, 66); g.lineTo(56, 88); g.lineTo(96, 42); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ───────────────────────── 걷는 캐릭터
function makeActor(kind, scene, shadowTex) {
  const spec = MODELS[kind];
  const root = new THREE.Group(), yaw = new THREE.Group(), tilt = new THREE.Group();
  root.add(yaw); yaw.add(tilt); scene.add(root);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.35, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.scale.set(spec.height * 0.5, spec.height * 0.5, 1);
  root.add(shadow);
  // 모델을 못 불러오면 보이는 임시 몸
  const temp = new THREE.Mesh(new THREE.CapsuleGeometry(spec.height * 0.18, spec.height * 0.5, 4, 8), lam(kind === 'hiro' ? 0xe8b93c : 0xd99a2b));
  temp.position.y = spec.height * 0.45; tilt.add(temp);
  const A = { kind, spec, root, yaw, tilt, heading: Math.PI, speed: 0, prevSpeed: 0, turnRate: 0, leanF: 0, leanS: 0,
    mixer: null, aIdle: null, aWalk: null, walkDur: 1, head: null, tail: null, headYaw: 0, headPitch: 0, idleT: 0, glance: 0, glanceT: 4, moving: false, ts: 1 };
  new GLTFLoader().load((spec.base || MODEL_BASE) + spec.url, gltf => {
    const model = gltf.scene, box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
    const k = spec.height / size.y; model.scale.setScalar(k); model.position.y = -box.min.y * k;
    tilt.remove(temp); tilt.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const clip = n => gltf.animations.find(a => a.name.toLowerCase().includes(n));
    const ci = clip('idle'), cw = clip('walk');
    if (ci) { A.aIdle = mixer.clipAction(ci); A.aIdle.play(); }
    if (cw) { A.aWalk = mixer.clipAction(cw); A.aWalk.play(); A.aWalk.setEffectiveWeight(0); A.walkDur = cw.duration || 1; }
    model.traverse(o => {
      if (!o.isBone && !/pivot/i.test(o.name)) return;
      const n = o.name.toLowerCase();
      if (!A.head && /head/.test(n) && !/end|top|nub/.test(n)) A.head = o;
      if (!A.tail && /tail/.test(n)) A.tail = o;
    });
    A.mixer = mixer;
  }, undefined, e => console.warn('모델을 불러오지 못해 임시 몸으로 보여 줘요', spec.url, e));
  return A;
}

// 한 프레임 움직이기. dir: 가고 싶은 방향(길이 0~1), face: 멈춰 있을 때 바라볼 방향(라디안)
function stepActor(A, dir, dt, maxSpeed, face = null) {
  const mag = Math.min(1, Math.hypot(dir.x, dir.z));
  let target = mag * maxSpeed;
  let want = mag > 0.05 ? Math.atan2(dir.x, dir.z) : face;
  // 3. 회전: 최단 각도로, 초당 540°까지. 90°보다 크게 돌 때는 속도를 절반으로
  let turn = 0;
  if (want !== null && want !== undefined) {
    const diff = shortest(want - A.heading);
    turn = clamp(diff, -MAX_TURN * dt, MAX_TURN * dt);
    A.heading = shortest(A.heading + turn);
    if (Math.abs(diff) > Math.PI / 2) target *= 0.5;
  }
  A.turnRate = dt > 0 ? turn / dt : 0;
  // 2. 출발 0.25초, 멈춤 0.2초 동안 부드럽게 (지수 감쇠)
  A.prevSpeed = A.speed;
  const tau = target > A.speed ? 0.25 : 0.2;
  A.speed += (target - A.speed) * expK(dt, 3 / tau);
  if (A.speed < 0.01 && target === 0) A.speed = 0;
  // 몸이 향한 쪽으로 걸어요 (방향을 바꿀 때 자연스럽게 휘어 돌아요)
  A.root.position.x = clamp(A.root.position.x + Math.sin(A.heading) * A.speed * dt, -BOUND.x, BOUND.x);
  A.root.position.z = clamp(A.root.position.z + Math.cos(A.heading) * A.speed * dt, BOUND.zMin, BOUND.zMax);
  A.yaw.rotation.y = A.heading;
}

function animateActor(A, dt, lookAt) {
  const spec = A.spec, ratio = clamp(A.speed / spec.speed, 0, 1);
  // 4. 상체 기울이기: 가속하면 앞으로 최대 6°, 돌면 도는 쪽으로 최대 8°
  const accel = dt > 0 ? (A.speed - A.prevSpeed) / dt : 0;
  const wantF = clamp(accel / (spec.speed / 0.25), -1, 1) * 6 * DEG;
  const wantS = clamp(A.turnRate / MAX_TURN, -1, 1) * 8 * DEG * ratio;
  A.leanF += (wantF - A.leanF) * expK(dt, 8); A.leanS += (wantS - A.leanS) * expK(dt, 8);
  A.tilt.rotation.x = A.leanF; A.tilt.rotation.z = -A.leanS;
  if (!A.mixer) return;
  // 2. 서기·걷기 비율은 실제 속도로
  A.aWalk?.setEffectiveWeight(ratio); A.aIdle?.setEffectiveWeight(1 - ratio);
  // 1. 발 미끄러짐 없애기: 속도 ÷ 보폭 × 동작 길이
  if (A.aWalk) A.ts = clamp(A.speed / spec.stride * A.walkDur, 0.6, 1.6), A.aWalk.timeScale = A.ts;
  A.mixer.update(dt);
  // 5. 고개 돌리기 (동작이 끝난 뒤 덧입혀요)
  let wy = 0, wp = 0;
  if (lookAt) {
    const dx = lookAt.x - A.root.position.x, dz = lookAt.z - A.root.position.z;
    wy = clamp(shortest(Math.atan2(dx, dz) - A.heading), -50 * DEG, 50 * DEG);
    wp = clamp(Math.atan2((lookAt.y ?? 1.6) - spec.height * 0.9, Math.hypot(dx, dz)), -20 * DEG, 20 * DEG);
    A.idleT = 0;
  } else if (A.speed < 0.05) {
    A.idleT += dt; A.glanceT -= dt;
    if (A.idleT > 3 && A.glanceT <= 0) { A.glance = A.glance ? 0 : (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 14) * DEG; A.glanceT = A.glance ? 1.6 : 4 + Math.random() * 3; }
    wy = A.idleT > 3 ? A.glance : 0;
  } else { A.idleT = 0; A.glance = 0; }
  A.headYaw += (wy - A.headYaw) * expK(dt, 6); A.headPitch += (wp - A.headPitch) * expK(dt, 6);
  if (A.head && (Math.abs(A.headYaw) > 0.002 || Math.abs(A.headPitch) > 0.002)) {
    A.head.parent.updateWorldMatrix(true, false);
    const pq = new THREE.Quaternion(); A.head.parent.getWorldQuaternion(pq);
    const right = new THREE.Vector3(Math.cos(A.heading), 0, -Math.sin(A.heading));
    const qw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), A.headYaw)
      .multiply(new THREE.Quaternion().setFromAxisAngle(right, -A.headPitch));
    A.head.quaternion.premultiply(pq.clone().invert().multiply(qw).multiply(pq));
  }
  // 6. 히로 꼬리 살랑살랑 (멈춰 있을 때)
  if (A.tail && A.speed < 0.1) {
    A.tail.parent.updateWorldMatrix(true, false);
    const pq = new THREE.Quaternion(); A.tail.parent.getWorldQuaternion(pq);
    const qw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(performance.now() / 260) * 0.35);
    A.tail.quaternion.premultiply(pq.clone().invert().multiply(qw).multiply(pq));
  }
}

// ───────────────────────── 복도
export function createHall(canvas, { avatar = 'girl', floor: startFloor = 1, isDone = () => false, allDone = () => false, onNear = () => {}, onStep = () => {}, debug = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 60);
  const tl = new THREE.TextureLoader();
  const tex = (n, srgb = true) => { const t = tl.load(`img/h/${n}.webp`); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const sprite = (n, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex(n), transparent: true, alphaTest: 0.05 }));
  const L = 27, W = 6, H = 3.6, Z0 = 2.4, ZEND = -24;
  const zc = (Z0 + ZEND) / 2;
  const signTex = (txt, bg) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 256, 96); g.fillStyle = '#fff8ec'; g.font = '44px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 50);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  let env = null, floor = null, stairLock = null, doors = {}, F = 1, spots = HALL1;
  const checkTex = badgeTexture();
  function build(f) {
    if (env) { scene.remove(env); env.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose(); } }); }
    F = f; spots = f === 2 ? HALL2 : HALL1; const T = THEME[f];
    env = new THREE.Group(); scene.add(env); const add = o => (env.add(o), o);
    scene.background = new THREE.Color(T.bg); scene.fog = new THREE.Fog(T.bg, 16, 34);
    add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], 1.25));
    const sun = add(new THREE.DirectionalLight(0xffe0aa, 0.9)); sun.position.set(-6, 9, 4);
    const ft = tex(`H${f}-floor`); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(L / 3.2, W / 3.2); ft.rotation = Math.PI / 2; ft.center.set(0.5, 0.5);
    floor = add(new THREE.Mesh(new THREE.PlaneGeometry(W, L), lam(0xffffff, { map: ft })));
    floor.rotation.x = -Math.PI / 2; floor.position.z = zc;
    const wallM = lam(T.wall), orange = lam(T.trim), orangeDk = lam(T.trimDk);
    for (const s of [-1, 1]) {
      const w = add(new THREE.Mesh(new THREE.PlaneGeometry(L, H), wallM)); w.position.set(s * W / 2, H / 2, zc); w.rotation.y = -s * Math.PI / 2;
      const base = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, L), orangeDk)); base.position.set(s * (W / 2 - 0.03), 0.12, zc);
      const top = add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, L), orange)); top.position.set(s * (W / 2 - 0.11), H - 0.12, zc);
    }
    const end = add(new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallM)); end.position.set(0, H / 2, ZEND);
    const back = add(new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallM)); back.position.set(0, H / 2, Z0); back.rotation.y = Math.PI;
    const ceil = add(new THREE.Mesh(new THREE.PlaneGeometry(W, L), lam(T.ceil))); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, zc);
    for (const z of [0.6, -6.5, -13.5, -20.5]) {
      for (const s of [-1, 1]) {
        const p = add(new THREE.Mesh(new THREE.BoxGeometry(0.34, H, 0.5), orange)); p.position.set(s * (W / 2 - 0.17), H / 2, z);
        const pb = add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.56), orangeDk)); pb.position.set(s * (W / 2 - 0.2), 0.25, z);
      }
      const beam = add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.28, 0.32), orange)); beam.position.set(0, H - 0.14, z);
    }
    for (const z of [-3, -10, -17]) {
      const shade = add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.3, 16, 1, true), lam(T.shade, { side: THREE.DoubleSide }))); shade.position.set(0, H - 0.42, z);
      const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c4 }))); bulb.position.set(0, H - 0.55, z);
      const rod = add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), lam(T.trimDk))); rod.position.set(0, H - 0.15, z);
      const pl = add(new THREE.PointLight(T.light, 9, 9, 1.6)); pl.position.set(0, H - 0.8, z);
    }
    for (const z of [-6.5, -13.5, -20.5]) for (const s of [-1, 1]) {
      const lp = add(sprite('H-lamp', 0.36, 0.72)); lp.position.set(s * (W / 2 - 0.36), 2.15, z + 0.55); lp.rotation.y = -s * Math.PI / 2;
      lp.material.emissive = new THREE.Color(0x3a2a10);
    }
    const win = add(new THREE.Mesh(new THREE.PlaneGeometry(3.4, f === 2 ? 2.62 : 2.67), new THREE.MeshBasicMaterial({ map: tex(`H${f}-window`), transparent: true, alphaTest: 0.05 })));
    win.position.set(0.4, 1.75, ZEND + 0.02);
    const sunM = new THREE.MeshBasicMaterial({ map: sunTexture(), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const [x, z, s] of [[-1.3, -1.2, 1.8], [-1.1, -8.3, 1.6], [-1.2, -15.2, 1.6]]) {
      const p = add(new THREE.Mesh(new THREE.PlaneGeometry(s * 1.2, s), sunM)); p.rotation.x = -Math.PI / 2; p.rotation.z = 0.35; p.position.set(x, 0.015, z);
    }
    // 올라가는 계단 (복도 끝 왼쪽)
    const stairs = add(new THREE.Group());
    for (let i = 0; i < 9; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22 * (i + 1), 0.42), lam(T.step[i % 2])); st.position.set(0, 0.11 * (i + 1), -i * 0.42); stairs.add(st); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.2), lam(T.shade)); rail.position.set(0.6, 2.4, -1.7); rail.rotation.x = 0.46; stairs.add(rail);
    stairs.position.set(-2.3, 0, -20.4);
    stairLock = add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshBasicMaterial({ map: signTex(T.up, f === 2 ? '#2f6f78' : '#5a3a24'), side: THREE.DoubleSide })));
    stairLock.position.set(-1.68, 1.9, -19.9); stairLock.rotation.y = 0.25;
    // 2층: 복도 시작 왼쪽 벽에 내려가는 계단 표지
    if (f === 2) {
      const dn = add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshBasicMaterial({ map: signTex('1층 ↓', '#2f6f78'), side: THREE.DoubleSide })));
      dn.position.set(-W / 2 + 0.02, 1.9, 1.4); dn.rotation.y = Math.PI / 2;
      const hole = add(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), lam(0x9fc9c2))); hole.rotation.x = -Math.PI / 2; hole.position.set(-2.35, 0.01, 1.4);
      for (let i = 0; i < 3; i++) { const st = add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.18), lam(i % 2 ? 0x7fb3ab : 0x6aa39b))); st.rotation.x = -Math.PI / 2; st.position.set(-2.35, 0.012, 1.15 + i * 0.22); }
    }
    doors = {};
    for (const s of spots) {
      if (!s.sign) continue;
      const g = new THREE.Group();
      const door = sprite(`H${f}-door`, 1.62, f === 2 ? 2.78 : 2.87); door.position.set(0, door.geometry.parameters.height / 2, 0.02); g.add(door);
      const sign = sprite(s.sign, 1.5, 0.975); sign.position.set(0, 3.0 - 0.02, 0.03); sign.scale.setScalar(0.92); g.add(sign);
      const check = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: checkTex, transparent: true }));
      check.position.set(0.66, 3.32, 0.06); check.visible = false; g.add(check);
      g.position.set(s.side * (W / 2 - 0.01), 0, s.z); g.rotation.y = -s.side * Math.PI / 2;
      add(g);
      doors[s.id] = { door, sign, check };
    }
  }
  build(startFloor);
  const spotPos = s => s.id === 'down' ? new THREE.Vector3(-1.6, 0, 1.3) : s.id === 'stairs' ? new THREE.Vector3(-1.5, 0, -19.6) : new THREE.Vector3(s.side * 1.75, 0, s.z);
  const lookPos = s => s.id === 'down' ? { x: -3, y: 1.6, z: 1.4 } : s.id === 'stairs' ? { x: -2.3, y: 1.4, z: -20.5 } : { x: s.side * W / 2, y: 2.4, z: s.z };

  // 캐릭터
  const shTex = shadowTexture();
  let player = makeActor(avatar, scene, shTex); player.root.position.set(0, 0, 0.8);
  const hiro = makeActor('hiro', scene, shTex); hiro.root.position.set(0.9, 0, 1.9);
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.32, 24), new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.8, depthWrite: false }));
  marker.rotation.x = -Math.PI / 2; marker.position.y = 0.02; marker.visible = false; scene.add(marker);

  const input = { x: 0, z: 0 };
  let target = null, nearId = null, running = false, raf = 0, last = 0, stepT = 0, hiroWalk = false;
  const focus = new THREE.Vector3(0, 0, 0.8);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

  function refresh() {
    for (const s of spots) { const d = doors[s.id]; if (d) d.check.visible = !!isDone(s.id); }
    stairLock.material.color.setHex(allDone() ? 0xffffff : 0x9a8a7a);
    nearId = '__reset';
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function tapAt(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(floor)[0];
    if (hit) { target = hit.point.clone(); target.x = clamp(target.x, -BOUND.x, BOUND.x); target.z = clamp(target.z, BOUND.zMin, BOUND.zMax); marker.position.set(target.x, 0.02, target.z); marker.visible = true; }
  }

  function tick(t) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;   // 프레임 속도와 상관없이 같게
    // 입력 → 가고 싶은 방향
    let dir = { x: input.x, z: input.z };
    if (Math.hypot(dir.x, dir.z) > 0.15) { target = null; marker.visible = false; }
    else if (target) {
      const dx = target.x - player.root.position.x, dz = target.z - player.root.position.z, d = Math.hypot(dx, dz);
      if (d < 0.18) { target = null; marker.visible = false; dir = { x: 0, z: 0 }; }
      else { const s = Math.min(1, d / 0.8); dir = { x: dx / d * s, z: dz / d * s }; }   // 도착할 때 천천히
    } else dir = { x: 0, z: 0 };
    stepActor(player, dir, dt, player.spec.speed);
    // 발소리: 걷기 동작 한 바퀴에 두 걸음
    if (player.speed > 0.3) { stepT += dt * player.ts / player.walkDur; if (stepT > 0.5) { stepT = 0; onStep(); } } else stepT = 0.4;
    // 가까운 문
    let best = null, bd = 1.7;
    for (const s of spots) { const d = spotPos(s).distanceTo(player.root.position); if (d < bd) { bd = d; best = s; } }
    const id = best ? best.id : null;
    if (id !== nearId) { nearId = id; onNear(best); }
    animateActor(player, dt, best ? lookPos(best) : null);
    // 6. 히로 따라오기: 1.6m보다 멀어지면 걷고, 1.0m보다 가까워지면 멈춰요
    const pp = player.root.position, hp = hiro.root.position;
    const toP = Math.hypot(pp.x - hp.x, pp.z - hp.z);
    if (!hiroWalk && toP > 1.6) hiroWalk = true; else if (hiroWalk && toP < 1.0) hiroWalk = false;
    const behind = { x: pp.x - Math.sin(player.heading) * 1.2, z: pp.z - Math.cos(player.heading) * 1.2 };
    let hd = { x: 0, z: 0 };
    if (hiroWalk) { const dx = behind.x - hp.x, dz = behind.z - hp.z, d = Math.hypot(dx, dz) || 1; hd = { x: dx / d, z: dz / d }; }
    const faceP = Math.atan2(pp.x - hp.x, pp.z - hp.z);
    stepActor(hiro, hd, dt, hiro.spec.speed * (toP > 3 ? 1.5 : 1), hiroWalk ? null : faceP);
    if (toP < 0.7) { const k = (0.7 - toP) / (toP || 1); hp.x = clamp(hp.x - (pp.x - hp.x) * k, -BOUND.x, BOUND.x); hp.z = clamp(hp.z - (pp.z - hp.z) * k, BOUND.zMin, BOUND.zMax); }
    animateActor(hiro, dt, hiroWalk ? null : { x: pp.x, y: 1.4, z: pp.z });
    // 카메라: 뒤에서 복도 끝을 바라봐요 (C5 시안 구도)
    const k = expK(dt, 4);
    focus.x += (pp.x - focus.x) * k; focus.z += (pp.z - focus.z) * k;
    camera.position.set(focus.x * 0.55, 2.6, focus.z + 5.0);
    camera.lookAt(focus.x * 0.55, 1.15, focus.z - 2.6);
    marker.material.opacity = 0.45 + 0.4 * Math.sin(t / 250);
    if (debug) debug.textContent = `속도 ${player.speed.toFixed(2)}m/s · 걷기 재생 ${player.ts.toFixed(2)} · 서기/걷기 ${(1 - player.speed / player.spec.speed).toFixed(2)}/${(player.speed / player.spec.speed).toFixed(2)} · 머리 뼈 ${player.head ? '찾음' : '없음'} · 히로 ${hiroWalk ? '걷기' : '멈춤'}`;
    renderer.render(scene, camera);
  }

  addEventListener('resize', resize);
  refresh();
  return {
    start() { if (running) return; running = true; last = 0; resize(); refresh(); raf = requestAnimationFrame(tick); },
    stop() { running = false; cancelAnimationFrame(raf); input.x = input.z = 0; target = null; },
    dispose() { this.stop(); removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss(); },
    resize, refresh, tap: tapAt,
    get floor() { return F; },
    setFloor(f) { if (f !== F) build(f); refresh(); },
    setInput(x, z) { input.x = x; input.z = z; },
    placeAt(id) {
      const s = spots.find(q => q.id === id); if (!s) return;
      const p = spotPos(s); player.root.position.set(p.x * 0.6, 0, s.id === 'down' ? 0.6 : p.z + 0.4); player.heading = s.side ? -s.side * Math.PI / 2 : Math.PI; player.speed = 0;
      hiro.root.position.set(p.x * 0.6 - 0.4, 0, Math.min(1.6, p.z + 1.4)); focus.set(player.root.position.x, 0, player.root.position.z); target = null; marker.visible = false;
    },
    getPos() { return { x: player.root.position.x, z: player.root.position.z }; },
    setPos(x, z) { player.root.position.set(x, 0, z); hiro.root.position.set(x + 0.6, 0, z + 1.1); focus.set(x, 0, z); },
    _actors: { player, hiro },
  };
}
