import * as THREE from 'three';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const S2 = Math.SQRT1_2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const lerp = (a, b, k) => a + (b - a) * k;
// ---------- textures ----------
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}
const tileTex = canvasTex(64, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, '#2c353e'); gr.addColorStop(0.18, '#5d6d7b'); gr.addColorStop(0.5, '#8295a4');
  gr.addColorStop(0.82, '#5d6d7b'); gr.addColorStop(1, '#2c353e');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3);
});
const graniteTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b3aea3'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = 140 + rnd() * 70 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 10},.5)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  g.strokeStyle = 'rgba(60,55,50,.55)'; g.lineWidth = 2;
  for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let y = 0; y < h; y += 64) for (let x = (y / 64 % 2) * 64; x <= w; x += 128) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); }
}, [1, 1]);
const brickTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8d8a84'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { const v = 110 + rnd() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.35)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  g.strokeStyle = 'rgba(40,40,40,.6)'; g.lineWidth = 2;
  for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
});
function latticeTex(kind) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#5b2216'; g.fillRect(0, 0, w, h);
    const n = kind === 'door' ? 6 : 4, pw = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = i * pw + 8, x1 = (i + 1) * pw - 8;
      const top = 12, split = kind === 'door' ? h * 0.62 : h * 0.12, bot = kind === 'door' ? h - 12 : h * 0.62;
      const lowY = kind === 'door' ? split + 10 : h * 0.66;
      // paper
      g.fillStyle = '#f2d7a0'; g.fillRect(x0, top, x1 - x0, (kind === 'door' ? split : bot) - top);
      g.strokeStyle = '#6a2a1a'; g.lineWidth = 3;
      const yA = top, yB = kind === 'door' ? split : bot;
      for (let x = x0; x <= x1; x += 13) { g.beginPath(); g.moveTo(x, yA); g.lineTo(x, yB); g.stroke(); }
      for (let y = yA; y <= yB; y += 13) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
      g.strokeStyle = '#c99a45'; g.lineWidth = 2; g.strokeRect(x0, yA, x1 - x0, yB - yA);
      // lower panel
      g.fillStyle = kind === 'door' ? '#4a1b12' : '#77736c';
      g.fillRect(x0, lowY, x1 - x0, h - 10 - lowY);
      g.strokeStyle = '#c99a45'; g.strokeRect(x0 + 6, lowY + 6, x1 - x0 - 12, h - 22 - lowY);
    }
  });
}
const doorTex = latticeTex('door'), winTex = latticeTex('win');

// ---------- materials ----------
const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide }, o));
const M = {
  brown: std(0x6a2618, { roughness: 0.45 }),
  brown2: std(0x7c3020, { roughness: 0.5 }),
  gold: std(0xc9a14a, { roughness: 0.35, metalness: 0.6 }),
  tile: std(0xa3b0bb, { map: tileTex, roughness: 0.62, metalness: 0.05 }),
  under: std(0x55261a, { roughness: 0.7 }),
  ridge: std(0x3a4652, { roughness: 0.35, metalness: 0.2 }),
  granite: std(0xffffff, { map: graniteTex, roughness: 0.85 }),
  marble: std(0xeeece4, { roughness: 0.4 }),
  floor: std(0xffffff, { map: brickTex, roughness: 0.8 }),
  stone: std(0x9c978d, { roughness: 0.8 }),
  door: std(0xffffff, { map: doorTex, roughness: 0.6 }),
  win: std(0xffffff, { map: winTex, roughness: 0.6 }),
  slab: std(0x8a8680, { roughness: 0.8 }),
  wallW: std(0xd9d2c4, { roughness: 0.9 }),
  bell: std(0x2f6f62, { roughness: 0.3, metalness: 0.7 }),
};
const HL = new THREE.MeshStandardMaterial({ color: 0xff6a2b, emissive: 0xff4a12, emissiveIntensity: 0.55, roughness: 0.5, transparent: true, opacity: 0.92, side: THREE.DoubleSide });

