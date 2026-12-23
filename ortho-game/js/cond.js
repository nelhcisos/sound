"use strict";
// ---------- Кондилограф: порядок записи → шарнирная ось → кривая → лечебное положение ----------
const track = x => 15 * (1 - Math.exp(-x / 9)), trackA = x => Math.atan2(15 / 9 * Math.exp(-x / 9), 1);
function condCurve(kind) { // мм от RP: x вперёд, y вниз
  const open = [], close = [], push = (a, x, y) => a.push([x, y]), sm = t => t * t * (3 - 2 * t); let mark = {};
  const run = (a, x0, x1, f, n = 60) => { for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); push(a, x, f(x)); } };
  if (kind === "norm") { run(open, 0, 11, x => track(x) - .35 * Math.sin(x / 11 * Math.PI * 2)); push(open, 11.3, track(11) + .5); run(close, 11.2, .0, x => track(x) + .35 * Math.sin(x / 11 * Math.PI * 2)); push(close, -.15, -.1); }
  if (kind === "change") { const f = x => track(x) - 1.35 * Math.exp(-(((x - 1.4) / 1.2) ** 2)) * sm(clamp(x / .8, 0, 1)); run(open, 0, 11.5, f, 90); run(close, 11.5, 0, x => f(x) + .3 * Math.sin(x / 11.5 * Math.PI), 90); mark = { thp: [2, 3.3] }; }
  if (kind === "recip") { const f = x => track(x) - 1.75 * Math.sin(clamp(x / 6.6, 0, 1) * Math.PI * .86) ** .8; run(open, 0, 5.4, f, 50); run(open, 5.5, 6, x => lerp(f(5.4), track(6.1) + .75, sm((x - 5.4) / .65)), 8); run(open, 6.1, 11.5, x => track(x) + .75 * (1 - (x - 6.1) / 6), 30); run(close, 11.5, 1.55, x => track(x) - .5 * Math.sin(clamp((x - 5) / 6.5, 0, 1) * Math.PI), 70); run(close, 1.5, 1.05, x => lerp(track(1.55), f(1), sm((1.55 - x) / .5)), 8); run(close, 1, 0, f, 10); mark = { openX: 5.5, closeX: 1.55, thp: [1.6, 2.5] }; }
  if (kind === "lock") { run(open, 0, 2.6, x => x * .85 + .25 * Math.sin(x * 4), 30); run(close, 2.6, 0, x => x * .7 + .2 * Math.sin(x * 5), 30); }
  if (kind === "over") { run(open, 0, 14.5, x => track(x) - .3 * Math.sin(x / 7), 70); for (let i = 0; i <= 14; i++) { const a = i / 14 * 4.2; push(open, 14.5 + .9 * Math.sin(a), track(14.5) - .75 * (1 - Math.cos(a)) - .3 * Math.sin(2)); } const e = open[open.length - 1]; run(close, e[0], 0, x => track(x) + .5 * Math.sin(x / 14.5 * Math.PI), 70); }
  return { open, close, ...mark };
}
const COND_KINDS = {
  norm: { n: "Норма", e: "Плавная вогнутая кривая, путь туда и обратно пересекаются примерно посередине, ход не меньше 10 мм.", ch: "L12" },
  change: { n: "Changing character", e: "В первые миллиметры кривая выпуклая, потом вогнутая. ThP ставят около точки перегиба, на 2–3 мм впереди.", ch: "L15" },
  recip: { n: "Реципрокный щелчок", e: "Пути образуют восьмёрку. Щелчок закрывания ближе к RP. ThP — сразу перед щелчком закрывания.", ch: "L16" },
  lock: { n: "Острый закрытый замок", e: "Мыщелок топчется возле RP: скольжения почти нет, открывание только вращением.", ch: "L16" },
  over: { n: "Чрезмерное вращение", e: "Ход больше обычного, у максимального открывания лишний доворот. Сустав разболтан.", ch: "L12" },
};
const at = (p, u) => { const i = clamp(u, 0, 1) * (p.length - 1), a = Math.floor(i), b = Math.min(p.length - 1, a + 1); return [lerp(p[a][0], p[b][0], i - a), lerp(p[a][1], p[b][1], i - a)]; };
// сустав в разрезе: ямка, бугорок, диск, мыщелок. on: 1 — диск на мыщелке, 0 — соскочил вперёд
function drawJoint(c, w, hh, pos, on, o = {}) {
  const k = Math.min(w / 33, hh / 25), ox = w * .38, oy = hh * .46, X = x => ox + x * k, Y = y => oy + y * k;
  c.fillStyle = o.bg || "#ffd9c9"; c.fillRect(0, 0, w, hh);
  const surf = []; for (let a = 200; a >= 100; a -= 10) surf.push([Math.cos(a * RAD) * 7.6, -Math.sin(a * RAD) * 7.6]); for (let x = 0; x <= 13; x += 1) { const t = trackA(x); surf.push([x + Math.sin(t) * 7.4, track(x) - Math.cos(t) * 7.4]); } const E = surf[surf.length - 1]; surf.push([E[0] + 2.2, E[1] + .5], [E[0] + 5, E[1] - .8], [E[0] + 9, E[1] - 3.5]);
  c.fillStyle = "#fff3d9"; c.strokeStyle = "#e0b98a"; c.lineWidth = Math.max(2, k * .55); c.beginPath(); c.moveTo(X(-60), Y(-60)); c.lineTo(X(-60), Y(4)); c.lineTo(X(-11), Y(5)); spline2(c, surf.map(p => [X(p[0]), Y(p[1])])); c.lineTo(X(60), Y(E[1] - 4)); c.lineTo(X(60), Y(-60)); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#33406b"; c.beginPath(); c.ellipse(X(-13.500), Y(3), 2.6 * k, 3.2 * k, .2, 0, 7); c.fill();
  const [x, y] = pos, t = trackA(Math.max(0, x)), ang = lerp(-Math.PI / 2 + t + 1.02, -Math.PI / 2 + t + .06, on); // направление центра диска
  // мыщелок
  c.save(); c.translate(X(x), Y(y)); c.rotate(-.06 - (o.rot || 0)); c.fillStyle = "#fffaf0"; c.strokeStyle = "#d9a877"; c.beginPath(); c.moveTo(-3.2 * k, 14 * k + 40); c.bezierCurveTo(-3 * k, 7 * k, -5.6 * k, 4 * k, -5 * k, -.5 * k); c.bezierCurveTo(-4.5 * k, -5.4 * k, 4.5 * k, -5.4 * k, 4.9 * k, -.6 * k); c.bezierCurveTo(5.1 * k, 3.2 * k, 3.4 * k, 6 * k, 5.2 * k, 14 * k + 40); c.closePath(); c.fill(); c.stroke(); c.restore();
  // диск
  const N = 22, o1 = [], i1 = []; for (let i = 0; i <= N; i++) { const f = i / N - .5, a = ang + f * lerp(1.45, 1.9, on), th = .55 + 1.7 * Math.exp(-(((f + .36) / .16) ** 2)) + 1.15 * Math.exp(-(((f - .38) / .15) ** 2)), r0 = 4.95 + (1 - on) * .5; i1.push([X(x + Math.cos(a) * r0), Y(y + Math.sin(a) * r0 * .95)]); o1.push([X(x + Math.cos(a) * (r0 + th)), Y(y + Math.sin(a) * (r0 + th) * .95)]); }
  c.fillStyle = "#ff5b4a"; c.strokeStyle = "#c93a35"; c.lineWidth = Math.max(1.5, k * .3); c.lineJoin = "round"; c.beginPath(); c.moveTo(...i1[0]); i1.forEach(p => c.lineTo(...p)); [...o1].reverse().forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); c.stroke();
  // задняя связка
  const bk = i1[0]; c.strokeStyle = "#ff9d8a"; c.lineWidth = k * .9; c.beginPath(); c.moveTo(bk[0], bk[1]); c.quadraticCurveTo(X(-6 + x * .3), Y(-5 + y * .5), X(-9), Y(1)); c.stroke();
  c.fillStyle = "#2f5bff"; c.beginPath(); c.arc(X(x), Y(y), Math.max(4, k * .65), 0, 7); c.fill();
  return { X, Y, k };
}
function spline2(c, p) { for (let i = 0; i < p.length; i++) i ? c.lineTo(p[i][0], p[i][1]) : c.lineTo(p[0][0], p[0][1]); }
function drawCurve(c, x0, y0, w, hh, cv, o = {}) {
  const all = [...cv.open, ...cv.close], R = Math.max(11, ...all.map(p => p[0])) + 1.4, k = Math.min(w / (R + 2.5), hh / (Math.max(9, ...all.map(p => p[1])) + 5)), X = x => x0 + (x + 1.7) * k, Y = y => y0 + (y + 1.6) * k;
  c.fillStyle = "#101840"; rrect(c, x0, y0, w, hh, 16); c.fill(); c.save(); rrect(c, x0, y0, w, hh, 16); c.clip();
  for (let i = -2; i < 40; i++) { c.strokeStyle = i % 5 ? "rgba(150,170,255,.13)" : "rgba(150,170,255,.34)"; c.lineWidth = 1; c.beginPath(); c.moveTo(X(i), y0); c.lineTo(X(i), y0 + hh); c.moveTo(x0, Y(i)); c.lineTo(x0 + w, Y(i)); c.stroke(); }
  c.fillStyle = "rgba(255,255,255,.75)"; c.font = `600 12px ${FONT}`; c.textBaseline = "middle"; c.textAlign = "center"; for (const i of [5, 10, 15]) { if (X(i) < x0 + w - 14) c.fillText(i, X(i), Y(0) - 12); if (Y(i) < y0 + hh - 10) c.fillText(i, X(0) - 12, Y(i)); }
  const ln = (p, col, u) => { c.strokeStyle = col; c.lineWidth = 3.5; c.lineJoin = c.lineCap = "round"; c.beginPath(); const n = Math.ceil(clamp(u, 0, 1) * (p.length - 1)); for (let i = 0; i <= n; i++) c[i ? "lineTo" : "moveTo"](X(p[i][0]), Y(p[i][1])); if (n > 0) c.stroke(); };
  const u = o.u ?? 2; ln(cv.open, "#ff7a6b", u); ln(cv.close, "#5fd3ff", u - 1);
  c.beginPath(); c.arc(X(0), Y(0), 6, 0, 7); c.fillStyle = "#fff"; c.fill(); c.textAlign = "left"; c.fillText("RP", X(0) + 9, Y(0) - 12);
  c.font = `600 13px ${FONT}`; const ly = y0 + hh - 16; c.fillStyle = "#ff7a6b"; c.textAlign = "right"; c.fillText("открывание", x0 + w - 118, ly); c.fillStyle = "#5fd3ff"; c.fillText("закрывание", x0 + w - 14, ly);
  if (o.dot) { c.beginPath(); c.arc(X(o.dot[0]), Y(o.dot[1]), 9, 0, 7); c.fillStyle = "#ffc53d"; c.fill(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.stroke(); }
  c.restore(); return { X, Y, k };
}
// Шарнирная ось методом проб и ошибок
async function playAxis(m) {
  const a = Math.random() * 6.28, r = 9 + Math.random() * 5, P = window.AXP = [Math.cos(a) * r, Math.sin(a) * r * .8]; let t = 0, ok = false, moves = 0, grab = null; const TH = 19 * RAD, trail = [];
  const st = m.canvas((c, s) => {
    const k = Math.min(s.w, s.h) / 44, cx = s.w / 2, cy = s.h / 2; c.fillStyle = "#ffd2b3"; c.fillRect(0, 0, s.w, s.h);
    c.fillStyle = "#8d3f2c"; c.beginPath(); c.ellipse(cx - 26 * k, cy - 24 * k, 26 * k, 17 * k, -.3, 0, 7); c.fill(); // волосы и ухо
    c.fillStyle = "#ffbf9a"; c.strokeStyle = "#e39a74"; c.lineWidth = 3; c.beginPath(); c.ellipse(cx - 21 * k, cy + 2 * k, 8 * k, 13 * k, .15, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(cx - 20 * k, cy + 1 * k, 4.5 * k, 8 * k, .15, .8, 5.2); c.stroke(); c.beginPath(); c.ellipse(cx - 13.5 * k, cy + 3 * k, 2 * k, 3.4 * k, .1, 0, 7); c.fill(); c.stroke();
    c.save(); c.translate(cx, cy); rrect(c, -15 * k, -14 * k, 30 * k, 28 * k, 12); c.fillStyle = "rgba(255,255,255,.93)"; c.fill(); c.strokeStyle = "rgba(47,91,255,.16)"; c.lineWidth = 1; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(i * k, -14 * k); c.lineTo(i * k, 14 * k); c.moveTo(-15 * k, i * k); c.lineTo(15 * k, i * k); c.stroke(); }
    c.lineWidth = 4; c.lineCap = "round"; const ph = (Math.sin(t * 2.6) + 1) / 2, ang = ph * TH, rot = q => [P[0] * Math.cos(q) - P[1] * Math.sin(q), P[0] * Math.sin(q) + P[1] * Math.cos(q)];
    c.strokeStyle = "rgba(255,91,74,.35)"; c.beginPath(); for (let i = 0; i <= 20; i++) { const p = rot(TH * i / 20); c[i ? "lineTo" : "moveTo"](p[0] * k, p[1] * k); } c.stroke();
    const p = rot(ang); c.restore(); c.save(); c.translate(cx + p[0] * k, cy + p[1] * k); c.rotate(ang); // планка и штифт
    c.fillStyle = "#c7d0db"; rrect(c, 0, -2.2 * k, s.w, 4.4 * k, 6); c.fill(); c.fillStyle = "#ff5b4a"; rrect(c, -2 * k, -3 * k, 7 * k, 6 * k, 8); c.fill(); c.fillStyle = "#17203a"; c.beginPath(); c.arc(0, 0, k * .8, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, k * .32, 0, 7); c.fill(); c.restore();
    if (ok) { c.strokeStyle = "#39a86b"; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 2.6 * k, 0, 7); c.stroke(); }
    const arc = Math.hypot(...P) * TH; pill(c, ok ? "Штифт крутится на месте" : `Ход штифта ${ru(arc)} мм`, s.w / 2, s.h - 26, { bg: ok ? "#1f7f4d" : "#17203a", size: 15 });
  });
  st.tick = dt => { t += dt; return true; };
  const K = () => Math.min(st.w, st.h) / 44; st.on.down = (x, y) => { grab = [x, y, ...P]; moves++; }; st.on.move = (x, y) => { if (!grab || ok) return; P[0] = clamp(grab[2] + (x - grab[0]) / K(), -14, 14); P[1] = clamp(grab[3] + (y - grab[1]) / K(), -13, 13); };
  await new Promise(res => {
    const msg = h("p.hint", "Дуга изгибается вокруг центра вращения: он со стороны вогнутости. Расстояние до него — примерно три хода штифта."), step = (x, y) => () => { if (ok) return; P[0] += x; P[1] += y; };
    m.set(h("h3", "Найди шарнирную ось"), h("p", "Челюсть вращается без скольжения, штифт рисует дугу. Тащи планку, пока штифт не начнёт просто крутиться на месте."), msg, h("div.pad", UI.btn("↑", step(0, -.5)), UI.btn("←", step(-.5, 0)), UI.btn("→", step(.5, 0)), UI.btn("↓", step(0, .5))), h("div.row", UI.btn("Ось найдена", () => { const d = Math.hypot(...P); if (d < .9) { ok = true; Snd.ok(); msg.textContent = `Точно: ошибка ${ru(d)} мм. Теперь путь повторит форму бугорка.`; setTimeout(res, 1100); } else { Snd.no(); msg.textContent = `Ещё ${ru(d, 0)} мм до оси. Со смещённой осью кривая исказится.`; } }, "main")));
    m.closed.then(res);
  }); st.kill(); m.stage.replaceChildren(); return m.alive;
}
// Кривая + сустав; возвращает поставленное ThP
async function playCurve(m, kind, story) {
  const cv = condCurve(kind); let u = 0, play = true, mode = "watch", thp = null, on = kind === "recip" ? 0 : 1, lastOn = null, geo = null, seen = false;
  const thr = kind === "recip" ? cv.closeX : kind === "change" ? 1.8 : 0, isOn = (x, closing) => kind === "norm" || kind === "over" ? 1 : kind === "lock" ? 0 : kind === "change" ? clamp((x - .8) / 1.6, .35, 1) : closing ? +(x > cv.closeX - .15) : +(x > cv.openX + .2);
  const cur = () => u <= 1 ? [at(cv.open, u), false] : [at(cv.close, u - 1), true];
  const st = m.canvas((c, s) => {
    const wide = s.w > s.h * 1.15, jw = wide ? s.w * .46 : s.w, jh = wide ? s.h : s.h * .46; const [p, cl] = mode === "thp" ? [at(cv.close, thp), true] : cur();
    c.save(); c.beginPath(); c.rect(0, 0, jw, jh); c.clip(); drawJoint(c, jw, jh, p, on, { rot: mode === "thp" ? 0 : (u <= 1 ? u : 2 - u) * .35 }); c.restore();
    c.fillStyle = "#fff"; wide ? c.fillRect(jw, 0, s.w - jw, s.h) : c.fillRect(0, jh, s.w, s.h - jh);
    geo = drawCurve(c, (wide ? jw : 0) + 10, (wide ? 0 : jh) + 10, (wide ? s.w - jw : s.w) - 20, (wide ? s.h : s.h - jh) - 20, cv, { u: seen ? 2 : u, dot: p });
    pill(c, on > .8 ? "Диск на мыщелке" : on > .3 ? "Диск чуть впереди" : "Диск впереди мыщелка", 12, 24, { left: true, bg: on > .8 ? "#1f7f4d" : "#b0322c" }); c.fillStyle = "#17203a"; c.font = `600 12px ${FONT}`; c.textAlign = "right"; c.textBaseline = "alphabetic"; c.fillText("вперёд →", jw - 12, jh - 12);
  });
  st.tick = dt => { if (play && mode !== "thp") { u += dt * .42; if (u >= 2) { u = 0; seen = true; } } const [p, cl] = mode === "thp" ? [at(cv.close, thp), true] : cur(), g = isOn(p[0], cl); if (kind === "recip" && lastOn !== null && Math.round(g) !== lastOn) Snd.click(); lastOn = Math.round(g); on = lerp(on, g, Math.min(1, dt * (kind === "recip" ? 22 : 8))); return true; };
  const drag = (x, y) => { if (mode !== "thp" || !geo) return; let b = 0, bd = 1e9; cv.close.forEach((q, i) => { const d = Math.hypot(geo.X(q[0]) - x, geo.Y(q[1]) - y); if (d < bd) { bd = d; b = i; } }); if (bd < 90) { thp = b / (cv.close.length - 1); out && out(); } };
  st.on.down = drag; st.on.move = drag; let out = null;
  const names = Object.keys(COND_KINDS), wrong = shuffle(names.filter(n => n !== kind)).slice(0, 3), it = { id: null, kind: "q", text: story ? "Вера открывает и закрывает рот. Что на записи?" : "Что ты видишь на записи?", o: [kind, ...wrong].map(n => COND_KINDS[n].n), why: [null, ...wrong.map(n => COND_KINDS[n].e)], e: COND_KINDS[kind].e, ch: COND_KINDS[kind].ch };
  const ok = await Promise.race([m.ask(it), m.closed.then(() => null)]); if (ok === null) return null;
  if (!cv.thp) { st.kill(); m.stage.replaceChildren(); return { ok }; }
  mode = "thp"; thp = .35; seen = true;
  const res = await new Promise(r => {
    const read = h("p.big"), msg = h("p.hint"), rng = h("input", { type: "range", min: 0, max: 1000, value: 350, id: "thp", "aria-label": "Положение мыщелка на пути закрывания", oninput: e => { thp = e.target.value / 1000; upd(); } });
    const upd = () => { const p = at(cv.close, thp); rng.value = thp * 1000; read.textContent = `Вперёд ${ru(p[0])} мм, вниз ${ru(p[1])} мм`; }; out = upd;
    m.set(h("h3", "Поставь лечебное положение, ThP"), h("p", kind === "recip" ? "Веди точку по пути закрывания. Нужно место, где диск ещё надет на мыщелок, но до щелчка закрывания осталось чуть-чуть." : "Веди точку к месту, где выпуклая кривая переходит в вогнутую."), rng, read, msg, h("div.row", UI.btn("Поставить ThP", () => { const p = at(cv.close, thp), good = p[0] >= cv.thp[0] - .1 && p[0] <= cv.thp[1] + .1; if (good) { Quiz.score({}, true); r({ x: p[0], y: p[1] }); } else { Quiz.score({}, false); msg.textContent = p[0] < cv.thp[0] ? (kind === "recip" ? "Щелчок уже случился: диск снова впереди, челюсть встанет в больное положение." : "Слишком близко к RP: ошибка мыщелка и диска ещё не исправлена.") : "Слишком далеко вперёд. Сдвигай ровно столько, сколько нужно, чтобы удержать диск."; } }, "main")));
    upd(); m.closed.then(() => r(null));
  }); st.kill(); if (res) m.stage.replaceChildren(); return res && { ok, thp: res };
}
async function playCond(o = {}) {
  const story = !!o.story, m = UI.mini(story ? "Кондилография Веры" : "Кондилограф", {}), stop = m.closed.then(() => null);
  if (story) {
    const pic = m.canvas((c, s) => { drawJoint(c, s.w, s.h, [0, 0], 0); pill(c, "Сейчас: диск впереди мыщелка", s.w / 2, s.h - 28, { bg: "#b0322c", size: 15 }); });
    let r = await Promise.race([m.ask({ text: "Что взять на диагностику, если у Веры щёлкает сустав?", o: ["Кондилограф, а затем перенести модели лицевой дугой", "Только лицевую дугу", "Только слепки", "Ничего, сразу брекеты"], why: [null, "Дуга перенесёт положение верхней челюсти, но движения мыщелка не запишет.", "По слепкам сустав не увидеть.", "Щелчок останется, а прикус построишь в больном положении."], e: "Кондилограф пишет движение, лицевая дуга переносит модели в артикулятор. Всё в одной плоскости AOP.", ch: "L10" }), stop]); if (r === null) return null;
    r = await Promise.race([m.ask(Quiz.byTopic.cond.find(q => q.kind === "ord" && q.ch === "L10")), stop]); if (r === null) return null; pic.kill(); m.stage.replaceChildren();
  }
  if (!(await playAxis(m))) return null;
  const kind = story ? "recip" : pick(Object.keys(COND_KINDS)); m.title(story ? "Запись движения: открывание" : "Чтение кривой"); const res = await playCurve(m, kind, story); if (!res) return null;
  if (story) {
    m.canvas((c, s) => { drawJoint(c, s.w, s.h, [res.thp.x, res.thp.y], 1); pill(c, `ThP: вперёд ${ru(res.thp.x)}, вниз ${ru(res.thp.y)} мм`, s.w / 2, s.h - 28, { bg: "#1f7f4d", size: 15 }); });
    const a = await Promise.race([m.ask({ text: "Диск снова на мыщелке. Что делать с найденным положением?", o: ["Перенести на артикулятор и сделать сплинт в ThP", "Попросить пациентку держать челюсть вперёд", "Снять прикус прямо во рту в ThP", "Сразу шлифовать зубы"], why: [null, "Мышцы не удержат точные миллиметры.", "ThP во рту не записать: его рассчитывают и переносят на артикулятор.", "Необратимо и рано."], e: "Прикус регистрируют в RP, а ThP задают на артикуляторе по кондилограмме.", ch: "L3" }), stop]); if (a === null) return null;
  } else { m.set(h("h3", res.ok ? "Кривая прочитана" : "Вернись к главе"), h("p", COND_KINDS[kind].e), h("div.row", UI.btn("Ещё одна кривая", () => m.close("again"), "main"), UI.btn("Хватит", () => m.close()))); const v = await m.closed; return v === "again" ? playCond(o) : res; }
  m.close(); return res;
}
