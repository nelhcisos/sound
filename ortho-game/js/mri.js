"use strict";
// ---------- Рентген-кабинет: срез МРТ височно-нижнечелюстного сустава ----------
// Снимок рисуется кодом: это схема среза, а не фотография пациента. Перёд слева, как на снимках в лекции.
// Внутри координаты кондилографа: мм от центра мыщелка в покое, x вперёд, y вниз. Зеркало — при выводе.

// Яркость тканей по режимам, 0–255
const MR_SEQ = {
  T1: { n: "T1", cort: 9, marrow: 172, disc: 46, bil: 112, mus: 70, fat: 206, fluid: 30, edema: 74, scl: 40, brain: 112, air: 5, skin: 150 },
  PD: { n: "PD", cort: 9, marrow: 150, disc: 44, bil: 140, mus: 82, fat: 186, fluid: 170, edema: 128, scl: 38, brain: 128, air: 5, skin: 138 },
  T2: { n: "T2", cort: 7, marrow: 112, disc: 30, bil: 108, mus: 42, fat: 150, fluid: 250, edema: 176, scl: 26, brain: 100, air: 4, skin: 110 },
  FS: { n: "PD FatSat", cort: 9, marrow: 42, disc: 32, bil: 100, mus: 68, fat: 34, fluid: 252, edema: 224, scl: 18, brain: 122, air: 4, skin: 60 },
  CT: { n: "КЛКТ", cort: 236, marrow: 128, disc: 58, bil: 56, mus: 60, fat: 44, fluid: 58, edema: 128, scl: 226, brain: 58, air: 4, skin: 62 }, // та же анатомия глазами рентгена: кость белая, мягкие ткани сливаются
};
const G = (v, a) => { v = Math.round(clamp(v, 0, 255)); return a == null ? `rgb(${v},${v},${v})` : `rgba(${v},${v},${v},${a})`; };
const mrSmall = document.createElement("canvas"), mrCtx = mrSmall.getContext("2d", { willReadFrequently: true });
const HOUR = hr => -Math.PI / 2 + (12 - hr) * 30 * RAD; // час → угол, перёд в сторону +x