// ---------- animation registry ----------
const ANIMS = [];
function sched(obj, t0, dur = 1.2, type = 'grow', o = {}) {
  const meshes = []; obj.traverse(m => { if (m.isMesh) { meshes.push(m); m.userData.mat0 = m.material; m.castShadow = true; m.receiveShadow = true; } });
  ANIMS.push({ obj, t0, dur, type, hl: o.hl !== false, hlDur: o.hlDur ?? 2.2, meshes, base: obj.position.clone(), h: o.h ?? 3 });
  return obj;
}
function applyAnims(t) {
  for (const a of ANIMS) {
    const p = (t - a.t0) / a.dur;
    if (p <= 0) { a.obj.visible = false; continue; }
    a.obj.visible = true;
    const e = easeOut(p);
    a.obj.position.copy(a.base); a.obj.scale.set(1, 1, 1);
    if (a.type === 'grow') a.obj.scale.y = Math.max(0.001, e);
    else if (a.type === 'drop') a.obj.position.y = a.base.y + (1 - e) * a.h;
    else if (a.type === 'pop') a.obj.scale.setScalar(Math.max(0.001, e));
    else if (a.type === 'drawx') a.obj.scale.x = Math.max(0.001, e);
    else if (a.type === 'rise') { a.obj.scale.y = Math.max(0.001, e); }
    const hl = a.hl && t < a.t0 + a.dur + a.hlDur;
    for (const m of a.meshes) m.material = hl ? HL : m.userData.mat0;
  }
}

// ---------- geometry helpers ----------
const root = new THREE.Group();
function boxAt(w, h, d, mat, x, y, z) { // y = base
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); return m;
}
function beam(p, q, y0, y1, th, mat) { // horizontal member between two xz points, pivot at its base center
  const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
  const g = new THREE.BoxGeometry(L, y1 - y0, th); g.translate(0, (y1 - y0) / 2, 0);
  const m = new THREE.Mesh(g, mat); m.position.set((p[0] + q[0]) / 2, y0, (p[1] + q[1]) / 2); m.rotation.y = -Math.atan2(dz, dx); return m;
}
function polyShape(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])); s.closePath(); return s; }
function extrudePoly(pts, y0, y1, mat) {
  const g = new THREE.ExtrudeGeometry(polyShape(pts), { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  // planar UVs for top
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 2.4 + pos.getY(i) / 2.4 * 0, pos.getZ(i) / 2.4 + pos.getY(i) / 2.4);
  const m = new THREE.Mesh(g, mat); m.position.y = y0; return m;
}
function offsetPoly(pts, d) { // offset for orthogonal polygon (axis aligned), outward by d; works for CCW/CW via centroid trick
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
    const n1 = norm2(b[0] - a[0], b[1] - a[1]), n2 = norm2(c[0] - b[0], c[1] - b[1]);
    let o1 = [n1[1], -n1[0]], o2 = [n2[1], -n2[0]];
    const bis = [o1[0] + o2[0], o1[1] + o2[1]]; const dot = o1[0] * o2[0] + o1[1] * o2[1];
    const k = d / (1 + dot); out.push([b[0] + bis[0] * k, b[1] + bis[1] * k]);
  }
  return out;
}
function norm2(x, y) { const l = Math.hypot(x, y); return [x / l, y / l]; }
function signedArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function outward(p, d) { const s = signedArea(p) > 0 ? -1 : 1; return offsetPoly(p, d * s); }
function tube(points, r, mat, seg = 24) {
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, 8, false), mat);
}

