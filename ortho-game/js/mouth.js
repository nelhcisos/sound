"use strict";
// ---------- 3D-челюсти: зубы, десна, брекеты, дуги, капы. Единицы — миллиметры ----------
const UP_SPEC = { 1: ["i", 8.6, 10.2, 7.2], 2: ["i", 6.7, 8.9, 6.2], 3: ["c", 7.7, 10.2, 8], 4: ["p", 7, 8.4, 9], 5: ["p", 6.8, 7.8, 9], 6: ["m", 10.3, 7.2, 11], 7: ["m", 9.6, 6.8, 10.8] };
const LO_SPEC = { 1: ["i", 5.3, 8.6, 5.8], 2: ["i", 5.9, 8.9, 6.1], 3: ["c", 6.9, 10.2, 7.4], 4: ["p", 7, 8.5, 7.8], 5: ["p", 7.1, 8, 8.2], 6: ["m", 11, 7.4, 10.4], 7: ["m", 10.4, 7, 10] };
const TARGET_H = { 1: 5.5, 2: 4.5, 3: 5, 4: 4, 5: 3.5, 6: 3, 7: 2.5 }, LOW_H = { 1: 4, 2: 4, 3: 4.5, 4: 4, 5: 3.5, 6: 3, 7: 2.5 };
const prof = (a, t) => { const n = a.length - 1, x = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, s = f * f * (3 - 2 * f); return lerp(a[i], a[i + 1], s); };
const PROF = { // от шейки (0) к краю (1): полуширина, вестибулярный и нёбный контур в долях
  i: { w: [.66, .74, .88, .98, 1, .97, .9], f: [.44, .5, .53, .52, .46, .38, .3], b: [-.46, -.44, -.3, -.12, .02, .09, .13] },
  c: { w: [.7, .8, .94, 1, .96, .7, .26], f: [.46, .53, .56, .54, .47, .37, .27], b: [-.48, -.46, -.36, -.18, -.02, .07, .12] },
  p: { w: [.72, .8, .92, .99, 1, .95, .86], f: [.44, .5, .53, .52, .48, .42, .35], b: [-.44, -.5, -.53, -.51, -.46, -.4, -.33] },
  m: { w: [.8, .86, .95, 1, 1, .97, .9], f: [.45, .5, .53, .52, .49, .45, .4], b: [-.45, -.5, -.52, -.51, -.48, -.44, -.39] },
};
const ROOT = 3.4; // сколько коронки уходит под десну
function crownGeo(kind, w, hh, d, ground) {
  const key = ["cr", kind, w, hh, d, ground].join(); if (GEO[key]) return GEO[key];
  const U = 26, S = 13, T = kind === "p" || kind === "m" ? 6 : 2, pos = [], col = [], idx = [], pr = PROF[kind], a = new THREE.Color("#efe0c0"), b = new THREE.Color("#fffaf0"), e = new THREE.Color("#f3f7fa");
  const cusps = kind === "m" ? [[-.24, .25, 1.55], [.25, .25, 1.4], [-.24, -.25, 1.5], [.25, -.25, 1.25]] : kind === "p" ? [[0, .25, 1.7], [0, -.25, 1.2]] : [];
  const top = (x, z) => { if (!cusps.length) return 0; let s = 0; for (const [cx, cz, k] of cusps) s += k * Math.exp(-(((x - cx * w) / (w * .19)) ** 2 + ((z - cz * d) / (d * .16)) ** 2) / 1.5); return 1.75 - Math.min(1.75, s); };
  const put = (x, y, z, t) => { pos.push(x, y, z); const c = t < .5 ? a.clone().lerp(b, t * 2) : b.clone().lerp(e, (t - .5) * 1.4); col.push(c.r, c.g, c.b); };
  const ring = (t, k) => { const hw = prof(pr.w, t) * w / 2, zf = prof(pr.f, t) * d, zb = prof(pr.b, t) * d, zc = (zf + zb) / 2, hz = (zf - zb) / 2, n = kind === "i" ? 2.7 : 2.5;
    for (let u = 0; u < U; u++) { const q = u / U * Math.PI * 2, cx = Math.cos(q), cz = Math.sin(q), r = 1 / (Math.abs(cx) ** n + Math.abs(cz) ** n) ** (1 / n), x = cx * r * hw * k, z = zc + cz * r * hz * k;
      let y = (hh + ROOT) * (1 - t); if (cusps.length) y = lerp(hh + ROOT, top(x, z), t) + (k < 1 ? 0 : 0); else if (kind === "c") y += (ground ? .28 : 1.0) * Math.abs(x) / (w / 2) * t * t - (ground ? 0 : .5) * t ** 6; else if (t > .9) y += .25 * Math.abs(x / hw) ** 3; if (k < 1 && cusps.length) y = top(x, z); put(x, y, z, t); } };
  for (let i = 0; i <= S; i++) ring(i / S, 1);
  if (cusps.length) for (let i = 1; i < T; i++) ring(1, 1 - i / T); else { ring(1, .6); }
  const rows = S + 1 + (cusps.length ? T - 1 : 1), last = (rows - 1) * U;
  for (let r = 0; r < rows - 1; r++) for (let u = 0; u < U; u++) { const v = (u + 1) % U, i = r * U; idx.push(i + u, i + v, i + U + u, i + v, i + U + v, i + U + u); }
  const zc = (prof(pr.f, 1) + prof(pr.b, 1)) / 2 * d; put(0, cusps.length ? top(0, zc) : kind === "c" && !ground ? -.62 : -.12, zc, 1); const cI = pos.length / 3 - 1; for (let u = 0; u < U; u++) idx.push(last + u, last + (u + 1) % U, cI);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // лицевые нормали должны смотреть наружу
  const N = g.attributes.normal.array; let dot = 0; for (let i = 0; i < U * 4; i++) dot += N[i * 3] * pos[i * 3] + N[i * 3 + 2] * pos[i * 3 + 2]; if (dot < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  return GEO[key] = g;
}
function archCurve(W, D, p, z0) { // точки от средней линии к моляру
  const T = [[0, 0, z0]]; let L = 0, px = 0, pz = 0; for (let i = 1; i <= 400; i++) { const x = W * 1.12 * Math.sin(i / 400 * Math.PI / 2 * .985), z = -D * (x / W) ** p; L += Math.hypot(x - px, z - pz); px = x; pz = z; T.push([L, x, z + z0]); }
  return s => { const a = Math.abs(s), g = Math.sign(s) || 1; let i = 1; while (i < T.length - 1 && T[i][0] < a) i++; const p0 = T[i - 1], p1 = T[i], f = (a - p0[0]) / (p1[0] - p0[0] || 1); const tx = p1[1] - p0[1], tz = p1[2] - p0[2], n = Math.hypot(tx, tz); return { x: g * lerp(p0[1], p1[1], f), z: lerp(p0[2], p1[2], f), nx: g * -tz / n, nz: tx / n }; };
}
const Mouth = {
  yaw: 0, pitch: .05, dist: 118, goal: null, active: false,
  init(renderer, env) {
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color("#7ccdf0");
    this.cam = new THREE.PerspectiveCamera(30, 1, 5, 600);
    const l = new THREE.DirectionalLight("#ffffff", .75); l.position.set(-40, 50, 90); this.head = new THREE.DirectionalLight("#fffaf2", 1.15); this.scene.add(l, this.head, this.head.target, new THREE.HemisphereLight("#ffffff", "#ffe2da", 1.15));
    this.mTooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, envMap: env, envMapIntensity: .75 });
    this.mGum = new THREE.MeshStandardMaterial({ color: "#f0717c", roughness: .3, envMap: env, envMapIntensity: .6, side: THREE.DoubleSide });
    this.mPal = new THREE.MeshStandardMaterial({ color: "#e2606e", roughness: .45, envMap: env, envMapIntensity: .4, side: THREE.DoubleSide });
    this.mMetal = new THREE.MeshStandardMaterial({ color: "#dfe6ee", roughness: .22, metalness: .95, envMap: env, envMapIntensity: 1.5 });
    this.mNiti = new THREE.MeshStandardMaterial({ color: "#b9c3cf", roughness: .3, metalness: .95, envMap: env, envMapIntensity: 1.3 });
    this.mLig = new THREE.MeshStandardMaterial({ color: "#ff5b4a", roughness: .4, envMap: env, envMapIntensity: .5 });
    this.mEl = new THREE.MeshStandardMaterial({ color: "#ffc53d", roughness: .5, envMap: env, envMapIntensity: .4 });
    this.mAl = new THREE.MeshPhysicalMaterial({ color: "#d9f3ff", roughness: .06, envMap: env, envMapIntensity: 1.6, transparent: true, opacity: .36, depthWrite: false });
    this.root = new THREE.Group(); this.scene.add(this.root); this.up = new THREE.Group(); this.lo = new THREE.Group(); this.pivot = new THREE.Group(); this.pivot.position.set(0, 26, -92); this.lo.position.set(0, -26, 92); this.pivot.add(this.lo); this.root.add(this.up, this.pivot);
    this.teeth = {}; this.arch = { up: archCurve(27.5, 46, 2.35, 0), lo: archCurve(25.2, 45, 2.35, -2.9) };
    for (const [jaw, spec, q0] of [["up", UP_SPEC, 1], ["lo", LO_SPEC, 4]]) for (const sg of [-1, 1]) {
      let s = 0; for (let n = 1; n <= 7; n++) {
        const [kind, w, hh, d] = spec[n], num = (jaw === "up" ? (sg < 0 ? 1 : 2) : (sg < 0 ? 4 : 3)) * 10 + n, g = new THREE.Group(), m = new THREE.Mesh(crownGeo(kind, w, hh, d, false), this.mTooth);
        if (jaw === "lo") m.scale.y = -1; g.add(m); m.userData.num = num; this[jaw].add(g);
        this.teeth[num] = { num, n, jaw, sg, kind, w, h: hh, d, s: sg * (s + w / 2), g, m, st: {} }; s += w;
      }
    }
    this.gum = { up: this.mkGum("up"), lo: this.mkGum("lo") }; this.pal = { up: this.mkPal("up"), lo: this.mkPal("lo") }; this.dyn = new THREE.Group(); this.root.add(this.dyn); this.jaw = { y: 0, z: 0, open: 0 }; this.openT = 0; this.opt = {};
    this.set(VERA(0));
  },
  baseY(t) { return t.jaw === "up" ? [0, -1.3, -.8, -1.5, -.7, -.5, -.3, -.1][t.n] : [0, .9, .9, 1.2, .8, .7, .6, .5][t.n]; },
  mkGum(j) { const N = 110, M = 11, g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < N; i++) for (let k = 0; k < M - 1; k++) { const a = i * M + k; idx.push(a, a + 1, a + M, a + 1, a + M + 1, a + M); } g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((N + 1) * M * 3), 3)); g.setIndex(idx); const m = new THREE.Mesh(g, this.mGum); m.frustumCulled = false; this[j].add(m); return m; },
  gumShape(j) {
    const N = 110, M = 11, P = this.gum[j].geometry.attributes.position, T = Object.values(this.teeth).filter(t => t.jaw === j).sort((a, b) => a.s - b.s), up = j === "up" ? 1 : -1, end = T[T.length - 1], L = end.s + end.w / 2 + 1.5;
    for (let i = 0; i <= N; i++) {
      const s = -L + 2 * L * i / N; let t = T[0]; for (const q of T) if (Math.abs(q.s - s) < Math.abs(t.s - s)) t = q; const k = clamp(Math.abs(s - t.s) / (t.w / 2), 0, 1), ti = T.indexOf(t), nb = T[clamp(ti + (s > t.s ? 1 : -1), 0, T.length - 1)];
      const lab = lerp(t.st.l || 0, ((t.st.l || 0) + (nb.st.l || 0)) / 2, k) * .75, hg = lerp(t.h - (t.st.e || 0) * .5, (t.h + nb.h) / 2 - 2.9, k ** 2.2), hd = lerp(3.9, 5.7, clamp((Math.abs(s) - 18) / 22, 0, 1)), c = this.arch[j](s), by = lerp(this.baseY(t), (this.baseY(t) + this.baseY(nb)) / 2, k), endk = clamp((L - Math.abs(s)) / 3, .25, 1);
      const sec = [[hd + 1.2, 11.5], [hd + 1.75, 9.5], [hd + 1.65, 5.5], [hd + 1.05, 2], [hd + .3, .25], [hd * .4, .5], [-hd * .4, .6], [-hd - .3, .6], [-hd - 1.3, 3.6], [-hd - 1.5, 9], [-hd - .8, 11.5]];
      sec.forEach(([o, y], m) => { const f = clamp(y / 8, 0, 1), yy = lerp(hg + y, 7.4 + y, f * f), oo = (o - hd) * endk + lab * (1 - f * .7) + .1; P.setXYZ(i * M + m, c.x + c.nx * oo, by + up * yy, c.z + c.nz * oo); });
    }
    P.needsUpdate = true; this.gum[j].geometry.computeVertexNormals();
    // нёбо и дно полости рта: соединяем язычные края
    const R = N / 2, K = 12, Q = this.pal[j].geometry.attributes.position; for (let i = 0; i <= R; i++) for (let k = 0; k <= K; k++) { const a = i * M + 9, b = (N - i) * M + 9, f = k / K, dome = Math.sin(f * Math.PI) ** .7 * (up > 0 ? 6.5 : -3) * Math.min(1, (R - i) / 14); Q.setXYZ(i * (K + 1) + k, lerp(P.getX(a), P.getX(b), f), lerp(P.getY(a), P.getY(b), f) + dome - up * .4, lerp(P.getZ(a), P.getZ(b), f)); } Q.needsUpdate = true; this.pal[j].geometry.computeVertexNormals();
  },
  mkPal(j) { const R = 55, K = 12, g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < R; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k; idx.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); } g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((R + 1) * (K + 1) * 3), 3)); g.setIndex(idx); const m = new THREE.Mesh(g, this.mPal); m.frustumCulled = false; this[j].add(m); return m; },
  set(st) { // {t:{11:{l,e,r,t,m,v}}, jaw:{y,z}, ground}; v — наклон наружу, градусы
    this.state = st;
    for (const k in this.teeth) {
      const t = this.teeth[k], o = Object.assign({ l: 0, e: 0, r: 0, t: 0, m: 0, v: 0 }, st.t[k]); t.st = o; const c = this.arch[t.jaw](t.s - t.sg * o.m), up = t.jaw === "up";
      const off = -t.d * .5 + o.l + .2; t.g.position.set(c.x + c.nx * off, this.baseY(t) + (up ? -o.e : o.e), c.z + c.nz * off);
      t.g.rotation.set((up ? -1 : 1) * o.v * RAD, Math.atan2(c.nx, c.nz) + o.r * RAD * -t.sg, (up ? 1 : -1) * t.sg * o.t * RAD, "YXZ");
      if (t.n === 3 && t.jaw === "up") t.m.geometry = crownGeo("c", t.w, t.h, t.d, !!st.ground);
    }
    this.jaw.y = st.jaw ? st.jaw.y : 0; this.jaw.z = st.jaw ? st.jaw.z : 0; this.lo.position.set(0, -26 + this.jaw.y, 92 + this.jaw.z);
    this.gumShape("up"); this.gumShape("lo"); this.hardware();
  },
  frontAt(t, y) { return prof(PROF[t.kind].f, 1 - y / (t.h + ROOT)) * t.d; },
  slot(t, out = 1.7) { const hh = (t.jaw === "up" ? (this.opt.h || TARGET_H) : LOW_H)[t.n] ?? 4, v = new THREE.Vector3(0, (t.jaw === "up" ? 1 : -1) * hh, this.frontAt(t, hh) + out); t.g.updateMatrix(); return v.applyMatrix4(t.g.matrix); },
  hardware() {
    for (const p of [this.up, this.lo]) p.children.filter(x => x.userData.hw).forEach(x => { p.remove(x); x.geometry && x.userData.own && x.geometry.dispose(); }); this.dyn.clear();
    for (const k in this.teeth) { const t = this.teeth[k]; t.g.children.slice(1).forEach(x => t.g.remove(x)); }
    const o = this.opt; this.mLig.color.set(o.lig || "#ff5b4a");
    if (o.aligner) for (const k in this.teeth) { const t = this.teeth[k], m = new THREE.Mesh(t.m.geometry, this.mAl); m.scale.set(1.075, (t.jaw === "up" ? 1 : -1) * 1, 1.09); m.position.y = (t.jaw === "up" ? -1 : 1) * .35; m.renderOrder = 4; t.g.add(m); }
    if (o.att) for (const k of o.att) { const t = this.teeth[k], y = t.h * .5, m = new THREE.Mesh(rboxGeo(2.6, 3.4, 1.5, .4, 1), this.mTooth2 || (this.mTooth2 = new THREE.MeshStandardMaterial({ color: "#ffc53d", roughness: .3 }))); m.position.set(0, (t.jaw === "up" ? 1 : -1) * y, this.frontAt(t, y) + .5); t.g.add(m); }
    if (!o.brackets) return;
    for (const k in this.teeth) {
      const t = this.teeth[k]; if (o.off && o.off.includes(+k)) continue; const up = t.jaw === "up", hh = (up ? (o.h || TARGET_H) : LOW_H)[t.n], z = this.frontAt(t, hh), w = t.n > 5 ? 4.4 : t.n === 1 && up ? 3.5 : 3, g = new THREE.Group();
      const add = (geo, mat, x, y, zz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, zz); g.add(m); };
      add(rboxGeo(w, 3.3, .7, .3, 1), this.mMetal, 0, 0, .1); for (const s of [-1, 1]) add(rboxGeo(w * .95, 1.05, 1.5, .28, 1), this.mMetal, 0, s * 1.02, .95);
      if (t.n < 6) add(flat("lig", () => new THREE.TorusGeometry(1.42, .34, 7, 18)), this.mLig, 0, 0, 1.25);
      g.position.set(0, (up ? 1 : -1) * hh, z); g.rotation.x = (up ? -1 : 1) * .06; t.g.add(g);
    }
    for (const j of ["up", "lo"]) {
      const wire = o.wire && (o.wire[j] || o.wire); if (!wire) continue; const T = Object.values(this.teeth).filter(t => t.jaw === j).sort((a, b) => a.s - b.s).filter(t => !(o.off && o.off.includes(t.num))), pts = [], y = j === "up" ? 1 : -1;
      T.forEach((t, i) => { const p = this.slot(t); pts.push(p); const q = T[i + 1]; if (!q) return; if (wire === "mpd" && Math.min(t.n, q.n) >= 2 && t.sg === q.sg) {
        const b = this.slot(q), dir = b.clone().sub(p), len = dir.length(); dir.normalize(); const ms = t.sg > 0 ? -1 : 1, c = p.clone().lerp(b, .5), nrm = new THREE.Vector3(c.x, 0, c.z + 30).normalize().multiplyScalar(.55), P = (a, h2) => c.clone().addScaledVector(dir, a).add(new THREE.Vector3(0, y * h2, 0)).add(nrm); const g = .5, seq = [[-ms * -g, 0], [-ms * -g, 2.6], [ms * 3.2, 2.7], [ms * 3.4, 4], [-ms * g, 4.1], [-ms * g, 0]]; const ord = t.sg > 0 ? seq.map(([a, h2]) => [a, h2]) : [...seq].reverse(); ord.forEach(([a, h2]) => pts.push(P(clamp(a, -len * .55, len * .55), h2))); } });
      const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", wire === "mpd" ? .12 : .5), rect = wire !== "14", m = new THREE.Mesh(new THREE.TubeGeometry(curve, wire === "mpd" ? 460 : 150, rect ? .42 : .26, rect ? 4 : 8), wire === "mpd" ? this.mMetal : this.mNiti); m.userData.hw = m.userData.own = true; this[j].add(m);
    }
    if (o.el) { const V = n => { const t = this.teeth[n], p = this.slot(t, 2.4); return p; }, off = new THREE.Vector3(0, -26 + this.jaw.y + 26, 92 + this.jaw.z - 92); for (const nums of o.el) { const p = nums.map(n => { const v = V(n); if (n >= 30) v.add(off); return v; }), c = new THREE.CatmullRomCurve3(p, true, "catmullrom", .05), m = new THREE.Mesh(new THREE.TubeGeometry(c, 60, .42, 7, true), this.mEl); this.dyn.add(m); } }
  },
  mark(nums, color = "#ff5b4a") { for (const k in this.teeth) { const t = this.teeth[k]; if (!nums || !nums.includes(+k)) { t.m.material = this.mTooth; continue; } const m = this.mTooth.clone(); m.emissive = new THREE.Color(color); m.emissiveIntensity = .55; t.m.material = m; } },
  view(name) { const V = { front: [0, .04], right: [-1.25, .05], left: [1.25, .05], up: [0, -1.18], low: [0, 1.18], three: [-.6, .18] }[name]; this.goal = V; if (name === "up" || name === "low") this.openGoal = 1; else if (name !== "three") this.openGoal = 0; this.solo = name === "up" || name === "low" ? name : null; },
  resize(w, hh, pad) { this.pad = pad; this.w = w; this.hh = hh; this.cam.aspect = w / hh; const fw = w - pad.r, fh = hh - pad.b - pad.t; this.cam.setViewOffset(w, hh, pad.r / 2, (pad.b - pad.t) / 2, w, hh); this.dist = clamp(Math.max(66 / (fw / hh) / (2 * Math.tan(15 * RAD)), 46 / (fh / hh) / (2 * Math.tan(15 * RAD))) * 1.04 + 20, 92, 420); this.cam.updateProjectionMatrix(); },
  tick(dt) {
    if (this.goal) { const k = 1 - Math.exp(-dt * 7); this.yaw = lerp(this.yaw, this.goal[0], k); this.pitch = lerp(this.pitch, this.goal[1], k); if (Math.abs(this.yaw - this.goal[0]) + Math.abs(this.pitch - this.goal[1]) < .004) this.goal = null; }
    this.openT = lerp(this.openT, this.openGoal || 0, 1 - Math.exp(-dt * 7)); this.pivot.rotation.x = this.openT * .36; this.dyn.visible = this.openT < .05; this.up.visible = this.solo !== "low"; this.lo.visible = this.solo !== "up";
    const cx = 0, cy = this.solo ? 0 : -this.openT * 11, cz = lerp(-18, -25, Math.min(1, Math.abs(this.yaw))), cp = Math.cos(this.pitch); this.cam.position.set(cx + Math.sin(this.yaw) * cp * this.dist, cy + Math.sin(this.pitch) * this.dist, cz + Math.cos(this.yaw) * cp * this.dist); this.cam.lookAt(cx, cy, cz); this.head.position.copy(this.cam.position); this.head.position.x -= 30; this.head.position.y += 45; this.head.target.position.set(cx, cy, cz);
  },
  pick(x, y) { const r = new THREE.Raycaster(); this.cam.updateMatrixWorld(); r.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.hh * 2), this.cam); const hit = r.intersectObjects(Object.values(this.teeth).map(t => t.g), true)[0]; if (!hit) return null; let o = hit.object; while (o && !Object.values(this.teeth).some(t => t.g === o)) o = o.parent; const t = Object.values(this.teeth).find(q => q.g === o); return t ? t.num : null; },
};
// ---------- Состояния зубов Веры по визитам ----------
const VERA_START = { 11: { l: .7, r: 13, e: .7 }, 12: { l: -2, r: -15, e: -.3, m: .5 }, 13: { l: 1.8, e: -1.5, r: 10, m: .9 }, 14: { r: -6, m: .5 }, 15: { r: 14, l: -.4 }, 21: { r: -11, l: .2, e: 1 }, 22: { l: -1.4, r: 18, e: .3, m: .5 }, 23: { l: 1.3, e: -1, r: 8, m: .7 }, 25: { r: -9 }, 41: { l: -.9, r: 11, e: 1.7 }, 42: { l: .9, r: -15, e: 1.9, m: .4 }, 43: { l: .8, e: 1, r: 12, m: .5 }, 31: { l: .7, r: -13, e: 1.8 }, 32: { l: -1, r: 12, e: 1.7, m: .4 }, 33: { l: .7, e: .8, r: 10, m: .5 }, 34: { r: 8 }, 45: { r: -10, l: -.4 } };
const VERA_ST = [ // выравнивание, вертикаль фронта, сагитталь, ThP, экструзия боковых
  { a: 1, v: 1, j: 0, thp: 0, p: 0 }, { a: 1, v: 1, j: .72, thp: 1, p: 0 }, { a: .38, v: .8, j: .72, thp: 1, p: .08 }, { a: .05, v: .5, j: .78, thp: 1, p: .2 }, { a: 0, v: .06, j: 1, thp: 1, p: 1 }, { a: 0, v: 0, j: 1, thp: 1, p: 1 },
];
function VERA(stage, err) { // stage может быть дробным
  const i = clamp(Math.floor(stage), 0, VERA_ST.length - 1), k = Math.min(i + 1, VERA_ST.length - 1), f = clamp(stage - i, 0, 1), S = {}; for (const q in VERA_ST[0]) S[q] = lerp(VERA_ST[i][q], VERA_ST[k][q], f);
  const t = {}; for (let q = 1; q <= 4; q++) for (let n = 1; n <= 7; n++) { const id = q * 10 + n, s = VERA_START[id] || {}, o = { l: (s.l || 0) * S.a, r: (s.r || 0) * S.a, m: (s.m || 0) * S.a, t: 0, e: 0 }; const e = s.e || 0; o.e = e > 0 ? e * (n <= 3 ? S.v : S.a) : e * S.a; if (n >= 4) o.e += .85 * S.p * (n === 7 ? .85 : 1); if (err && q <= 2 && err[n]) o.e += err[n] * (1 - S.a); t[id] = o; }
  return { t, jaw: { y: -1.7 * S.thp, z: -4 * (1 - S.j) }, ground: Save.d.ground };
}
