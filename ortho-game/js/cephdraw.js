"use strict";
// ---------- ТРГ: анатомия строится от костных точек (мм, x вперёд, y вниз, FH горизонтально) ----------
const FACE_K = 7; // наклон SN к FH, °
function cephLandmarks({ SNA = 82, SNB = 80, MP = 25, LF = .55, PP = 0, OB = 2.5 } = {}) {
  const dir = a => [-Math.cos(a * RAD), Math.sin(a * RAD)];
  const S = [14, -20], N = [14 + 69 * Math.cos(FACE_K * RAD), -20 - 69 * Math.sin(FACE_K * RAD)];
  const da = dir(SNA + FACE_K), A = [N[0] + 57 * da[0], N[1] + 57 * da[1]];
  const ANS = [A[0] + 5.5, A[1] - 5], PNS = [ANS[0] - 53 * Math.cos(PP * RAD), ANS[1] - 53 * Math.sin(PP * RAD)];
  const up = ANS[1] - N[1], MeY = ANS[1] + up * LF / (1 - LF);
  const db = dir(SNB + FACE_K), t = (MeY - 20 - N[1]) / db[1], B = [N[0] + t * db[0], N[1] + t * db[1]];
  const Me = [B[0] - 6, MeY], Go = [5, 0]; Go[1] = Me[1] - (Me[0] - 5) * Math.tan(MP * RAD);
  const Pog = [B[0] + 2.6, MeY - 9.5];
  const U1 = [A[0] + 3.2, ANS[1] + 27.5 - (0.55 - LF) * 60]; const L1 = [Math.min(B[0] + 5, U1[0] + 3), U1[1] - OB];
  return { S, N, Po: [0, 0], Or: [77, 0], ANS, PNS, A, B, Me, Go, Pog, U1, L1, OB };
}
const vec = (a, b) => [b[0] - a[0], b[1] - a[1]];
const angBetween = (u, v) => Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)), -1, 1)) * DEG;
function cephMeasure(p) {
  const fh = vec(p.Or, p.Po), L = Math.hypot(...fh), ux = [fh[0] / L, fh[1] / L], dn = [-ux[1], ux[0]].map(v => v * (ux[0] < 0 ? -1 : 1)); // вниз от FH
  const proj = q => q[0] * dn[0] + q[1] * dn[1];
  const SNA = angBetween(vec(p.N, p.S), vec(p.N, p.A)), SNB = angBetween(vec(p.N, p.S), vec(p.N, p.B));
  const MP = angBetween(fh, vec(p.Me, p.Go));
  const pp = vec(p.ANS, p.PNS), cross = fh[0] * pp[1] - fh[1] * pp[0], PPa = angBetween(fh, pp) * (cross < 0 ? 1 : -1) * -1; // + если нёбная плоскость опущена спереди
  const ppFH = -PPa;
  const ODI = angBetween(vec(p.B, p.A), vec(p.Me, p.Go)) + ppFH, APDI = angBetween(vec(p.A, p.B), pp);
  const LF = (proj(p.Me) - proj(p.ANS)) / (proj(p.Me) - proj(p.N)) * 100;
  return { SNA, SNB, ANB: SNA - SNB, MP, LF, ODI, APDI };
}
const CEPH_BOX = { x: -92, y: -112, w: 214, h: 236 };
function drawCeph(c, L, seed = 1) { // рисует в мм; холст уже смасштабирован
  const B = CEPH_BOX, P = f => { const p = new Path2D(); f(p); return p; };
  let bg = c.createRadialGradient(15, 0, 20, 15, 0, 160); bg.addColorStop(0, "#0d141d"); bg.addColorStop(1, "#04070b");
  c.fillStyle = bg; c.fillRect(B.x, B.y, B.w, B.h);
  c.save(); c.lineJoin = c.lineCap = "round"; c.globalCompositeOperation = "lighter";
  const line = (p, w, a, col = "205,222,238") => { for (const [k, q] of [[3.4, .1], [2, .2], [1, .75]]) { c.strokeStyle = `rgba(${col},${a * q})`; c.lineWidth = w * k; c.stroke(p); } };
  const fill = (p, a, col = "170,192,214") => { c.fillStyle = `rgba(${col},${a})`; c.fill(p); };
  const { S, N, ANS, PNS, A, B: b, Me, Go, Pog, U1, L1, Or } = L;
  // мягкие ткани
  const soft = P(p => spline(p, [[N[0] - 8, N[1] - 52], [N[0] + 6, N[1] - 28], [N[0] + 9, N[1] - 8], [N[0] + 6.500, N[1] + 5], [N[0] + 17, N[1] + 26], [ANS[0] + 25, ANS[1] - 10], [ANS[0] + 22, ANS[1] - 1], [ANS[0] + 9.500, ANS[1] + 3],
    [A[0] + 14, A[1] + 7], [U1[0] + 13.500, U1[1] - 8], [U1[0] + 7.500, U1[1] - 1.500], [L1[0] + 13.500, U1[1] + 4], [b[0] + 13, b[1] - 6], [b[0] + 10.500, b[1] + 1], [Pog[0] + 11.500, Pog[1] - 1], [Me[0] + 9, Me[1] + 8], [Me[0] - 14, Me[1] + 12], [20, Me[1] + 14], [16, 130], [-60, 130], [-56, 70], [-82, 25], [-90, -25], [-74, -76], [-28, -106], [30, -103]], true));
  fill(soft, .085); line(soft, .5, .28);
  // свод черепа
  const vault = [[N[0] - 1, N[1] - 1], [N[0] + 2, N[1] - 14], [N[0] - 5, N[1] - 42], [48, -89], [5, -101], [-42, -92], [-76, -58], [-83, -18], [-70, 14], [-42, 30], [-20, 24], [-9, 19]];
  const inner = [[N[0] - 9, N[1] - 6], [N[0] - 7, N[1] - 16], [N[0] - 12, N[1] - 40], [43, -83], [4, -94], [-39, -86], [-70, -54], [-77, -18], [-65, 9], [-40, 23], [-20, 18]];
  fill(P(p => spline(p, [...vault, S], true)), .075);
  line(P(p => spline(p, vault)), 1.1, .62); line(P(p => spline(p, inner)), .8, .46);
  c.strokeStyle = "rgba(200,220,238,.055)"; c.lineWidth = 5.2; c.stroke(P(p => spline(p, vault.map((q, i) => i < inner.length ? [(q[0] + inner[i][0]) / 2, (q[1] + inner[i][1]) / 2] : q))));
  // основание черепа и турецкое седло: S — центр чаши
  line(P(p => spline(p, [[N[0] - 9, N[1] - 6], [N[0] - 26, N[1] + 5], [S[0] + 26, S[1] - 8], [S[0] + 12, S[1] - 7.500], [S[0] + 6.500, S[1] - 6], [S[0] + 5.500, S[1] + 1], [S[0] + 2, S[1] + 5.300], [S[0] - 3, S[1] + 4.800], [S[0] - 5.600, S[1]], [S[0] - 6.500, S[1] - 6.500], [S[0] - 9, S[1] - 5], [S[0] - 13, S[1] + 8], [S[0] - 21, S[1] + 30], [-9, 19]])), 1.15, .95);
  fill(P(p => spline(p, [[S[0] + 8, S[1] + 3], [S[0] + 24, S[1] - 2], [S[0] + 27, S[1] + 12], [S[0] + 12, S[1] + 16], [S[0] + 2, S[1] + 10]], true)), .05);
  line(P(p => spline(p, [[S[0] + 28, S[1] - 6], [S[0] + 25, S[1] + 6], [S[0] + 19, S[1] + 20], [PNS[0] - 1, PNS[1] - 14]])), .8, .42);
  // лоб, носовая кость: N — шов
  line(P(p => spline(p, [[N[0] - 14, N[1] - 1], [N[0] - 10, N[1] - 12], [N[0] - 5, N[1] - 13], [N[0] - 3, N[1] - 4]])), .7, .4);
  line(P(p => { p.moveTo(N[0] + .6, N[1] + 1); spline(p, [[N[0] + .6, N[1] + 1], [N[0] + 4, N[1] + 9], [N[0] + 11, N[1] + 22]]); }), 1.3, .85);
  line(P(p => spline(p, [[N[0] - 3, N[1] + 3], [N[0] + 1, N[1] + 14], [N[0] + 11, N[1] + 22]])), .7, .5);
  // глазница: Or — нижняя точка края
  line(P(p => spline(p, [[Or[0] - 9, -31], [Or[0] - 14, -20], [Or[0] - 12, -7], [Or[0] - 6, -1.300], [Or[0], 0], [Or[0] + 5, -2.200], [Or[0] + 7, -7]])), 1.15, .82);
  line(P(p => spline(p, [[Or[0] - 6, -.5], [Or[0] - 13, 8], [Or[0] - 21, 11], [Or[0] - 27, 3], [Or[0] - 28, -14]])), .9, .45);
  // слуховой проход: Po — верхняя точка
  c.save(); c.globalCompositeOperation = "source-over"; const ear = P(p => p.ellipse(0, 5, 4.4, 5, 0, 0, 7)); c.fillStyle = "rgba(4,7,11,.75)"; c.fill(ear); c.restore(); line(ear, .95, .85);
  fill(P(p => spline(p, [[-22, -6], [-8, -9], [6, -7], [10, 0], [2, 14], [-12, 17], [-24, 8]], true)), .11);
  line(P(p => spline(p, [[5, -1], [9, -7], [15, -8.500], [21, -4], [25, .5], [33, -3], [46, -5]])), 1, .62);
  // крыловидно-верхнечелюстная щель, верхняя челюсть
  line(P(p => spline(p, [[PNS[0] - 1, PNS[1] - 3], [PNS[0] - 4, PNS[1] - 14], [PNS[0] - 1, PNS[1] - 23], [PNS[0] + 3, PNS[1] - 19], [PNS[0] + 2, PNS[1] - 9]], true)), .75, .55);
  const pal = P(p => spline(p, [ANS, [ANS[0] - 12, lerp(ANS[1], PNS[1], .23) - .6], [lerp(ANS[0], PNS[0], .6), lerp(ANS[1], PNS[1], .6) - .8], PNS, [PNS[0] + 14, PNS[1] + 3.200], [ANS[0] - 20, ANS[1] + 5], [ANS[0] - 14, ANS[1] + 9], [U1[0] - 9, U1[1] - 15]]));
  fill(pal, .1); line(pal, 1, .8);
  line(P(p => spline(p, [ANS, [ANS[0] - 3.300, ANS[1] + 1.600], A, [A[0] + .9, A[1] + 6], [U1[0] - 1, U1[1] - 10.500]])), 1.15, .98);
  line(P(p => spline(p, [[ANS[0] - 1, ANS[1] - .8], [ANS[0] - 6, ANS[1] - 5], [ANS[0] - 5, ANS[1] - 14], [N[0] + 3, N[1] + 32]])), .7, .36);
  // нижняя челюсть
  const mx = Me[0], man = [[17, -3], [13, -5.500], [8.500, -2.500], [8, 4], [8.500, 13], [7, 30], [5, Go[1] - 13], Go, [Go[0] + 9, lerp(Go[1], Me[1], .15) + 1.200], [lerp(Go[0], mx, .45), lerp(Go[1], Me[1], .45) - 1], [lerp(Go[0], mx, .8), lerp(Go[1], Me[1], .8) + .5], Me, [Pog[0] - 1.800, Me[1] - 3.500], Pog, b, [b[0] + 1, b[1] - 7], [L1[0] - 1.500, L1[1] + 9.500]];
  const occ = x => U1[1] - L.OB / 2 - (U1[0] - x) * .125 - 1;
  const alv = [[L1[0] - 1.500, L1[1] + 9.500], [L1[0] - 9, occ(L1[0] - 9) + 8.500], [60, occ(60) + 8], [38, occ(38) + 8], [30, occ(30) + 2], [31, 24], [33, 11], [30, 6], [25, 13], [20, 10], [17, -3]];
  fill(P(p => spline(p, [...man, ...alv.slice(1, -1)], true)), .13);
  line(P(p => spline(p, man)), 1.3, .98); line(P(p => spline(p, alv)), .8, .5);
  line(P(p => spline(p, [[Pog[0] - 9, Me[1] - 3.500], [b[0] - 8, b[1] + 5], [b[0] - 7, b[1] - 8], [L1[0] - 8, L1[1] + 10]])), .75, .45);
  line(P(p => spline(p, [[14, 40], [28, Go[1] - 8], [mx - 22, Me[1] - 13], [b[0] - 6, b[1] + 6]])), 1.8, .1);
  // зубы
  const tooth = (tip, ax, len, w, a) => { // ax — угол оси к вертикали, len со знаком (+ корень вверх)
    const s = Math.sign(len), l = Math.abs(len), u = [Math.sin(ax * RAD), -Math.cos(ax * RAD) * s], v = [u[1], -u[0]], q = (k, m) => [tip[0] + u[0] * l * k + v[0] * w * m, tip[1] + u[1] * l * k + v[1] * w * m];
    const p = P(x => spline(x, [q(0, 0), q(.12, .34), q(.32, .5), q(.5, .4), q(1, .06), q(1, -.06), q(.5, -.4), q(.32, -.5), q(.12, -.34)], true));
    fill(p, .34 * a, "225,235,245"); line(p, .6, .62 * a); };
  tooth(U1, -20, 24, 7, 1); tooth([U1[0] - 1.500, U1[1] - .8], -17, 23, 6.500, .5);
  tooth(L1, -24, -21, 5.600, .95);
  const molar = (x, w, s, k) => { const y = occ(x), rt = s * 12.5; const p = P(q => spline(q, [[x - w * .46, y - s * .3], [x - w * .2, y + s * .5], [x, y - s * .2], [x + w * .24, y + s * .5], [x + w * .47, y - s * .3], [x + w * .5, y - s * 4.500], [x + w * .36, y - s * 8], [x + w * .24, y - s * 8 - rt], [x + w * .04, y - s * 10], [x - w * .24, y - s * 8 - rt], [x - w * .38, y - s * 8], [x - w * .5, y - s * 4.500]], true)); fill(p, .3 * k, "225,235,245"); line(p, .55, .5 * k); };
  [[U1[0] - 14, 7], [U1[0] - 21.500, 7], [U1[0] - 30, 10], [U1[0] - 40, 9.500]].forEach(([x, w]) => molar(x, w, 1, .95));
  [[L1[0] - 9, 7], [L1[0] - 16.500, 7.200], [L1[0] - 26, 11], [L1[0] - 37, 10.500]].forEach(([x, w]) => molar(x, w, -1, .9));
  // позвонки и подъязычная кость
  const vt = (x, y, w, hh, r) => { c.save(); c.translate(x, y); c.rotate(r); const p = P(q => spline(q, [[-w / 2, -hh / 2], [0, -hh * .42], [w / 2, -hh / 2], [w * .45, 0], [w / 2, hh / 2], [0, hh * .42], [-w / 2, hh / 2], [-w * .45, 0]], true)); fill(p, .16); line(p, .8, .5); c.restore(); };
  fill(P(p => spline(p, [[-20, 28], [-15, 30], [-13, 50], [-14, 62], [-27, 62], [-25, 46]], true)), .15); line(P(p => spline(p, [[-20, 28], [-15, 30], [-13, 50], [-14, 62], [-27, 62], [-25, 46]], true)), .8, .5);
  vt(-13, 38, 8, 9, .2); vt(-22, 74, 17, 13, -.05); vt(-24, 91, 17.5, 13, -.08); vt(-26, 108, 18, 13, -.1);
  line(P(p => spline(p, [[24, Me[1] + 3], [32, Me[1] + 1], [38, Me[1] + 4]])), 2, .32);
  c.restore();
  // зерно и край
  let s = seed * 9301 + 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${rnd() > .5 ? "255,255,255" : "0,0,0"},${rnd() * .07})`; c.fillRect(B.x + rnd() * B.w, B.y + rnd() * B.h, .7, .7); }
  c.strokeStyle = c.fillStyle = "rgba(220,235,250,.75)"; c.lineWidth = .8;
  c.beginPath(); c.moveTo(B.x + 9, 68); c.lineTo(B.x + 9, 108); for (let i = 0; i < 5; i++) { c.moveTo(B.x + 9, 68 + i * 10); c.lineTo(B.x + 13, 68 + i * 10); } c.stroke();
  c.font = "600 7px Onest, sans-serif"; c.textAlign = "left"; c.fillText("40 мм", B.x + 7, 117); c.fillText("R", B.x + B.w - 14, B.y + 14);
}