// ---------- plan data (metres; x east, z south) ----------
const AX = [-5.7, -4.1, -2.5, 2.5, 4.1, 5.7];
const AZ = [5.7, 4.1, 2.5, -2.5, -4.1, -5.7]; // A..F (A south)
const terr = [[-8.9, -5.7], [-7.3, -5.7], [-7.3, -7.3], [-5.7, -7.3], [-5.7, -8.9], [5.7, -8.9], [5.7, -7.3], [7.3, -7.3], [7.3, -5.7], [8.9, -5.7], [8.9, 5.7], [7.3, 5.7], [7.3, 7.3], [5.7, 7.3], [5.7, 8.9], [-5.7, 8.9], [-5.7, 7.3], [-7.3, 7.3], [-7.3, 5.7], [-8.9, 5.7]];
const cross = (a, b, c) => [[a, c], [-a, c], [-a, b], [-b, b], [-b, a], [-c, a], [-c, -a], [-b, -a], [-b, -b], [-a, -b], [-a, -c], [a, -c], [a, -b], [b, -b], [b, -a], [c, -a], [c, a], [b, a], [b, b], [a, b]];
const crossCol = cross(2.5, 4.1, 5.7);
const ORDER = p => Math.atan2(p[0], p[1]);
const colOuter = [[5.7, 2.5], [5.7, -2.5], [-5.7, 2.5], [-5.7, -2.5], [2.5, 5.7], [-2.5, 5.7], [2.5, -5.7], [-2.5, -5.7]];
const colRing = [[4.1, 4.1], [4.1, -4.1], [-4.1, 4.1], [-4.1, -4.1], [4.1, 2.5], [4.1, -2.5], [-4.1, 2.5], [-4.1, -2.5], [2.5, 4.1], [-2.5, 4.1], [2.5, -4.1], [-2.5, -4.1]];
const colInner = [[2.5, 2.5], [2.5, -2.5], [-2.5, 2.5], [-2.5, -2.5]];
const sq = h => [[-h, -h], [h, -h], [h, h], [-h, h]];
// ---------- STEP 03 terrace ----------
const T3 = 33;
const terrace = new THREE.Group();
terrace.add(extrudePoly(outward(terr, 0.25), 0, 0.75, M.granite)); terrace.position.y = -1.2;
sched(terrace, T3, 2.0, 'grow'); root.add(terrace);
// stairs S & N
for (const sgn of [1, -1]) {
  const st = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const d = (5 - i) * 0.32;
    st.add(boxAt(4.6, 0.15, d, M.granite, 0, -1.2 + 0.15 * i, sgn * (8.9 + 0.25 + d / 2)));
  }
  st.add(boxAt(0.45, 0.9, 1.9, M.granite, 2.52, -1.2, sgn * (8.9 + 0.25 + 0.95)));
  st.add(boxAt(0.45, 0.9, 1.9, M.granite, -2.52, -1.2, sgn * (8.9 + 0.25 + 0.95)));
  sched(st, T3 + 3.0 + (sgn < 0 ? 0.6 : 0), 1.4, 'drop', { h: 2 }); root.add(st);
}
// balustrade posts + panels along terrace outline
const posts = [];
for (let i = 0; i < terr.length; i++) {
  const a = terr[i], b = terr[(i + 1) % terr.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(L / 1.6));
  for (let k = 0; k < n; k++) {
    const p = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)];
    const q = [lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)];
    posts.push(p);
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (Math.abs(mid[1]) > 8.8 && Math.abs(mid[0]) < 2.5) continue; // stair opening
    const rail = new THREE.Group();
    rail.add(beam(p, q, -0.38, -0.25, 0.16, M.marble));
    const pan = beam(p, q, -0.25, 0.25, 0.08, M.marble); rail.add(pan);
    rail.add(beam(p, q, 0.25, 0.37, 0.14, M.marble));
    sched(rail, T3 + 5.2 + (ORDER(mid) + Math.PI) / (2 * Math.PI) * 3.5, 0.6, 'drop', { h: 1.5, hlDur: 1.4 }); root.add(rail);
  }
}
posts.forEach(p => {
  const g = new THREE.Group();
  g.add(boxAt(0.22, 0.95, 0.22, M.marble, 0, 0, 0)); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), M.marble); cap.position.y = 1.03; g.add(cap);
  g.position.set(p[0], -0.45, p[1]);
  sched(g, T3 + 4.6 + (ORDER(p) + Math.PI) / (2 * Math.PI) * 3.5, 0.5, 'drop', { h: 1.5, hlDur: 1.4 }); root.add(g);
});

// ---------- STEP 04 platform ----------
const T4 = 48.5;
const crossPlat = cross(3.1, 4.7, 6.3);
const plat = new THREE.Group(); plat.add(extrudePoly(crossPlat, 0, 0.45, M.floor)); plat.position.y = -0.45;
sched(plat, T4, 1.8, 'grow'); root.add(plat);
const platEdge = new THREE.Group(); platEdge.add(extrudePoly(outward(crossPlat, 0.06), 0, 0.12, M.granite)); platEdge.position.y = -0.45; sched(platEdge, T4 + 0.4, 1.4, 'grow', { hl: false }); root.add(platEdge);
for (const sgn of [1, -1]) {
  const st = new THREE.Group();
  for (let i = 0; i < 3; i++) { const d = (3 - i) * 0.3; st.add(boxAt(2.6, 0.15, d, M.granite, 0, -0.45 + 0.15 * i, sgn * (6.3 + d / 2))); }
  sched(st, T4 + 2.4, 1.0, 'drop', { h: 1.2 }); root.add(st);
}

// ---------- columns ----------
function column(x, z, y0, y1, base = false) {
  const g = new THREE.Group();
  const cg = new THREE.CylinderGeometry(0.15, 0.15, y1 - y0, 20); cg.translate(0, (y1 - y0) / 2, 0);
  g.add(new THREE.Mesh(cg, M.brown));
  if (base) { const b = new THREE.CylinderGeometry(0.2, 0.24, 0.22, 20); b.translate(0, 0.11, 0); g.add(new THREE.Mesh(b, M.stone)); }
  g.position.set(x, y0, z); g.userData.comp = { type: '柱', lv: y0 < 1 ? 1 : y0 < 5 ? 2 : 3, p: [x, z] }; return g;
}
const T5 = 59;
const all1F = [...colOuter, ...colRing, ...colInner].sort((a, b) => ORDER(a) - ORDER(b));
all1F.forEach((p, i) => { const c = column(p[0], p[1], 0, 2.8, true); sched(c, T5 + 1 + i * 0.42, 1.0, 'grow', { hlDur: 2.4 }); root.add(c); });
const T8 = 111;
[...colRing, ...colInner].sort((a, b) => ORDER(a) - ORDER(b)).forEach((p, i) => { const c = column(p[0], p[1], 2.8, 6.5); sched(c, T8 + 3.0 + i * 0.3, 1.0, 'grow'); root.add(c); });
const T10 = 142.5;
colInner.forEach((p, i) => { const c = column(p[0], p[1], 6.5, 10.6); sched(c, T10 + 2.2 + i * 0.5, 1.2, 'grow'); root.add(c); });

