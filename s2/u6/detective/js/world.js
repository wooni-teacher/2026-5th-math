// 3D 별관 복도 — 평면도 시안(맵) 기준 로우폴리 구성
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const C = {
  navy: 0x1f2f5a, teal: 0x3f7a6c, tealDark: 0x2f5e55, slate: 0x6a809a, cream: 0xf1e2c6,
  gold: 0xf2c14e, coral: 0xee7a5f, wood: 0x9a5a34, woodDark: 0x6e3f24, floorA: 0x8b8aa6, floorB: 0x6f6f8c,
};

// 문·조사 지점 (x, z, 방향)
export const SPOTS = [
  { id: 'trophy',   room: null,       x: -19.4, z: 0,    face: 'w', label: '트로피실', no: '★' },
  { id: 'gym',      room: 'gym',      x: -9,    z: -2.9, face: 'n', label: '체육 창고', no: '1' },
  { id: 'hall',     room: 'hall',     x: -1.5,  z: 0,    face: 'floor', label: '진흙 발자국', no: '2' },
  { id: 'art',      room: 'art',      x: 8,     z: -2.9, face: 'n', label: '미술실', no: '3' },
  { id: 'store',    room: 'store',    x: 4,     z: 2.9,  face: 's', label: '매점', no: '4', awning: true },
  { id: 'security', room: 'security', x: 19.4,  z: 0,    face: 'e', label: '경비실', no: '5' },
];

function lam(color, extra = {}) { return new THREE.MeshLambertMaterial({ color, ...extra }); }

function labelSprite(no, text, bg = '#1f2f5a') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
  const g = cv.getContext('2d');
  g.fillStyle = bg; roundRect(g, 6, 6, 500, 148, 40); g.fill();
  g.strokeStyle = '#f2c14e'; g.lineWidth = 8; roundRect(g, 6, 6, 500, 148, 40); g.stroke();
  g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(80, 80, 50, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1f2f5a'; g.font = 'bold 64px "Jua", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(no, 80, 84);
  g.fillStyle = '#fff6e3'; g.font = 'bold 60px "Jua", sans-serif'; g.textAlign = 'left';
  g.fillText(text, 150, 86);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(2.6, 0.81, 1); sp.renderOrder = 10;
  return sp;
}
function iconSprite(char) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d'); g.font = '96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(char, 64, 70);
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(0.7, 0.7, 1); sp.renderOrder = 11; return sp;
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function makeFloorTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const g = cv.getContext('2d');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) % 2 ? '#7d7c98' : '#6a6986'; g.fillRect(i * 64, j * 64, 64, 64);
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(i * 64, j * 64, 64, 3);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 3);
  t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeAvatar(kind) {
  const g = new THREE.Group();
  const coat = kind === 'boy' ? 0x3f6b66 : 0xd99a2b;
  const pants = kind === 'boy' ? 0x6b4428 : 0x2f3a5c;
  const hat = kind === 'boy' ? 0x355f5c : 0xb98a3c;
  const legM = lam(pants);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.18), legM); legL.position.set(-0.11, 0.21, 0);
  const legR = legL.clone(); legR.position.x = 0.11;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.6, 8), lam(coat)); body.position.y = 0.7;
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.12), lam(0x6b3f22)); bag.position.set(0, 0.72, 0.3);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), lam(0xf2cfb0)); head.position.y = 1.25;
  const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(0.31, 1), lam(0x2a1f1a)); hair.position.set(0, 1.27, 0.06); hair.scale.set(1, 0.95, 0.9);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 8), lam(hat)); cap.position.y = 1.5;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 8), lam(hat)); brim.position.set(0, 1.42, -0.08);
  [legL, legR, body, bag, head, hair, cap, brim].forEach(m => g.add(m));
  g.userData = { legL, legR, body };
  return g;
}
function makeGecko() {
  const g = new THREE.Group(); const m = lam(0xe8b93c); const s = lam(0xc98f2a);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.5), m); body.position.y = 0.12;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.22), m); head.position.set(0, 0.17, -0.33);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 6), s); tail.rotation.x = Math.PI / 2; tail.position.set(0, 0.1, 0.5);
  const eyeM = lam(0x2a1f1a);
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeM); e1.position.set(-0.1, 0.23, -0.4);
  const e2 = e1.clone(); e2.position.x = 0.1;
  [body, head, tail, e1, e2].forEach(x => g.add(x));
  for (const [x, z] of [[-0.14, -0.15], [0.14, -0.15], [-0.14, 0.18], [0.14, 0.18]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), s); leg.position.set(x, 0.04, z); g.add(leg);
  }
  return g;
}
function plant() {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 6), lam(0xe8dccb)); pot.position.y = 0.22;
  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), lam(0x5f8a3a)); leaf.position.y = 0.85;
  const leaf2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), lam(0x7aa045)); leaf2.position.set(0.15, 1.2, 0.05);
  g.add(pot, leaf, leaf2); return g;
}
function bench() {
  const g = new THREE.Group(); const m = lam(C.wood);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.45), m); seat.position.y = 0.45;
  for (const x of [-0.75, 0.75]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.4), lam(C.woodDark)); l.position.set(x, 0.22, 0); g.add(l); }
  g.add(seat); return g;
}

