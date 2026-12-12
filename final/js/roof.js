// 옥상 반전 장면: 고르니 탐정 GLB가 금고 뒤에서 천천히 걸어 나와요
// 캐릭터 움직임 규칙: 보폭에 맞춘 걷기 속도, 부드러운 출발·멈춤, 최단 각도 회전, 동작 사이 0.3초 섞기, 발밑 그림자
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const expK = (dt, r) => 1 - Math.exp(-dt * r);
const shortest = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export function createGoreuni(canvas, { onArrive = () => {}, onStep = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.25, 7.2); camera.lookAt(0, 0.95, 0);
  // 옥상 노을빛: 왼쪽 위 달빛 + 아래 따뜻한 등불
  scene.add(new THREE.HemisphereLight(0xd9d2ff, 0x8a5a3a, 1.4));
  const key = new THREE.DirectionalLight(0xffe2b0, 1.5); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9f8cff, 0.8); rim.position.set(3, 3, -4); scene.add(rim);
  // 발밑 그림자
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(30,15,20,1)'); gr.addColorStop(.6, 'rgba(30,15,20,.5)'); gr.addColorStop(1, 'rgba(30,15,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: .45, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; scene.add(shadow);

  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); scene.add(root);
  const START = -2.6, STOP = -0.7, SPEED = 0.55, STRIDE = 0.42;   // 느릿느릿 거북이 걸음
  root.position.set(START, 0, 0); root.rotation.y = Math.PI / 2;   // 모델 앞(+Z)이 오른쪽을 보게
  let mixer = null, A = {}, walkDur = 1, speed = 0, phase = 'wait', heading = Math.PI / 2, wantHeading = Math.PI / 2, stepT = 0;
  let running = false, raf = 0, last = 0, ready = false, readyCb = null;

  new GLTFLoader().load('assets/goreuni.glb', gltf => {
    const m = gltf.scene, box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3());
    const k = 2.0 / size.y; m.scale.setScalar(k); m.position.y = -box.min.y * k; tilt.add(m);
    mixer = new THREE.AnimationMixer(m);
    for (const c of gltf.animations) A[c.name.toLowerCase()] = mixer.clipAction(c);
    const find = n => Object.keys(A).find(x => x.includes(n));
    A.idle = A[find('idle')]; A.walk = A[find('walk')]; A.reveal = A[find('reveal')];
    if (A.walk) walkDur = A.walk.getClip().duration || 1;
    for (const a of [A.idle, A.walk]) if (a) { a.play(); a.setEffectiveWeight(0); }
    A.idle?.setEffectiveWeight(1);
    if (A.reveal) { A.reveal.setLoop(THREE.LoopOnce, 1); A.reveal.clampWhenFinished = true; }
    mixer.addEventListener('finished', e => { if (e.action === A.reveal) { A.idle?.reset().play(); A.idle?.crossFadeFrom(A.reveal, 0.4, false); phase = 'idle'; } });
    ready = true; readyCb?.();
  }, undefined, e => console.warn('고르니 모델을 불러오지 못했어요', e));

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function tick(t) {
    if (!running) return; raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    let target = 0;
    if (phase === 'walk') {
      const left = STOP - root.position.x;
      target = clamp(left / 0.6, 0, 1) * SPEED;                    // 도착할 때 천천히 멈춰요
      if (left < 0.02 && speed < 0.03) { phase = 'turn'; wantHeading = 0.15; }
    }
    speed += (target - speed) * expK(dt, 3 / (target > speed ? 0.25 : 0.2));
    root.position.x += speed * dt; shadow.position.x = root.position.x;
    // 최단 각도로, 초당 540°까지 돌아요
    const diff = shortest(wantHeading - heading); heading += clamp(diff, -9.4 * dt, 9.4 * dt); root.rotation.y = heading;
    if (phase === 'turn' && Math.abs(diff) < 0.02) { phase = 'reveal'; if (A.reveal) { A.reveal.reset().play(); A.reveal.crossFadeFrom(A.idle, 0.3, false); } onArrive(); }
    // 걷기/서기 비율은 실제 속도로, 걷기 재생은 보폭에 맞춰요
    if (mixer && phase !== 'reveal' && phase !== 'idle') {
      const r = clamp(speed / SPEED, 0, 1);
      A.walk?.setEffectiveWeight(r); A.idle?.setEffectiveWeight(1 - r);
      if (A.walk) A.walk.timeScale = clamp(speed / STRIDE * walkDur, 0.6, 1.6);
    }
    tilt.rotation.x = 0;
    if (speed > 0.2) { stepT += dt * (A.walk?.timeScale || 1) / walkDur; if (stepT > 0.5) { stepT = 0; onStep(); } }
    mixer?.update(dt);
    renderer.render(scene, camera);
  }
  addEventListener('resize', resize);
  return {
    start() { running = true; last = 0; resize(); raf = requestAnimationFrame(tick); },
    walk() { const go = () => { phase = 'walk'; }; ready ? go() : (readyCb = go); },
    stop() { running = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); renderer.dispose(); },
  };
}