// ---------- beams (枋子) ----------
function ringBeams(poly, y0, y1, t0, span = 3) {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const g = new THREE.Group(); g.add(beam(a, b, 0, y1 - y0, 0.24, M.brown2));
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    g.position.y = y0; g.userData.comp = { type: Math.abs(Math.abs(a[0]) - 2.5) < 0.01 && Math.abs(Math.abs(a[1]) - 2.5) < 0.01 && Math.abs(Math.abs(b[0]) - 2.5) < 0.01 ? '梁' : '枋', lv: y0 < 3 ? 1 : y0 < 8 ? 2 : 3, p: mid }; sched(g, t0 + (ORDER(mid) + Math.PI) / (2 * Math.PI) * span, 0.7, 'drop', { h: 1.2 }); root.add(g);
  }
}
function queti(poly, y, t0) { // 雀替 brackets under beams near columns
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.5) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (const [p, s] of [[a, 1], [b, -1]]) {
      const c = [p[0] + ux * s * 0.5, p[1] + uz * s * 0.5];
      const g = new THREE.Group(); const m = beam([c[0] - ux * 0.35, c[1] - uz * 0.35], [c[0] + ux * 0.35, c[1] + uz * 0.35], -0.32, 0, 0.1, M.gold); g.add(m);
      g.position.y = y; g.userData.comp = { type: '雀替', lv: y < 3 ? 1 : y < 8 ? 2 : 3, p: c }; sched(g, t0 + (ORDER(c) + Math.PI) / (2 * Math.PI) * 2, 0.5, 'pop', { hlDur: 1.5 }); root.add(g);
    }
  }
}
const T6 = 77;
ringBeams(crossCol, 2.4, 2.8, T6 + 0.5);
ringBeams(sq(4.1), 2.4, 2.8, T6 + 2.5);
ringBeams(sq(2.5), 2.4, 2.8, T6 + 3.5);
queti(crossCol, 2.4, T6 + 4.5);
// core walls 1F (doors S/N, windows E/W)
function coreWalls(h, y0, y1, t0, kinds) {
  const sides = [[[-h, h], [h, h]], [[h, h], [h, -h]], [[h, -h], [-h, -h]], [[-h, -h], [-h, h]]];
  sides.forEach((s, i) => {
    const g = new THREE.Group();
    const L = 2 * h - 0.3; const m = beam(s[0], s[1], 0, y1 - y0, 0.08, kinds[i] === 'door' ? M.door : M.win);
    m.scale.x = L / (2 * h); g.add(m); g.position.y = y0; g.userData.comp = { type: '隔扇', lv: y0 < 1 ? 1 : y0 < 5 ? 2 : 3, p: [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2] };
    sched(g, t0 + i * 0.7, 1.2, 'grow'); root.add(g);
  });
}
coreWalls(2.5, 0, 2.4, T6 + 7, ['door', 'win', 'door', 'win']);

// ---------- dougong band ----------
function dougong(poly, y, t0, step = 0.55, out = 0.05) {
  const pts = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) pts.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  const g = new THREE.Group();
  const geoA = new THREE.BoxGeometry(0.2, 0.1, 0.2); geoA.translate(0, 0.05, 0);
  const geoB = new THREE.BoxGeometry(0.42, 0.08, 0.14); geoB.translate(0, 0.14, 0);
  const geoC = new THREE.BoxGeometry(0.14, 0.08, 0.42); geoC.translate(0, 0.14, 0);
  const geoD = new THREE.BoxGeometry(0.3, 0.08, 0.3); geoD.translate(0, 0.22, 0);
  const m4 = new THREE.Matrix4();
  for (const [geo, mat] of [[geoA, M.brown], [geoB, M.gold], [geoC, M.gold], [geoD, M.brown2]]) {
    const im = new THREE.InstancedMesh(geo, mat, pts.length);
    pts.forEach((p, i) => { m4.makeTranslation(p[0] * (1 + out / 4), 0, p[1] * (1 + out / 4)); im.setMatrixAt(i, m4); });
    g.add(im);
  }
  g.position.y = y; g.userData.comp = { type: '斗拱', lv: y < 3 ? 1 : y < 8 ? 2 : 3, p: [0, 0] }; sched(g, t0, 1.6, 'grow'); root.add(g); return g;
}