// p: { x — путь мыщелка вперёд, мм; hr — на каком часу задний полюс диска; seq; f: признаки }
function mrDisc(p) { // внутренний и наружный контуры диска
  const f = p.f || {}, y = track(p.x), off = clamp((11.2 - p.hr) / 2.2, 0, 1), fold = f.fold || 0, span = lerp(1.62, 1.2 - fold * .3, off), a0 = HOUR(p.hr), N = 26, A = [], B = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = a0 + (u - .14) * span, back = Math.exp(-(((u - .16) / .13) ** 2)), front = Math.exp(-(((u - .86) / .13) ** 2)), k = f.thin ? .6 : 1;
    const th = (.55 + (1.75 + fold * 1.1) * back + (1.15 + fold) * front) * k * (i && i < N ? 1 : .45), r0 = 4.6 + off * .5 + (u > .7 ? (u - .7) * off * 3 : 0);
    A.push([p.x + Math.cos(a) * r0, y + Math.sin(a) * r0]); B.push([p.x + Math.cos(a) * (r0 + th), y + Math.sin(a) * (r0 + th)]);
  }
  return { A, B, back: [(A[4][0] + B[4][0]) / 2, (A[4][1] + B[4][1]) / 2], front: B[N - 2], poly: [...A, ...[...B].reverse()] };
}
const MR_SURF = (() => { const s = []; for (let a = 208; a >= 96; a -= 7) s.push([Math.cos(a * RAD) * 7.7, -Math.sin(a * RAD) * 7.5]); for (let x = .6; x <= 12.500; x += .9) { const t = trackA(x), r = lerp(7.4, 7.0, Math.min(1, x / 8)); s.push([x + Math.sin(t) * r, track(x) - Math.cos(t) * r]); } const E = s[s.length - 1]; s.push([E[0] + 2, E[1] + .4], [E[0] + 4.4, E[1] - .5], [E[0] + 8, E[1] - 3.2], [E[0] + 16, E[1] - 5]); return s; })();
function condPath(c, P, k, x, y, f, g = 0) { // головка и шейка; g — припуск
  const fl = f.flat || 0, os = f.osteo || 0; c.save(); c.translate(...P(x, y)); c.rotate(.1 - x * .02); c.beginPath(); c.moveTo((-3.6 - g) * k, 32 * k);
  c.bezierCurveTo((-3 - g) * k, 14 * k, (-2.2 - g) * k, 7 * k, (-3.7 - g) * k, 3.2 * k); c.bezierCurveTo((-5 - g) * k, 1 * k, (-4.700 - g) * k, (-4.3 + fl * 1.4 - g) * k, (-.6) * k, (-4.55 + fl * 1.5 - g) * k); c.bezierCurveTo((2.8 + g) * k, (-4.6 + fl * 1.7 - g) * k, (4.5 + g) * k, (-2.6 + fl * .8 - g) * k, (4.3 + g) * k, (-.4) * k);
  if (os) { c.quadraticCurveTo((4.5 + os * 1.5 + g) * k, (-1 - g) * k, (4.6 + os * 2.4 + g * 2.4) * k, .5 * k); c.quadraticCurveTo((4.2 + os * 1.1 + g) * k, (2 + g) * k, (3 + g) * k, 4.4 * k); } else c.bezierCurveTo((4.2 + g) * k, 1.8 * k, (3.6 + g) * k, 2.600 * k, (3 + g) * k, 4 * k);
  c.bezierCurveTo((2.1 + g) * k, 7 * k, (3.2 + g) * k, 14 * k, (4.2 + g) * k, 32 * k); c.closePath(); c.restore();
}
// мягкость и зерно снимка, неравномерность катушки
function mrGrain(c, W, H, ox, oy, nz, seed) {
  const im = c.getImageData(0, 0, W, H), a = im.data, n = W * H, V = new Float32Array(n), U = new Float32Array(n); for (let i = 0; i < n; i++) V[i] = a[i * 4];
  for (let r = 0; r < 2; r++) { for (let i = 1; i < n - 1; i++) U[i] = (V[i - 1] + 2 * V[i] + V[i + 1]) / 4; for (let i = W; i < n - W; i++) V[i] = (U[i - W] + 2 * U[i] + U[i + W]) / 4; }
  let r = seed * 7919 % 2147483647, e0 = 0; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 - .5;
  for (let i = 0; i < n; i++) { e0 = e0 * .35 + rnd(); const q = Math.hypot((i % W - ox) / 150, ((i / W | 0) - oy) / 140), v = V[i] * (1.14 - q * q * .62) + e0 * nz * (.5 + V[i] / 260); a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = v; }
  c.putImageData(im, 0, 0);
}
function renderMR(p) { // рисует срез на маленьком холсте и возвращает его
  const W = 262, H = 232, S = MR_SEQ[p.seq || "PD"], f = p.f || {}, c = mrCtx, k = 6, ox = 84, oy = 84, P = (x, y) => [ox + x * k, oy + y * k], y = track(p.x), D = mrDisc(p);
  if (mrSmall.width !== W) { mrSmall.width = W; mrSmall.height = H; }
  const poly = pts => { c.beginPath(); pts.forEach((q, i) => c[i ? "lineTo" : "moveTo"](...P(...q))); c.closePath(); }, soft = pts => { c.beginPath(); const n = pts.length; for (let i = 0; i < n; i++) { const a = P(...pts[i]), b = P(...pts[(i + 1) % n]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? c.quadraticCurveTo(...a, ...m) : c.moveTo(...m); } const a = P(...pts[0]), b = P(...pts[1]); c.quadraticCurveTo(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.closePath(); }, line = (pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); pts.forEach((q, i) => c[i ? "lineTo" : "moveTo"](...P(...q))); c.stroke(); };
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = G(S.mus * .8 + S.fat * .2); c.fillRect(0, 0, W, H);
  // мышцы и жировые прослойки спереди, железа и ткани сзади
  c.fillStyle = G(S.mus); soft([[3, 5], [10, 5], [24, 7], [30, 6], [30, 16], [16, 15], [5, 10]]); c.fill(); soft([[5, 14], [30, 18], [30, 30], [4, 30]]); c.fill(); c.fillStyle = G(S.fat * .55 + S.mus * .45); soft([[-6, 6], [-3.500, 12], [-4, 30], [-20, 30], [-20, 11], [-12, 10]]); c.fill();
  for (let i = 0; i < 9; i++) line([[7 + i * 1.1, 6.6 + i * .9], [17, 7.5 + i * 1.15], [30, 7 + i * 1.3]], G(S.fat * (i % 3 ? .5 : .82), i % 3 ? .35 : .8), i % 3 ? 1 : 1.7);
  for (let i = 0; i < 7; i++) line([[-6 - i * 1.7, 10 + (i % 2)], [-6.500 - i * 1.6, 18], [-7 - i * 1.8, 30]], G(i % 2 ? S.mus : S.fat, .5), 1.6);
  // мозг и височная доля
  c.fillStyle = G(S.brain); c.fillRect(0, 0, W, P(0, -6)[1]); for (let i = 0; i < 7; i++) { c.strokeStyle = G(S.brain * (p.seq === "T2" ? 1.6 : .62), .8); c.lineWidth = 1.8; const x = -15 + i * 6.500; c.beginPath(); c.moveTo(...P(x, -18)); c.bezierCurveTo(...P(x + 4, -15), ...P(x - 2, -13), ...P(x + 2.500, -10.4)); c.stroke(); }
  // височная кость: крыша ямки тонкая, сзади воздушные ячейки, спереди бугорок с костным мозгом
  const top = [[-34, -9], [-13, -10.6], [-6, -9.6], [0, -9.1], [5, -9.4], [10, -8.8], [15, -7.5], [20, -9.4], [34, -12]]; c.fillStyle = G(S.cort); c.beginPath(); c.moveTo(...P(-34, 4)); c.lineTo(...P(-9.4, 4.6)); MR_SURF.forEach(q => c.lineTo(...P(...q))); [...top].reverse().forEach(q => c.lineTo(...P(...q))); c.closePath(); c.fill();
  c.fillStyle = G(S.marrow * .95); soft([[9.6, -5.8], [14, -6.4], [18.500, -7.6], [20.500, -4], [20, .4], [17.4, 2.6], [13.6, 1.4], [10.6, -2]]); c.fill(); for (let i = 0; i < 6; i++) line([[12 + i * 1.3, -5.500], [12.600 + i * 1.2, 1]], G(S.cort, .22), 1);
  for (const q of [[-17, -4, 1.7], [-20.500, -6.600, 1.5], [-14.4, -7, 1.2], [-15, -1, 1.3], [-20, -1.5, 1.4]]) { c.fillStyle = G(S.mus * .55); c.beginPath(); c.arc(...P(q[0], q[1]), q[2] * k * .6, 0, 7); c.fill(); }
  c.fillStyle = G(S.air); c.beginPath(); c.ellipse(...P(-14.600, 6.4), 3.4 * k, 4.3 * k, .25, 0, 7); c.fill(); c.strokeStyle = G(S.skin * .8); c.lineWidth = 2.4; c.stroke();
  // полость сустава: капсула, жир и биламинарная зона тянутся за диском
  c.save(); c.beginPath(); c.moveTo(...P(-9.4, 4.6)); MR_SURF.slice(0, -2).forEach(q => c.lineTo(...P(...q))); c.lineTo(...P(17.500, 8)); c.lineTo(...P(p.x + 4.500, y + 7)); c.lineTo(...P(p.x - 4, y + 8)); c.lineTo(...P(-8.500, 9)); c.closePath(); c.fillStyle = G(S.mus * 1.12); c.fill(); c.clip();
  const b0 = D.B[2], a0 = D.A[0], up = q => [lerp(-7.6, q[0], .45), Math.min(-7.2 + Math.max(0, p.x * .5), q[1] - .4)];
  c.fillStyle = G(S.bil); c.beginPath(); c.moveTo(...P(-10, 5)); c.quadraticCurveTo(...P(-9.4, -3), ...P(-6, -6.6)); c.quadraticCurveTo(...P(...up(b0)), ...P(...b0)); c.lineTo(...P(...a0)); c.quadraticCurveTo(...P(p.x - 3.6, y - 4.7), ...P(p.x - 5, y - .4)); c.quadraticCurveTo(...P(p.x - 5.400, y + 4), ...P(p.x - 3.4, y + 9)); c.lineTo(...P(-9, 10)); c.closePath(); c.fill();
  c.strokeStyle = G(S.cort, .55); c.lineWidth = 1.3; c.beginPath(); c.moveTo(...P(-8.200, -1)); c.quadraticCurveTo(...P(lerp(-6.6, p.x - 4, .4), -6 + p.x * .35), ...P(...b0)); c.moveTo(...P(-7.4, 4)); c.quadraticCurveTo(...P(p.x - 5.600, y - 3.2), ...P(...a0)); c.stroke();
  if (f.fluid) { // выпот: верхний этаж и передний карман
    c.strokeStyle = G(S.fluid); c.lineCap = "round"; c.lineWidth = (.35 + f.fluid * .75) * k; c.beginPath(); D.B.slice(5, 24).forEach((q, i) => { const a = Math.atan2(q[1] - y, q[0] - p.x), r = Math.hypot(q[0] - p.x, q[1] - y) + .35 + f.fluid * .3; c[i ? "lineTo" : "moveTo"](...P(p.x + Math.cos(a) * r, y + Math.sin(a) * r)); }); c.stroke();
    c.fillStyle = G(S.fluid); c.beginPath(); c.ellipse(...P(D.front[0] + 1.3, D.front[1] + .4), (.8 + f.fluid * 1.1) * k, (1 + f.fluid * 1.2) * k, -.5, 0, 7); c.fill();
  }
  c.restore();
  // латеральная крыловидная мышца тянется к диску и шейке
  c.fillStyle = G(S.mus * 1.02); c.beginPath(); c.moveTo(...P(...D.front)); c.bezierCurveTo(...P(D.front[0] + 3, D.front[1] + 1.5), ...P(p.x + 13, y * .6 + 5), ...P(30, 7)); c.lineTo(...P(30, 14)); c.bezierCurveTo(...P(p.x + 13, 13), ...P(p.x + 7, y + 9), ...P(p.x + 2.8, y + 5)); c.lineTo(...P(...D.A[24])); c.closePath(); c.fill(); for (let i = 0; i < 4; i++) line([[p.x + 5 + i * .6, y + 3.4 + i], [p.x + 11, y * .7 + 5.6 + i * 1.3], [28, 8.4 + i * 1.4]], G(S.fat, .22), 1.1);
  // мыщелок: кортикал и костный мозг
  c.fillStyle = G(S.cort); condPath(c, P, k, p.x, y, f, .12); c.fill(); c.save(); condPath(c, P, k, p.x, y, f, -.62); c.clip(); c.fillStyle = G(S.marrow); c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) line([[p.x - 3.6 + i * .9, y - 4], [p.x - 2.200 + i * .6, y + 6], [p.x - 3 + i * .8, y + 20]], G(S.cort, .12), 1);
  if (f.edema) { const q = P(p.x, y - 1.6), g = c.createRadialGradient(...q, 1, ...q, 5.6 * k); g.addColorStop(0, G(S.edema)); g.addColorStop(.55, G(S.edema, .95)); g.addColorStop(1, G(S.edema, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (f.scl) { const q = P(p.x + .5, y - 3.2 + (f.flat || 0)); c.fillStyle = G(S.scl, .92); c.beginPath(); c.ellipse(q[0], q[1], 3.8 * k, 1.9 * k, -.05, 0, 7); c.fill(); }
  c.restore();
  if (f.erosion) { c.fillStyle = G(S.bil); for (const q of [[-1.700, -4.2], [1.400, -4.1]]) { c.beginPath(); c.arc(...P(p.x + q[0], y + q[1] + (f.flat || 0) * 1.5), .8 * k, 0, 7); c.fill(); } }
  if (f.cyst) { c.fillStyle = G(S.fluid); c.beginPath(); c.arc(...P(p.x + .8, y - 1.500), 1.05 * k, 0, 7); c.fill(); }
  // диск
  c.fillStyle = G(S.disc); poly(D.poly); c.fill();
  if (f.perf) { const q = [(D.A[0][0] + D.B[0][0]) / 2, (D.A[0][1] + D.B[0][1]) / 2]; line([[q[0] - 1.6, q[1] - 1.7], [q[0] - .9, q[1] + 1.4]], G(S.fluid), .9 * k); }
  mrGrain(c, W, H, ox, oy, p.noise ?? (p.seq === "FS" ? 30 : p.seq === "T2" ? 24 : 20), p.seed || 3); mrSmall.geo = { P, k, W, H, D, y }; return mrSmall;
}
// вписать срез в прямоугольник зеркально (перёд слева); вернуть перевод координат
function drawMR(c, x, y, w, hh, p, o = {}) {
  const im = renderMR(p), g = im.geo, z = Math.max(w / 208, hh / 172) * (o.zoom || 1), sw = w / z, sh = hh / z, q0 = g.P((o.mx ?? 2.5) + p.x * .72, (o.my ?? -1.6) + g.y * .62), sx = clamp(q0[0] - sw / 2, 2, im.width - sw - 2), sy = clamp(q0[1] - sh / 2, 2, im.height - sh - 2);
  c.save(); rrect(c, x, y, w, hh, o.r ?? 0); c.clip(); c.fillStyle = "#000"; c.fillRect(x, y, w, hh); c.save(); c.translate(x * 2 + w, 0); c.scale(-1, 1); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(im, sx, sy, sw, sh, x, y, w, hh); c.restore();
  const T = (mx, my) => { const q = g.P(mx, my); return [x + w - (q[0] - sx) * z, y + (q[1] - sy) * z]; }, stroke = (pts, col, cl) => { c.beginPath(); pts.forEach((q, i) => c[i ? "lineTo" : "moveTo"](...T(...q))); if (cl) c.closePath(); c.strokeStyle = col; c.lineWidth = 3; c.lineJoin = "round"; c.stroke(); };
  if (o.lines) { stroke(MR_SURF.slice(0, -1), "#ffd36b"); c.save(); c.translate(x + w + sx * z, y - sy * z); c.scale(-z, z); condPath(c, g.P, g.k, p.x, g.y, p.f || {}, 0); c.restore(); c.strokeStyle = "#5fd3ff"; c.lineWidth = 3; c.stroke(); stroke(g.D.poly, "#ff7a6b", 1); }
  c.restore(); return { T, k: g.k * z, D: g.D, y: g.y };
}

// прицельные срезы для планирования: аксиальный (перёд сверху) и фронтальный
const MR_AX = 21, MR_RAM = 17; // наклон длинной оси головки и наклон ветви, градусы
function mrScout(kind) {
  const W = 260, H = 230, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d", { willReadFrequently: true }), S = MR_SEQ.T1, E = (x, y, a, b, r, v) => { c.fillStyle = G(v); c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); }; c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
  if (kind === "ax") {
    E(130, 118, 104, 112, 0, 190); E(130, 118, 98, 106, 0, 84); E(130, 22, 16, 20, 0, 150); E(130, 172, 60, 48, 0, 16); E(130, 174, 54, 42, 0, 112); E(130, 160, 20, 13, 0, 126);
    for (const s of [-1, 1]) { const X = x => 130 + s * x; E(X(38), 66, 24, 20, s * .2, 8); E(X(30), 96, 7, 20, s * .1, 150); E(X(52), 98, 17, 9, s * .75, 66); E(X(74), 76, 9, 24, s * -.25, 62); E(X(86), 92, 4, 26, s * -.1, 176); E(X(88), 132, 14, 7, s * -.1, 4); E(X(74), 146, 20, 13, s * .3, 22); for (let i = 0; i < 5; i++) E(X(62 + i * 6), 142 + (i % 2) * 7, 2.6, 2.4, 0, 60);
      const a = s * -MR_AX * RAD; E(X(68), 114, 21, 12, a, 118); E(X(68), 114, 17.500, 8.6, a, 9); E(X(68), 114, 14.5, 6, a, 176); }
    E(130, 104, 13, 9, 0, 4); for (let i = 0; i < 6; i++) { c.strokeStyle = G(70, .7); c.lineWidth = 1.6; c.beginPath(); c.moveTo(130, 134); c.lineTo(130, 212); c.stroke(); }
  } else {
    c.fillStyle = G(78); c.fillRect(0, 0, W, H); c.fillStyle = G(112); c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 62); c.bezierCurveTo(190, 48, 160, 44, 128, 50); c.bezierCurveTo(90, 58, 50, 46, 34, 0); c.fill(); for (let i = 0; i < 6; i++) { c.strokeStyle = G(70, .8); c.lineWidth = 2; c.beginPath(); c.moveTo(70 + i * 34, 0); c.quadraticCurveTo(80 + i * 34, 20, 66 + i * 34, 38); c.stroke(); }
    c.fillStyle = G(9); c.beginPath(); c.moveTo(30, 0); c.bezierCurveTo(52, 50, 92, 60, 128, 51); c.bezierCurveTo(162, 44, 200, 48, W, 63); c.lineTo(W, 78); c.bezierCurveTo(200, 74, 186, 84, 174, 78); c.bezierCurveTo(150, 60, 108, 60, 84, 80); c.bezierCurveTo(66, 88, 44, 74, 22, 40); c.lineTo(16, 0); c.fill(); E(20, 110, 12, 130, .08, 196); E(8, 110, 10, 130, .08, 0);
    c.save(); c.translate(128, 92); c.fillStyle = G(128); c.beginPath(); c.ellipse(0, -2, 46, 22, 0, 0, 7); c.fill(); const t = Math.tan(MR_RAM * RAD); for (const [g, v] of [[0, 9], [-5, 172]]) { c.fillStyle = G(v); c.beginPath(); c.moveTo(-34 - g, 2); c.bezierCurveTo(-36 - g, -16 - g, 34 + g, -18 - g, 35 + g, 2); c.bezierCurveTo(33 + g, 16, 14 + g, 18, 12 + g + 30 * t, 44); c.lineTo(11 + g + 150 * t, 150); c.lineTo(-11 - g + 150 * t, 150); c.lineTo(-10 - g + 40 * t, 44); c.bezierCurveTo(-12 - g, 18, -33 - g, 16, -34 - g, 2); c.fill(); } c.fillStyle = G(34); c.beginPath(); c.moveTo(-30, -13); c.bezierCurveTo(-10, -24, 14, -24, 32, -13); c.bezierCurveTo(14, -17, -10, -17, -30, -13); c.fill(); c.restore();
    E(64, 160, 26, 58, .12, 66); E(214, 134, 34, 26, -.3, 62); E(220, 190, 22, 40, -.4, 70); for (let i = 0; i < 6; i++) { c.strokeStyle = G(170, .4); c.lineWidth = 1.6; c.beginPath(); c.moveTo(46 + i * 7, 112); c.lineTo(52 + i * 6, 214); c.stroke(); }
  }
  mrGrain(c, W, H, 130, 110, 17, kind === "ax" ? 5 : 9); return cv;
}