const loader = new THREE.TextureLoader();
// 다른 폴더의 게임이 이 파일을 함께 쓸 때 그림·모델 경로 앞에 붙는 주소
let ASSET = '';
// 시안 그림을 그대로 3D 공간에 세운 인형 캐릭터.
// - 앞(아래로 걷기)·뒤(위로 걷기)·옆(좌우로 걷기) 그림을 걷는 방향에 따라 바꿔 보여 줘요.
// - 방향이 바뀔 때는 종이 인형이 몸을 돌리듯 부드럽게 돌아요.
// - 앞/뒤 그림은 왼다리·오른다리를 번갈아 들고, 옆 그림은 두 다리가 앞뒤로 엇갈려요.
export const PUPPETS = {
  girl: { base: 'assets/chars/detective-girl', height: 2.0, views: {
    front: { split: 0.70, gap: 0.40 }, back: { split: 0.74, gap: 0.45 }, side: { split: 0.73, mode: 'scissor' } } },
  boy:  { base: 'assets/chars/detective-boy',  height: 2.0, views: {
    front: { split: 0.66, gap: 0.50 }, back: { split: 0.74, gap: 0.476 }, side: { split: 0.70, mode: 'scissor' } } },
  hiro: { base: 'assets/chars/hiro',           height: 1.15, views: {
    front: { split: 0.80, gap: 0.47 }, back: { split: 0.80, gap: 0.344 }, side: { split: 0.79, mode: 'scissor' } } },
};
// 3D 모델 (Idle·Walk 애니메이션이 들어 있는 GLB, 앞쪽이 +Z)
const MODELS = {
  girl: { url: 'assets/models/detective-girl.glb', height: 1.78 },
  boy:  { url: 'assets/models/detective-boy.glb',  height: 1.78 },
  hiro: { url: 'assets/models/hiro.glb',           height: 1.2 },
};
const gltfLoader = new GLTFLoader();
function attachModel(group, kind) {
  const m = MODELS[kind]; if (!m) return;
  gltfLoader.load(ASSET + m.url, gltf => {
    const u = group.userData, model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
    const k = m.height / size.y; model.scale.setScalar(k);
    model.position.y = -box.min.y * k;
    model.traverse(o => { if (o.isMesh && o.material) { o.material.envMapIntensity = 0.6; } });
    const holder = new THREE.Group(); holder.add(model); holder.rotation.y = u.heading || 0; group.add(holder);
    const mixer = new THREE.AnimationMixer(model);
    const clip = n => gltf.animations.find(a => a.name.toLowerCase() === n);
    const idle = clip('idle') ? mixer.clipAction(clip('idle')) : null;
    const walk = clip('walk') ? mixer.clipAction(clip('walk')) : null;
    if (idle) { idle.play(); idle.setEffectiveWeight(1); }
    if (walk) { walk.play(); walk.setEffectiveWeight(0); }
    Object.assign(u, { model: holder, mixer, aIdle: idle, aWalk: walk, walkW: 0 });
    u.flip.visible = false;
    u.shadow.scale.set(m.height * 0.55, m.height * 0.3, 1);
  }, undefined, err => console.warn('3D 모델을 불러오지 못해 그림 캐릭터로 보여 줘요:', m.url, err));
}
function pieceGeo(u0, u1, v0, v1, x0, x1, y0, y1) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const P = [[x0, y1], [x1, y1], [x0, y0], [x1, y0]], U = [[u0, v1], [u1, v1], [u0, v0], [u1, v0]];
  for (let i = 0; i < 4; i++) { pos.setXYZ(i, P[i][0], P[i][1], 0); uv.setXY(i, U[i][0], U[i][1]); }
  pos.needsUpdate = uv.needsUpdate = true; geo.computeBoundingSphere();
  return geo;
}
// 그림의 테두리에서 안쪽으로 볼록하게 솟은 높이를 계산해 '노멀 맵'을 만들어요.
// 조명이 닿는 방향에 따라 가장자리가 어두워지고 가운데가 밝아져서 펠트 인형처럼 통통한 부피감이 생겨요.
function makeNormalMap(img) {
  const w = img.width, h = img.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const src = g.getImageData(0, 0, w, h).data;
  const a = new Float32Array(w * h), lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { a[i] = src[i * 4 + 3] / 255; lum[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255; }
  const blur = (arr, r) => {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let acc = 0; for (let x = -r; x <= r; x++) acc += arr[y * w + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { tmp[y * w + x] = acc / (2 * r + 1); acc += arr[y * w + Math.min(w - 1, x + r + 1)] - arr[y * w + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { out[y * w + x] = acc / (2 * r + 1); acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
    return out;
  };
  let hgt = blur(blur(a, 9), 9);
  const fine = blur(lum, 1);
  const out = g.createImageData(w, h), d = out.data, S = 5.0, F = 1.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, xl = y * w + Math.max(0, x - 1), xr = y * w + Math.min(w - 1, x + 1), yu = Math.max(0, y - 1) * w + x, yd = Math.min(h - 1, y + 1) * w + x;
    const hz = v => Math.sqrt(Math.max(0, v));   // 둥근 단면
    let nx = (hz(hgt[xl]) - hz(hgt[xr])) * S + (fine[xl] - fine[xr]) * F;
    let ny = (hz(hgt[yd]) - hz(hgt[yu])) * S + (fine[yd] - fine[yu]) * F;
    const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l; const nz = 1 / l;
    d[i * 4] = (nx * 0.5 + 0.5) * 255; d[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; d[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; d[i * 4 + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; return t;
}
let shadowTex = null;
function softShadow() {
  if (shadowTex) return shadowTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); shadowTex = new THREE.CanvasTexture(cv); return shadowTex;
}
// 카메라가 내려다보는 각도와 같게 세워서, 그림이 비스듬히 납작해 보이지 않게 해요
const CAM_PITCH = Math.atan2(4.4, 7.8);

function makeBillboard(kind) {
  const cfg = PUPPETS[kind] || PUPPETS.girl; const H = cfg.height;
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, opacity: 0.7, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; shadow.scale.set(1, 0.5, 1); g.add(shadow);
  const pivot = new THREE.Group(); pivot.rotation.x = -CAM_PITCH; g.add(pivot);
  const flip = new THREE.Group(); pivot.add(flip);
  const mk = c => new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.06, side: THREE.FrontSide, color: c, roughness: 0.92, metalness: 0,
    emissive: 0xffffff, emissiveIntensity: 0.38, normalScale: new THREE.Vector2(1, 1) });
  const upper = new THREE.Mesh(new THREE.BufferGeometry(), mk(0xfff1dc)); upper.renderOrder = 3;
  const legA = new THREE.Mesh(new THREE.BufferGeometry(), mk(0xfff1dc)); legA.renderOrder = 2;
  const legB = new THREE.Mesh(new THREE.BufferGeometry(), mk(0xfff1dc)); legB.renderOrder = 1;
  flip.add(legB, legA, upper); flip.visible = false;
  const u = { pivot, flip, shadow, upper, legA, legB, cfg, H, W: H * 0.5, hip: 0, mode: 'pair',
    tex: {}, nrm: {}, hop: 0, shown: null, face: 1, shownFace: 1, want: 'front', turn: 0 };
  g.userData = u;
  function build(view) {
    const tex = u.tex[view], vc = cfg.views[view];
    const W = H * tex.image.width / tex.image.height; u.W = W; u.mode = vc.mode || 'pair';
    const legV = 1 - vc.split, ov = 0.03; u.hip = (legV + ov) * H;
    [upper, legA, legB].forEach(m => m.geometry.dispose());
    upper.geometry = pieceGeo(0, 1, legV, 1, -W / 2, W / 2, legV * H, H);
    if (u.mode === 'scissor') {
      // 옆모습: 같은 다리 그림 두 장을 엇갈리게 움직여 걷는 다리를 만들어요
      legA.geometry = pieceGeo(0, 1, 0, legV + ov, -W / 2, W / 2, -u.hip, 0);
      legB.geometry = pieceGeo(0, 1, 0, legV + ov, -W / 2, W / 2, -u.hip, 0);
      legB.material.color.setHex(0xb9b0a3); legB.visible = true;
    } else {
      const gx = vc.gap;
      legA.geometry = pieceGeo(0, gx, 0, legV + ov, -W / 2, -W / 2 + W * gx, -u.hip, 0);
      legB.geometry = pieceGeo(gx, 1, 0, legV + ov, -W / 2 + W * gx, W / 2, -u.hip, 0);
      legB.material.color.setHex(0xfff1dc);
    }
    legA.position.set(0, u.hip, 0); legB.position.set(0, u.hip, -0.002);
    legA.rotation.z = legB.rotation.z = 0;
    for (const m of [upper, legA, legB]) { m.material.map = tex; m.material.emissiveMap = tex; m.material.normalMap = u.nrm[view] || null; m.material.needsUpdate = true; }
    shadow.scale.set(Math.max(0.7, W * 1.0), 0.42, 1);
    flip.visible = !u.model;
  }
  u.has = v => !!u.tex[v];
  u.apply = (view, face) => { if (u.shown !== view) { u.shown = view; build(view); } u.shownFace = face; };
  Object.keys(cfg.views).forEach(v => loader.load(ASSET + cfg.base + (v === 'front' ? '' : '-' + v) + '.webp', tex => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; u.tex[v] = tex;
    try { u.nrm[v] = makeNormalMap(tex.image); } catch (e) {}
    if (v === 'front' && !u.shown) u.apply('front', 1);
  }, undefined, () => {}));
  attachModel(g, kind);
  return g;
}
// 문 위 벽에 붙은 이름판
function makePlaque(no, text) {
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 192;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.475), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  function draw(locked) {
    const g = cv.getContext('2d'); g.clearRect(0, 0, 768, 192);
    g.fillStyle = '#5a3a24'; roundRect(g, 4, 4, 760, 184, 34); g.fill();
    g.fillStyle = '#1f2f5a'; roundRect(g, 16, 16, 736, 160, 26); g.fill();
    g.strokeStyle = 'rgba(242,193,78,.9)'; g.lineWidth = 5; roundRect(g, 24, 24, 720, 144, 22); g.stroke();
    g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(104, 96, 50, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1f2f5a'; g.font = '64px "Jua", "Pretendard", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(no, 104, 100);
    g.fillStyle = '#fff3dc'; g.font = '72px "Jua", "Pretendard", sans-serif'; g.textAlign = 'left'; g.fillText(text, 178, 100);
    if (locked) { g.font = '58px sans-serif'; g.textAlign = 'right'; g.fillText('🔒', 724, 100); }
    tex.needsUpdate = true;
  }
  draw(false);
  return { mesh, draw };
}

export function createWorld(canvas, { avatar = 'girl', onNear = () => {}, onStep = () => {}, spots = SPOTS, isOpen = null, assetBase = '' } = {}) {
  ASSET = assetBase;
  const SPOTS = spots;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141c34);
  scene.fog = new THREE.Fog(0x141c34, 14, 30);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);

  scene.add(new THREE.HemisphereLight(0xc9d6ff, 0x3a2f4a, 0.9));
  const dir = new THREE.DirectionalLight(0xffe2b0, 1.1); dir.position.set(-5, 8, 9); scene.add(dir);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 0.6); rim.position.set(6, 4, -8); scene.add(rim);

  // 바닥·벽
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), new THREE.MeshLambertMaterial({ map: makeFloorTexture() }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wallM = lam(C.cream), wainM = lam(C.teal);
  // 북쪽 벽 (방 1, 3 문)
  const north = new THREE.Mesh(new THREE.BoxGeometry(40, 3.4, 0.3), wallM); north.position.set(0, 1.7, -3.15); scene.add(north);
  const northW = new THREE.Mesh(new THREE.BoxGeometry(40, 1.1, 0.34), wainM); northW.position.set(0, 0.55, -3.12); scene.add(northW);
  // 남쪽 벽은 낮게 잘라 내부가 보이게 (평면도처럼)
  const south = new THREE.Mesh(new THREE.BoxGeometry(40, 0.9, 0.3), wainM); south.position.set(0, 0.45, 3.15); scene.add(south);
  const southTop = new THREE.Mesh(new THREE.BoxGeometry(40, 0.08, 0.4), lam(C.woodDark)); southTop.position.set(0, 0.92, 3.15); scene.add(southTop);
  for (const x of [-20.15, 20.15]) {
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 6.6), wallM); end.position.set(x, 1.7, 0); scene.add(end);
    const endW = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.1, 6.6), wainM); endW.position.set(x, 0.55, 0); scene.add(endW);
  }
  // 북쪽 벽 창문(밤하늘)과 게시판
  const winM = new THREE.MeshBasicMaterial({ color: 0x23366e });
  const frameM = lam(C.woodDark);
  for (const x of [-15, -4, 3, 13]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), winM); w.position.set(x, 2.1, -2.99); scene.add(w);
    const f = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.1), frameM); f.position.set(x, 1.45, -2.97); scene.add(f);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); moon.position.set(x + 0.6, 2.4, -2.98); scene.add(moon);
  }
  for (const x of [-12.5, 11]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.08), lam(0xa0683e)); b.position.set(x, 1.9, -2.96); scene.add(b);
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.45), new THREE.MeshBasicMaterial({ color: [0xfff1d6, 0xffd98a, 0xf6b4a2][i] })); p.position.set(x - 0.5 + i * 0.5, 1.9 + (i % 2) * 0.1, -2.91); p.rotation.z = (i - 1) * 0.08; scene.add(p); }
  }
  // 천장 조명 (발광 갓 + 몇 개의 점광원)
  for (const x of [-16, -8, 0, 8, 16]) {
    const pl = new THREE.PointLight(0xffc874, 14, 9, 1.6); pl.position.set(x, 2.9, 0); scene.add(pl);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), new THREE.MeshBasicMaterial({ color: 0xffd38a, transparent: true, opacity: 0.12 }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.01, 0); scene.add(pool);
  }
  // 소품
  [[-14, -2.6], [5.5, -2.6], [14.5, 2.5], [-6, 2.5]].forEach(([x, z]) => { const p = plant(); p.position.set(x, 0, z); scene.add(p); });
  [[-3.5, -2.55, 0], [12, 2.6, Math.PI]].forEach(([x, z, r]) => { const b = bench(); b.position.set(x, 0, z); b.rotation.y = r; scene.add(b); });

  // 문
  const doors = {};
  for (const s of SPOTS) {
    if (s.face === 'floor') continue;
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.5, 0.2), lam(C.woodDark)); frame.position.y = 1.25;
    const leafM = lam(s.id === 'trophy' ? 0x7a4a2c : C.tealDark, { emissive: 0x000000 });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.22), leafM); leaf.position.y = 1.15;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lam(C.gold)); knob.position.set(0.5, 1.1, 0.14);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ color: 0xffc874 })); glass.position.set(0, 1.75, 0.12);
    g.add(frame, leaf, knob, glass);
    const plaque = makePlaque(s.no, s.label); plaque.mesh.position.set(0, 2.78, 0.13); g.add(plaque.mesh);
    const sign = plaque.mesh, lock = { visible: false };
    if (s.face === 'n') { g.position.set(s.x, 0, -3.0); }
    if (s.face === 's') { g.position.set(s.x, 0, 3.0); g.rotation.y = Math.PI; frame.scale.y = 0.4; frame.position.y = 0.5; leaf.visible = false; glass.visible = false; knob.visible = false;
      sign.position.set(0, 1.3, -0.45); sign.rotation.set(0.3, Math.PI, 0); sign.scale.setScalar(0.78);
    }
    if (s.face === 's' && s.awning) {
      // 매점 차양
      const aw = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.8), lam(C.coral)); aw.position.set(0, 1.3, -0.2); g.add(aw);
      for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.13, 0.82), lam(0xfff1d6)); st.position.set(-0.9 + i * 0.6, 1.31, -0.2); g.add(st); }
    }
    if (s.face === 'w') { g.position.set(-20.0, 0, s.z); g.rotation.y = Math.PI / 2; }
    if (s.face === 'e') { g.position.set(20.0, 0, s.z); g.rotation.y = -Math.PI / 2; }
    scene.add(g);
    doors[s.id] = { group: g, leafM, lock, sign, plaque };
  }
  // 진흙 발자국 (2번 조사 지점) — 바닥 조사 지점이 있는 게임에서만 보여요
  const hasFloor = SPOTS.some(q => q.face === 'floor');
  const printM = lam(0x5a3a22);
  const prints = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8), printM);
    p.scale.set(0.7, 1.4, 1); p.rotation.x = -Math.PI / 2; p.rotation.z = Math.PI / 2;
    p.position.set(-6.5 + i * 1.5, 0.02, (i % 2 ? 0.25 : -0.25) - 0.6); prints.add(p);
  }
  if (hasFloor) scene.add(prints);
  const sparkle = iconSprite('✨'); sparkle.position.set(-1.5, 0.9, -0.6); sparkle.scale.set(0.9, 0.9, 1); scene.add(sparkle);

  // 플레이어와 히로
  let player = makeBillboard(avatar === 'boy' ? 'boy' : 'girl'); player.position.set(-17.5, 0, 0.5); scene.add(player);
  const gecko = makeBillboard('hiro'); gecko.position.set(-18.4, 0, 1.0); scene.add(gecko);
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.35, 20), new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.8 }));
  marker.rotation.x = -Math.PI / 2; marker.position.y = 0.03; marker.visible = false; scene.add(marker);

  // 상태
  let stage = 0, running = false, raf = 0, last = 0, walkT = 0, stepT = 0;
  const input = { x: 0, z: 0 };
  let target = null, nearId = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const focus = new THREE.Vector3(-17.5, 0, 0.25);

  function available(id) {
    if (isOpen) return isOpen(id, stage);
    if (id === 'gym') return stage >= 0;
    if (id === 'hall') return stage >= 1;
    if (id === 'art') return stage >= 2;
    if (id === 'store') return stage >= 3;
    if (id === 'security') return stage >= 4;
    return false;
  }
  function spotPos(s) {
    if (s.face === 'n') return new THREE.Vector3(s.x, 0, -2.2);
    if (s.face === 's') return new THREE.Vector3(s.x, 0, 2.2);
    if (s.face === 'w') return new THREE.Vector3(-18.9, 0, 0);
    if (s.face === 'e') return new THREE.Vector3(18.9, 0, 0);
    return new THREE.Vector3(s.x, 0, -0.6);
  }
  function setStage(n) {
    stage = n;
    for (const s of SPOTS) {
      const d = doors[s.id]; if (!d) continue;
      const open = available(s.id);
      d.plaque.draw(!open);
      d.leafM.emissive.setHex(0x000000);
    }
    const hallOn = stage >= 1;
    sparkle.visible = hasFloor && hallOn;
    printM.color.setHex(hallOn ? 0x6b4226 : 0x4a3524);
    nearId = '__reset';
  }
  function setAvatar(kind) {
    const p = player.position.clone();
    scene.remove(player); player = makeBillboard(kind === 'boy' ? 'boy' : 'girl'); player.position.copy(p); scene.add(player);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 1 ? 62 : 48; camera.updateProjectionMatrix();
  }
  function tapAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(floor)[0];
    if (hit) { target = hit.point.clone(); target.x = clamp(target.x, -19.2, 19.2); target.z = clamp(target.z, -1.55, 2.3); marker.position.set(target.x, 0.03, target.z); marker.visible = true; }
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // 걷기: 통통 튀고 좌우로 살짝 흔들려요. 숨쉬기처럼 가만히 있을 때도 살짝 움직여요.
  // 걷는 방향 → 보여 줄 그림과 좌우 방향
  function wantView(u, mx, mz) {
    if (Math.abs(mx) < 0.05 && Math.abs(mz) < 0.05) return;
    u.heading = Math.atan2(mx, mz);
    if (Math.abs(mx) > Math.abs(mz) * 0.9) { u.want = 'side'; u.face = mx < 0 ? -1 : 1; }
    else if (mz < 0) { u.want = 'back'; }
    else { u.want = 'front'; }
  }
  function animate(obj, mag, wt, t, dt) {
    const u = obj.userData;
    if (u.model) {
      // 3D 모델: 걷기·서 있기 동작을 부드럽게 섞고, 가는 방향으로 몸을 돌려요
      const moving = mag > 0.05;
      u.walkW += ((moving ? 1 : 0) - u.walkW) * Math.min(1, dt * 8);
      if (u.aWalk) { u.aWalk.setEffectiveWeight(u.walkW); u.aWalk.timeScale = 0.8 + mag * 0.5; }
      if (u.aIdle) u.aIdle.setEffectiveWeight(1 - u.walkW);
      u.mixer.update(dt);
      let dr = (u.heading || 0) - u.model.rotation.y;
      while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
      u.model.rotation.y += dr * Math.min(1, dt * 10);
      return;
    }
    if (!u.upper || !u.shown) return;
    // 보여 줄 그림 정하기 (그림이 없으면 앞모습을 좌우로 돌려 써요)
    let view = u.has(u.want) ? u.want : 'front';
    let face = (view === 'side' || (view === 'front' && u.want === 'side')) ? u.face : 1;
    // 몸 돌리기: 그림이 납작해지지 않고, 살짝 뛰어오르며 몸을 돌려요
    if (view !== u.shown || face !== u.shownFace) { u.apply(view, face); u.hop = 1; }
    u.flip.scale.x = u.shownFace;
    let hopY = 0, squash = 1;
    if (u.hop > 0) { u.hop = Math.max(0, u.hop - dt / 0.22); const k = Math.sin((1 - u.hop) * Math.PI); hopY = k * 0.1 * u.H; squash = 1 + k * 0.05; }
    const moving = mag > 0.05, H = u.H, sw = Math.sin(wt);
    if (moving && u.mode === 'scissor') {
      u.legA.rotation.z = sw * 0.32; u.legB.rotation.z = -sw * 0.32;
      u.legA.position.y = u.legB.position.y = u.hip;
      u.legA.scale.y = u.legB.scale.y = 1;
      u.upper.position.y = Math.abs(Math.cos(wt)) * 0.03 * H;
      u.upper.scale.y = 1 + Math.cos(wt * 2) * 0.015;
    } else if (moving) {
      u.legA.position.y = u.hip + Math.max(0, sw) * 0.055 * H;
      u.legB.position.y = u.hip + Math.max(0, -sw) * 0.055 * H;
      u.legA.rotation.z = u.legB.rotation.z = 0;
      u.legA.scale.y = 1 - Math.max(0, sw) * 0.1; u.legB.scale.y = 1 - Math.max(0, -sw) * 0.1;
      u.upper.position.y = Math.abs(Math.cos(wt)) * 0.022 * H;
      u.upper.scale.y = 1 + Math.cos(wt * 2) * 0.015;
    } else {
      u.legA.position.y = u.legB.position.y = u.hip;
      u.legA.rotation.z *= 0.7; u.legB.rotation.z *= 0.7; u.legA.scale.y = u.legB.scale.y = 1;
      u.upper.position.y *= 0.7; u.upper.scale.y = 1 + Math.sin(t / 450) * 0.01;
    }
    // 걷는 방향으로 몸을 살짝 기울이고, 점프·착지 때 눌렸다 펴져요
    const lean = moving && u.shown === 'side' ? -u.shownFace * 0.06 : 0;
    u.flip.rotation.z += (lean - u.flip.rotation.z) * Math.min(1, dt * 10);
    u.flip.position.y = hopY; u.flip.scale.y = 1 / squash; u.flip.scale.x = u.shownFace * squash;
    u.shadow.material.opacity = 0.7 - hopY * 1.5;
    const ss = 1 - hopY * 0.8; u.shadow.scale.set(Math.max(0.7, u.W) * ss, 0.42 * ss, 1);
  }

  function tick(t) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    // 이동
    let mx = input.x, mz = input.z;
    if (Math.hypot(mx, mz) > 0.15) { target = null; marker.visible = false; }
    else if (target) {
      const dx = target.x - player.position.x, dz = target.z - player.position.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { target = null; marker.visible = false; mx = mz = 0; } else { mx = dx / d; mz = dz / d; }
    } else { mx = mz = 0; }
    const mag = Math.min(1, Math.hypot(mx, mz));
    const speed = 4.2;
    if (mag > 0.05) {
      player.position.x = clamp(player.position.x + mx * speed * dt, -19.2, 19.2);
      player.position.z = clamp(player.position.z + mz * speed * dt, -1.55, 2.3);
      wantView(player.userData, mx, mz);
      walkT += dt * 10 * mag; stepT += dt * mag;
      if (stepT > 0.34) { stepT = 0; onStep(); }
    } else { walkT *= 0.8; stepT = 0.3; }
    animate(player, mag, walkT, t, dt);
    // 히로 따라오기 (탐정 뒤쪽 옆에서)
    const pu = player.userData, pf = pu.shown === 'side' ? pu.shownFace : 0;
    const hd = pu.heading || 0;
    const behind = pu.model
      ? new THREE.Vector3(player.position.x - Math.sin(hd) * 0.75 + Math.cos(hd) * 0.85, 0, player.position.z - Math.cos(hd) * 0.75 - Math.sin(hd) * 0.85)
      : new THREE.Vector3(player.position.x - (pf || 1) * 0.95, 0, player.position.z + (pu.want === 'back' ? 0.9 : 0.35));
    behind.z = clamp(behind.z, -1.55, 2.3);
    const gd = behind.clone().sub(gecko.position); gd.y = 0;
    const gm = Math.min(1, gd.length() * 1.5);
    if (gd.length() > 0.05) gecko.position.addScaledVector(gd, Math.min(1, dt * 4));
    if (gd.length() > 0.45) wantView(gecko.userData, gd.x, gd.z);
    gecko.userData.walk = (gecko.userData.walk || 0) + dt * 12 * gm;
    animate(gecko, gm, gecko.userData.walk, t, dt);
    // 카메라
    // 카메라: 부드럽게 따라가는 초점을 기준으로 위치와 바라보는 곳을 함께 옮겨서 흔들리지 않아요
    const k = 1 - Math.exp(-dt * 4);
    focus.x += (player.position.x - focus.x) * k; focus.z += (player.position.z * 0.5 - focus.z) * k;
    camera.position.set(focus.x, 5.4, focus.z + 7.4); camera.lookAt(focus.x, 1.0, focus.z - 0.4);
    // 반짝임
    const pulse = 0.5 + 0.5 * Math.sin(t / 300);
    sparkle.position.y = 0.9 + pulse * 0.15; marker.material.opacity = 0.4 + pulse * 0.5;
    // 가까운 지점
    let best = null, bd = 1.9;
    const curSpot = SPOTS.find(q => q.id === nearId);
    if (curSpot && spotPos(curSpot).distanceTo(player.position) < 2.5) { best = curSpot; bd = spotPos(curSpot).distanceTo(player.position) - 0.6; }
    for (const s of SPOTS) { const d = spotPos(s).distanceTo(player.position); if (d < bd) { bd = d; best = s; } }
    for (const s of SPOTS) { const d = doors[s.id]; if (d) d.leafM.emissive.setHex(available(s.id) ? (best === s ? 0x3a3010 : Math.round(pulse * 0x18) * 0x010100) : 0); }
    const id = best ? best.id : null;
    if (id !== nearId) { nearId = id; onNear(best ? { ...best, open: available(best.id) } : null); }
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', resize);
  setStage(0);
  if (document.fonts && document.fonts.load) document.fonts.load('72px Jua').then(() => setStage(stage)).catch(() => {});
  return {
    start() { if (running) return; running = true; last = 0; resize(); nearId = '__reset'; raf = requestAnimationFrame(tick); },
    stop() { running = false; cancelAnimationFrame(raf); },
    setStage, setAvatar, resize,
    setInput(x, z) { input.x = x; input.z = z; },
    tap: tapAt,
    placeAt(id) { const s = SPOTS.find(q => q.id === id); if (!s) return; const p = spotPos(s); player.position.set(clamp(p.x, -18.6, 18.6), 0, clamp(p.z * 0.7, -1.8, 1.8)); gecko.position.set(player.position.x - 0.9, 0, player.position.z + 0.35); focus.set(player.position.x, 0, player.position.z * 0.5); target = null; marker.visible = false; },
    getPos() { return { x: player.position.x, z: player.position.z }; },
    setPos(x, z) { player.position.set(x, 0, z); gecko.position.set(x - 0.9, 0, z + 0.35); focus.set(x, 0, z * 0.5); },
  };
}