// ---------- roofs ----------
// square skirt with upturned corners; cut = skip |along| < cut (metres) on each side
function skirt({ Ho, Hi, y0, y1, lift, flare, cut = 0, nS = 40, nV = 14 }) {
  const top = [], bot = [], uvs = [], idx = []; let vi = 0;
  const posT = [], posB = [], uv = [], ind = [], fasc = [];
  const sides = [[[0, 1], [1, 0]], [[1, 0], [0, -1]], [[0, -1], [-1, 0]], [[-1, 0], [0, 1]]]; // [normal, tangent]
  const pieces = cut > 0 ? [[-1, -cut / Ho], [cut / Ho, 1]] : [[-1, 1]];
  const slopeL = Math.hypot(Ho - Hi, y1 - y0);
  const P = (n, tg, s, v) => {
    const o = [n[0] * Ho + tg[0] * s * Ho, n[1] * Ho + tg[1] * s * Ho];
    const ii = [n[0] * Hi + tg[0] * s * Hi, n[1] * Hi + tg[1] * s * Hi];
    let x = lerp(o[0], ii[0], v), z = lerp(o[1], ii[1], v);
    let y = y0 + (y1 - y0) * Math.pow(v, 1.6);
    const w = Math.pow(Math.abs(s), 3.2) * Math.pow(1 - v, 2.2);
    y += lift * w;
    const sg = Math.sign(s) || 1; const d = [(n[0] + tg[0] * sg) * S2, (n[1] + tg[1] * sg) * S2];
    x += d[0] * flare * w; z += d[1] * flare * w;
    return [x, y, z];
  };
  for (const [n, tg] of sides) for (const [s0, s1] of pieces) {
    const base = posT.length / 3; const cols = nS + 1;
    for (let j = 0; j <= nV; j++) for (let i = 0; i <= nS; i++) {
      const s = lerp(s0, s1, i / nS), v = j / nV; const p = P(n, tg, s, v);
      posT.push(...p); posB.push(p[0], p[1] - 0.13, p[2]); uv.push(s * Ho / 0.32, v * slopeL / 1.2);
    }
    for (let j = 0; j < nV; j++) for (let i = 0; i < nS; i++) {
      const a = base + j * cols + i, b = a + 1, c = a + cols, d = c + 1; ind.push(a, b, d, a, d, c);
    }
    for (let i = 0; i <= nS; i++) fasc.push(P(n, tg, lerp(s0, s1, i / nS), 0));
  }
  const mk = (pos, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
  const grp = new THREE.Group(); grp.add(mk(posT, M.tile)); grp.add(mk(posB, M.under));
  // fascia: thin strip under eave edge (per piece)
  const fp = [], fi = []; const per = nS + 1;
  for (let k = 0; k < fasc.length; k++) { const p = fasc[k]; fp.push(p[0], p[1] + 0.01, p[2], p[0], p[1] - 0.16, p[2]); }
  for (let k = 0; k < fasc.length - 1; k++) { if ((k + 1) % per === 0) continue; const a = 2 * k; fi.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi); fg.computeVertexNormals();
  grp.add(new THREE.Mesh(fg, M.brown2));
  // hip ridges + tips + bells
  const tips = [];
  for (const [n, tg] of sides) {
    const pts = []; for (let j = 0; j <= 12; j++) { const v = 0.02 + 0.98 * j / 12; const p = P(n, tg, 1, v); pts.push([p[0], p[1] + 0.1, p[2]]); }
    grp.add(tube(pts.reverse(), 0.075, M.ridge, 30));
    const tp = P(n, tg, 1, 0); const d = [(n[0] + tg[0]) * S2, (n[1] + tg[1]) * S2];
    grp.add(tube([[tp[0], tp[1] + 0.08, tp[2]], [tp[0] + d[0] * 0.25, tp[1] + 0.3, tp[2] + d[1] * 0.25], [tp[0] + d[0] * 0.3, tp[1] + 0.62, tp[2] + d[1] * 0.3]], 0.06, M.ridge, 12));
    tips.push([tp, d]);
  }
  tips.forEach(([tp, d]) => grp.add(bell(tp[0] + d[0] * 0.05, tp[1] - 0.12, tp[2] + d[1] * 0.05)));
  return grp;
}
function bell(x, y, z) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 4), M.ridge); s.position.y = -0.12; g.add(s);
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 10, 1, true), M.bell); c.position.y = -0.32; g.add(c);
  g.position.set(x, y, z); return g;
}
// gable roof along local +L (rotation ry), half width W, from L0..L1
function gable({ W, y0, yr, L0, L1, lift = 0.6, flare = 0.4, ry = 0, gableAt = null, nA = 12, nL = 24, ridgeH = 0.35, wen = false }) {
  const grp = new THREE.Group();
  const posT = [], posB = [], uv = [], ind = [];
  const P = (sg, v, u) => { // sg side, v 0 eave->1 ridge, u 0..1 along L
    let a = sg * W * (1 - v), L = lerp(L0, L1, u), y = y0 + (yr - y0) * Math.pow(v, 1.5);
    const w = Math.pow(u, 4) * Math.pow(1 - v, 2.2);
    y += lift * w; a += sg * flare * 0.6 * w; L += flare * 0.8 * w; return [a, y, L];
  };
  for (const sg of [1, -1]) {
    const base = posT.length / 3;
    for (let j = 0; j <= nA; j++) for (let i = 0; i <= nL; i++) {
      const p = P(sg, j / nA, i / nL); posT.push(...p); posB.push(p[0], p[1] - 0.12, p[2]);
      uv.push(lerp(L0, L1, i / nL) / 0.32, (j / nA) * Math.hypot(W, yr - y0) / 1.2);
    }
    for (let j = 0; j < nA; j++) for (let i = 0; i < nL; i++) { const a = base + j * (nL + 1) + i, b = a + 1, c = a + nL + 1, d = c + 1; ind.push(a, b, d, a, d, c); }
  }
  const mk = (pos, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
  grp.add(mk(posT, M.tile)); grp.add(mk(posB, M.under));
  // ridge
  const rg = new THREE.BoxGeometry(0.24, ridgeH, L1 - L0 + 0.1); rg.translate(0, yr + ridgeH / 2 - 0.05, (L0 + L1) / 2 + 0.05);
  grp.add(new THREE.Mesh(rg, M.ridge));
  // gable edge (博风) + 垂脊
  for (const sg of [1, -1]) {
    const pts = []; for (let j = 0; j <= 10; j++) { const p = P(sg, 1 - j / 10, 1); pts.push([p[0], p[1] + 0.08, p[2]]); }
    grp.add(tube(pts, 0.07, M.ridge, 20));
    const bf = []; for (let j = 0; j <= 10; j++) { const p = P(sg, 1 - j / 10, 0.985); bf.push([p[0], p[1] - 0.18, p[2] - 0.02]); }
    grp.add(tube(bf, 0.06, M.gold, 20));
    const tp = P(sg, 0, 1);
    grp.add(tube([[tp[0], tp[1] + 0.06, tp[2]], [tp[0] + sg * 0.12, tp[1] + 0.3, tp[2] + 0.15], [tp[0] + sg * 0.14, tp[1] + 0.55, tp[2] + 0.2]], 0.055, M.ridge, 10));
    grp.add(bell(tp[0], tp[1] - 0.1, tp[2] + 0.05));
  }
  // gable wall (山花)
  if (gableAt !== null) {
    const sh = new THREE.Shape(); const Wg = W * 0.82; const N = 10;
    sh.moveTo(-Wg, 0);
    for (let k = 0; k <= N; k++) { const a = lerp(-Wg, Wg, k / N); const v = 1 - Math.abs(a) / W; const y = (yr - y0) * Math.pow(v, 1.5) - 0.14 - (y0 - y0); sh.lineTo(a, Math.max(0, y)); }
    sh.lineTo(Wg, 0); sh.closePath();
    const gg = new THREE.ShapeGeometry(sh); const m = new THREE.Mesh(gg, M.brown2); m.position.set(0, y0, gableAt); grp.add(m);
    const tri = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), M.gold); tri.position.set(0, y0 + (yr - y0) * 0.55, gableAt + 0.02); grp.add(tri);
  }
  if (wen) { const w = wenShou(); w.position.set(0, yr + ridgeH - 0.05, L1 - 0.05); grp.add(w); }
  grp.rotation.y = ry; return grp;
}
function wenShou(scale = 1) { // stylized 鱼龙吻
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.36), M.ridge); b.position.y = 0.2; g.add(b);
  g.add(tube([[0, 0.4, 0], [0, 0.9, -0.05], [0, 1.05, -0.35], [0, 0.85, -0.5]], 0.09, M.ridge, 16));
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 6), M.gold); fin.position.set(0, 1.05, -0.1); fin.rotation.x = -0.6; g.add(fin);
  g.scale.setScalar(scale); return g;
}

