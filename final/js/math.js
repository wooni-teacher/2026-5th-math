// 분수, 무작위 도우미
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a, b) => a / gcd(a, b) * b;

export class Frac {
  constructor(n, d = 1) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); this.n = n / g; this.d = d / g; }
  add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { return new Frac(this.n * o.d, this.d * o.n); }
  eq(o) { return this.n === o.n && this.d === o.d; }
  cmp(o) { return this.n * o.d - o.n * this.d; }
  get v() { return this.n / this.d; }
}

// 분수를 위아래로 쓴 HTML (whole이 있으면 대분수)
export function fr(n, d, whole = 0) {
  const f = `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
  if (whole && n === 0) return `${whole}`;
  return whole ? `${whole}${f}` : f;
}
export function frF(f) { // Frac → 대분수 HTML
  if (f.d === 1) return `${f.n}`;
  const w = Math.floor(f.n / f.d), r = f.n - w * f.d;
  return fr(r, f.d, w);
}

// 학생 번호 + 날짜로 정해지는 난수
export function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let s = h >>> 0;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return {
    f: rnd,
    int: (a, b) => a + Math.floor(rnd() * (b - a + 1)),
    pick: arr => arr[Math.floor(rnd() * arr.length)],
    shuffle: arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  };
}