// STEP 07: 1F roof (ring skirt with arms cut + 4 抱厦 gables + dougong)
const T7 = 93;
dougong([...crossCol], 2.8, T7 + 0.5);
const roof1 = skirt({ Ho: 5.45, Hi: 4.25, y0: 3.0, y1: 3.62, lift: 0.75, flare: 0.6, cut: 3.35 });
sched(roof1, T7 + 3.5, 2.2, 'drop', { h: 3 }); root.add(roof1);
const arms = [];
[0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry, i) => {
  const g = gable({ W: 3.45, y0: 3.0, yr: 4.2, L0: 3.6, L1: 6.95, lift: 0.7, flare: 0.5, ry, gableAt: 6.35, wen: true });
  sched(g, T7 + 6.5 + i * 1.2, 1.6, 'drop', { h: 3 }); root.add(g); arms.push(g);
});

// STEP 08: 2F floor, railing
const slab2 = boxAt(8.9, 0.22, 8.9, M.slab, 0, 3.68, 0); const s2g = new THREE.Group(); s2g.add(slab2); sched(s2g, T8, 1.6, 'drop', { h: 2.5 }); root.add(s2g);
const floor2 = boxAt(8.8, 0.02, 8.8, M.floor, 0, 3.9, 0); floor2.material = M.floor; s2g.add(floor2);
function railing(h, y, t0, gap = 0) {
  const g = new THREE.Group(); const pts = sq(h); const bal = [];
  for (let i = 0; i < 4; i++) {
    const a = pts[i], b = pts[(i + 1) % 4];
    g.add(beam(a, b, 0.0, 0.08, 0.12, M.brown2)); g.add(beam(a, b, 0.82, 0.92, 0.14, M.brown2)); g.add(beam(a, b, 0.45, 0.5, 0.06, M.brown2));
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.round(L / 0.16);
    for (let k = 0; k < n; k++) bal.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  const geo = new THREE.BoxGeometry(0.035, 0.74, 0.035); geo.translate(0, 0.45, 0);
  const im = new THREE.InstancedMesh(geo, M.brown2, bal.length); const m4 = new THREE.Matrix4();
  bal.forEach((p, i) => { m4.makeTranslation(p[0], 0, p[1]); im.setMatrixAt(i, m4); }); g.add(im);
  const pg = new THREE.BoxGeometry(0.14, 1.05, 0.14); pg.translate(0, 0.52, 0);
  for (const p of pts) { const m = new THREE.Mesh(pg, M.brown); m.position.set(p[0], 0, p[1]); g.add(m); }
  g.position.y = y; sched(g, t0, 1.4, 'grow'); root.add(g); return g;
}
railing(4.35, 3.9, T8 + 8);

// STEP 09: 2F beams, walls, dougong, roof
const T9 = 126.5;
ringBeams(sq(4.1), 6.1, 6.5, T9 + 0.5);
ringBeams(sq(2.5), 6.1, 6.5, T9 + 2.0);
queti(sq(4.1), 6.1, T9 + 3.0);
coreWalls(2.5, 3.9, 6.1, T9 + 4.0, ['win', 'win', 'win', 'win']);
dougong(sq(4.1), 6.5, T9 + 6.5);
const roof2 = skirt({ Ho: 5.4, Hi: 2.95, y0: 6.7, y1: 7.66, lift: 0.95, flare: 0.65 });
sched(roof2, T9 + 8.5, 2.2, 'drop', { h: 3 }); root.add(roof2);

// STEP 10: 3F
const s3g = new THREE.Group(); s3g.add(boxAt(7.0, 0.22, 7.0, M.slab, 0, 7.58, 0)); s3g.add(boxAt(6.9, 0.02, 6.9, M.floor, 0, 7.8, 0));
sched(s3g, T10, 1.4, 'drop', { h: 2.5 }); root.add(s3g);
coreWalls(2.5, 7.8, 10.2, T10 + 5.0, ['door', 'win', 'win', 'win']);
railing(3.4, 7.8, T10 + 7.5);
ringBeams(sq(2.5), 10.2, 10.6, T10 + 9.5);
queti(sq(2.5), 10.2, T10 + 11);

// STEP 11: top 十字歇山
const T11 = 156.5;
dougong(sq(2.5), 10.6, T11 + 0.3, 0.5);
const roof3 = skirt({ Ho: 3.95, Hi: 2.05, y0: 10.9, y1: 12.1, lift: 1.05, flare: 0.75 });
sched(roof3, T11 + 2.5, 2.2, 'drop', { h: 3 }); root.add(roof3);
const crossG = [];
[0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry, i) => {
  const g = gable({ W: 2.35, y0: 12.0, yr: 13.22, L0: 0, L1: 2.42, lift: 0.0, flare: 0.0, ry, gableAt: 2.05, ridgeH: 0.85, wen: true });
  sched(g, T11 + 6 + i * 1.3, 1.6, 'drop', { h: 3 }); root.add(g); crossG.push(g);
});
const centerWen = new THREE.Group(); { const w = wenShou(1.15); w.rotation.y = Math.PI / 4; centerWen.add(w); const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), M.gold); pearl.position.y = 1.35; centerWen.add(pearl); }
centerWen.position.set(0, 14.0, 0); sched(centerWen, T11 + 12, 1.2, 'drop', { h: 2 }); root.add(centerWen);

// interior stairs (seen in section)
function stair(x0, x1, z, y0, y1, n, t0) {
  const g = new THREE.Group(); const dx = (x1 - x0) / n, dy = (y1 - y0) / n;
  for (let i = 0; i < n; i++) g.add(boxAt(Math.abs(dx) + 0.02, dy, 1.0, M.brown2, x0 + dx * (i + 0.5), y0 + dy * i, z));
  g.add(beam([x0, z + 0.5], [x1, z + 0.5], 0, 0.1, 0.05, M.brown)); sched(g, t0, 1.6, 'grow', { hl: false }); root.add(g);
}
stair(1.9, -1.9, -1.75, 0, 3.9, 16, T6 + 9);
stair(-1.9, 1.9, 1.75, 3.9, 7.8, 16, T9 + 5.5);

applyAnims(9999);
for (const a of ANIMS) for (const m of a.meshes) m.material = m.userData.mat0;
roof1.userData.comp = { type: '屋面瓦作', lv: 1, p: [0, 0], name: '一层腰檐屋面' };
arms.forEach((g, i) => g.userData.comp = { type: '屋面瓦作', lv: 1, p: [[0, 5.5], [5.5, 0], [0, -5.5], [-5.5, 0]][i], name: '一层抱厦屋面' });
roof2.userData.comp = { type: '屋面瓦作', lv: 2, p: [0, 0], name: '二层腰檐屋面' };
roof3.userData.comp = { type: '屋面瓦作', lv: 3, p: [0, 0], name: '顶层十字歇山屋面' };
crossG.forEach((g, i) => g.userData.comp = { type: '屋面瓦作', lv: 3, p: [[0, 1.5], [1.5, 0], [0, -1.5], [-1.5, 0]][i], name: '顶层歇山屋面' });
centerWen.userData.comp = { type: '屋面瓦作', lv: 3, p: [0, 0], name: '宝顶脊饰' };

// 耍头 on the 2F bracket band, projecting outward (side profile with 蚂蚱头 nose and a 卯口)
const SHUATOU = new THREE.Shape();
SHUATOU.moveTo(-0.32, 0); SHUATOU.lineTo(-0.22, 0); SHUATOU.lineTo(-0.22, 0.045); SHUATOU.lineTo(-0.13, 0.045); SHUATOU.lineTo(-0.13, 0);
SHUATOU.lineTo(0.30, 0); SHUATOU.lineTo(0.42, 0.05); SHUATOU.quadraticCurveTo(0.475, 0.085, 0.40, 0.13); SHUATOU.lineTo(0.28, 0.13);
SHUATOU.lineTo(0.24, 0.10); SHUATOU.lineTo(-0.32, 0.10); SHUATOU.closePath();
const shuaGeo = new THREE.ExtrudeGeometry(SHUATOU, { depth: 0.09, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 12 });
shuaGeo.translate(0, 0, -0.045);
const shuaTou = [];
{
  const h = 4.1, SIDE = ['N', 'E', 'S', 'W'];
  [[[0, -1], [-h, -h], [h, -h]], [[1, 0], [h, -h], [h, h]], [[0, 1], [h, h], [-h, h]], [[-1, 0], [-h, h], [-h, -h]]].forEach(([n, a, b], si) => {
    const nn = Math.round(8.2 / 0.55);
    for (let k = 1; k < nn; k++) {
      const x = lerp(a[0], b[0], k / nn), z = lerp(a[1], b[1], k / nn);
      const m = new THREE.Mesh(shuaGeo, M.gold); m.position.set(x + n[0] * 0.2, 6.5 + 0.17, z + n[1] * 0.2);
      m.rotation.y = Math.atan2(-n[1], n[0]); m.castShadow = true;
      m.userData.comp = { type: '斗拱', lv: 2, p: [x, z], part: '耍头', side: SIDE[si], k };
      root.add(m); shuaTou.push(m);
    }
  });
}
export { root, M, AX, AZ, terr, crossPlat, crossCol, colOuter, colRing, colInner, sq, shuaTou, shuaGeo };
