"use strict";
// ---------- Типодонт: высота брекетов по схемам и что будет после прямой дуги ----------
const CONTACT = { 4: 2, 5: 1.5, 6: 1, 7: .5 };
function crownPath(c, kind, x, y, w, hh, k, up = 1, ground) { // y — режущий край, коронка уходит вверх (up=1) или вниз (−1)
  const X = f => x + f * w * k, Y = f => y - up * f * k, H = hh; let p;
  if (kind === "i") p = [[-.36, H], [-.41, H * .7], [-.49, H * .32], [-.485, .7], [-.42, .08], [0, 0], [.42, .08], [.485, .7], [.49, H * .32], [.41, H * .7], [.36, H], [0, H + .9]];
  if (kind === "c") { const t = ground ? .35 : -.15, s = ground ? .6 : 1.6; p = [[-.35, H], [-.42, H * .68], [-.49, H * .36], [-.42, s + .5], [-.17, t + .45], [0, t], [.17, t + .45], [.42, s + .5], [.49, H * .36], [.42, H * .68], [.35, H], [0, H + .9]]; }
  if (kind === "p") p = [[-.35, H], [-.43, H * .66], [-.49, H * .4], [-.44, 1.7], [-.18, .4], [0, 0], [.18, .4], [.44, 1.7], [.49, H * .4], [.43, H * .66], [.35, H], [0, H + .5]];
  if (kind === "m") p = [[-.41, H], [-.46, H * .6], [-.49, H * .4], [-.46, 1.1], [-.27, .05], [-.06, .75], [0, 1], [.06, .75], [.26, .05], [.46, 1.1], [.49, H * .4], [.46, H * .6], [.41, H], [0, H - .5]];
  c.beginPath(); spline(c, p.map(q => [X(q[0]), Y(q[1])]), true); c.closePath();
}
function drawCrown(c, kind, x, y, w, hh, k, o = {}) {
  crownPath(c, kind, x, y, w, hh, k, o.up || 1, o.ground); const u = o.up || 1, g = c.createLinearGradient(0, y, 0, y - u * hh * k); g.addColorStop(0, "#ffffff"); g.addColorStop(.6, "#fff8ea"); g.addColorStop(1, "#f3e1bd");
  c.fillStyle = g; c.fill(); c.lineWidth = o.sel ? 4 : 2; c.strokeStyle = o.sel ? "#2f5bff" : "#d9c39b"; c.stroke();
  c.save(); crownPath(c, kind, x, y, w, hh, k, u, o.ground); c.clip(); c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.ellipse(x - w * k * .24, y - u * hh * k * .5, w * k * .07, hh * k * .24, 0, 0, 7); c.fill(); c.restore();
}
function drawBracket(c, x, y, k, o = {}) {
  const w = (o.w || 3) * k, hh = 3.1 * k; c.fillStyle = "#aab5c3"; rrect(c, x - w / 2, y - hh / 2, w, hh, k * .5); c.fill(); c.fillStyle = "#e8eef4"; for (const s of [-1, 1]) for (const t of [-1, 1]) { rrect(c, x + s * w * .27 - w * .2, y + t * hh * .29 - hh * .17, w * .4, hh * .34, k * .3); c.fill(); }
  c.strokeStyle = o.lig || "#ff5b4a"; c.lineWidth = k * .34; c.beginPath(); c.arc(x, y, k * 1.15, 0, 7); c.stroke(); c.fillStyle = "#4b586a"; c.fillRect(x - w / 2, y - k * .22, w, k * .44);
}
const SCHEMES = {
  lect: { n: "Схема лектора", rule: { 1: "Начало схемы. Центр клинической коронки, точка FA. Дано: X.", 2: "Центральный минус ступенька.", 3: "Пока на 0,5 мм ближе к десне, чем боковой: клык ещё пришлифуют.", 4: "Клык минус 1, если клык не пришлифован.", 5: "Дальше по контактным пунктам: держи их на одной линии с премоляром.", 6: "По контактным пунктам, по зелёной линии.", 7: "По контактным пунктам, по зелёной линии." }, ch: "L20",
    make(o) { const { X, st } = o; const a = { 1: X, 2: X - st, 3: X - st + .5, 4: X - st - .5 }; const d = a[4] - CONTACT[4]; for (const n of [5, 6, 7]) a[n] = CONTACT[n] + d; return a; } },
  mbt: { n: "MBT, средние зубы", rule: { 1: "По таблице MBT: 5.", 2: "На полмиллиметра ближе к краю.", 3: "На высоте центрального.", 4: "На 0,5 меньше клыка.", 5: "Ещё на 0,5 меньше.", 6: "Минус 1 мм.", 7: "Ещё минус 1 мм." }, ch: "L19", make: () => ({ 1: 5, 2: 4.5, 3: 5, 4: 4.5, 5: 4, 6: 3, 7: 2 }) },
  pitts: { n: "Pitts", rule: { 1: "Близко к десне: на 1 мм дальше от края, чем боковой. Ориентир 6,5.", 2: "На высоте клыка.", 3: "Пришлифованный клык, 5,5.", 4: "Клык минус 0,5.", 5: "Премоляр минус 0,5.", 6: "Минус 1.", 7: "Минус 1." }, ch: "L19", make: () => ({ 1: 6.5, 2: 5.5, 3: 5.5, 4: 5, 5: 4.5, 6: 3.5, 7: 2.5 }) },
  alex: { n: "Alexander, X = 4,5", rule: { 1: "Равно X премоляра.", 2: "X − 0,5.", 3: "X + 0,5.", 4: "Отсюда всё начинается: X.", 5: "X.", 6: "X − 0,5.", 7: "X − 1." }, ch: "L19", make: () => ({ 1: 4.5, 2: 4, 3: 5, 4: 4.5, 5: 4.5, 6: 4, 7: 3.5 }) },
};
const TOOTH_N = { 1: "Центральный резец", 2: "Боковой резец", 3: "Клык", 4: "Первый премоляр", 5: "Второй премоляр", 6: "Первый моляр", 7: "Второй моляр" };
async function playBrackets(o = {}) {
  const story = !!o.story; let key = story ? "lect" : pick(["lect", "lect", "mbt", "pitts", "alex"]); const size = story ? 1 : pick([0, 1, 2]), sz = [{ n: "маленькие", X: 5, st: .5 }, { n: "нормального размера", X: 5.5, st: 1 }, { n: "крупные", X: 6, st: 1.5 }][size];
  const S = SCHEMES[key], T = S.make(sz), H = {}, e0 = {}, m = UI.mini(story ? "Брекеты Веры" : "Типодонт: " + S.n); let sel = 1, after = 0, goal = 0, grab = null, shown = false;
  for (let n = 1; n <= 7; n++) { H[n] = key === "lect" && n === 1 ? T[1] : 4.5; e0[n] = story ? (VERA_START[10 + n] || {}).e || 0 : (Math.random() - .5) * 1.4; }
  let G = null; const mid = 57.2;
  const st = m.canvas((c, s) => {
    const k = Math.min((s.w - 24) / 58.5, (s.h - 40) / 25), x0 = (s.w - mid * k) / 2, base = Math.min(s.h / 2 + 7 * k, 44 + 18.5 * k); const zy = base + 4.5 * k, zoom = s.h - zy > 130; G = { k, x0, base, t: {}, zy: zoom ? zy : 1e9, k2: Math.min((s.h - zy - 40) / 13.2, 34) };
    c.fillStyle = "#ffd9d2"; c.fillRect(0, 0, s.w, s.h); const slotY = base - H[1] * k; let x = x0 + mid * k; const pos = []; // от 11 (справа) к 17
    for (let n = 1; n <= 7; n++) { const [kd, w, hh] = UP_SPEC[n]; x -= w * k / 2; const y = lerp(base + e0[n] * k, slotY + H[n] * k, after); pos.push([n, kd, x, y, w, hh]); G.t[n] = { x, y, w, hh }; x -= w * k / 2; }
    // нижняя губа — ориентир арки улыбки
    if (after > .02) { c.globalAlpha = after; c.fillStyle = "#e2475a"; c.beginPath(); const L = [[x0 + mid * k + 40, base + 1.4 * k], [pos[0][2], base + 1.4 * k], [pos[1][2], base + .55 * k], [pos[2][2], base + .1 * k], [pos[3][2], base - .5 * k], [pos[5][2], base - 1.4 * k], [x0 - 40, base - 2.2 * k]]; spline(c, L); c.lineTo(-50, s.h + 50); c.lineTo(s.w + 50, s.h + 50); c.fill(); c.globalAlpha = 1; }
    for (const [n, kd, px, y, w, hh] of pos) drawCrown(c, kd, px, y, w, hh, k, { sel: sel === n && !goal, ground: key === "pitts" });
    // десна
    c.fillStyle = "#f2818a"; c.beginPath(); c.moveTo(s.w + 30, -10); c.lineTo(s.w + 30, pos[0][3] - (UP_SPEC[1][2] - 2.6) * k); for (const [n, , px, y, w, hh] of pos) { const g = y - hh * k, a = px + w * k / 2, b = px - w * k / 2; c.lineTo(a, g + 2.5 * k); c.bezierCurveTo(a - w * k * .12, g - .5 * k, b + w * k * .12, g - .5 * k, b, g + 2.5 * k); } c.lineTo(-30, pos[6][3] - 4 * k); c.lineTo(-30, -10); c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = "#d9606c"; c.stroke();
    // линия контактных пунктов
    if (key === "lect") { c.strokeStyle = "#1f9d5f"; c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath(); pos.slice(3).forEach(([n, , px, y, w], i) => { const cy = y - CONTACT[n] * k; c[i ? "lineTo" : "moveTo"](px + w * k * .45, cy); c.lineTo(px - w * k * .45, cy); }); c.stroke(); c.setLineDash([]); }
    // дуга
    c.strokeStyle = "#5d6b7e"; c.lineWidth = Math.max(2.5, k * .42); c.lineJoin = "round"; if (after > .02 || shown) { c.beginPath(); pos.forEach(([n, , px, y], i) => c[i ? "lineTo" : "moveTo"](px, y - H[n] * k)); c.stroke(); }
    for (const [n, , px, y] of pos) { const by = y - H[n] * k; if (sel === n && !goal) { c.strokeStyle = "#2f5bff"; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 2.2 * k, y); c.lineTo(px + 2.2 * k, by); c.moveTo(px + 1.4 * k, y); c.lineTo(px + 3 * k, y); c.moveTo(px + 1.4 * k, by); c.lineTo(px + 3 * k, by); c.stroke(); } drawBracket(c, px, by, k, { w: n > 5 ? 4.2 : 3, lig: Save.d.lig }); }
    c.textAlign = "center"; c.textBaseline = "middle"; for (const [n, , px, , w] of pos) { const on = sel === n && !goal; c.font = `700 ${Math.max(12, Math.min(16, k * 2))}px ${FONT}`; if (on) { c.fillStyle = "#2f5bff"; rrect(c, px - 17, 9, 34, 25, 12); c.fill(); } c.fillStyle = "#fff"; c.fillText("1" + n, px, 22); }
    if (!goal && !zoom) pill(c, `${ru(H[sel], 2)} мм`, G.t[sel].x, G.base + 4.2 * k, { size: 16, bg: "#2f5bff", maxW: s.w });
    if (!goal && zoom) { // крупный план выбранного зуба с линейкой
      const K = G.k2, [kd, w, hh] = UP_SPEC[sel], zx = s.w / 2 - 1.5 * K, zb = s.h - 1.3 * K - 8, top = zy; c.save(); c.beginPath(); c.rect(0, top, s.w, s.h - top); c.clip(); c.fillStyle = "#fff"; c.fillRect(0, top, s.w, s.h - top);
      drawCrown(c, kd, zx, zb, w, hh, K, { ground: key === "pitts" }); const g = zb - hh * K, wp = w * K / 2; c.fillStyle = "#f2818a"; c.beginPath(); c.moveTo(-5, top - 5); c.lineTo(-5, g + 2.2 * K); c.lineTo(zx - wp, g + 2.4 * K); c.bezierCurveTo(zx - wp * .76, g - .5 * K, zx + wp * .76, g - .5 * K, zx + wp, g + 2.4 * K); c.lineTo(s.w + 5, g + 2.2 * K); c.lineTo(s.w + 5, top - 5); c.closePath(); c.fill();
      const by = zb - H[sel] * K, rx = zx + wp + 1.5 * K; c.strokeStyle = "#2f5bff"; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(zx, by); c.lineTo(rx, by); c.moveTo(zx, zb); c.lineTo(rx, zb); c.stroke(); c.setLineDash([]); drawBracket(c, zx, by, K, { w: sel > 5 ? 4.2 : 3, lig: Save.d.lig });
      c.fillStyle = "#17203a"; rrect(c, rx, zb - 9 * K, 2.1 * K, 9.9 * K, 8); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.textAlign = "right"; c.textBaseline = "middle"; c.font = `600 ${Math.max(10, Math.min(13, K * .7))}px ${FONT}`; c.fillStyle = "#fff"; c.beginPath(); for (let q = 0; q <= 16; q++) { const yy = zb - q * K / 2; c.moveTo(rx, yy); c.lineTo(rx + (q % 2 ? .4 : .75) * K, yy); } c.stroke(); for (let q = 1; q <= 8; q++) c.fillText(q, rx + 1.85 * K, zb - q * K); c.fillStyle = "#ffc53d"; c.beginPath(); c.moveTo(rx - 2, by); c.lineTo(rx - 14, by - 8); c.lineTo(rx - 14, by + 8); c.closePath(); c.fill();
      c.restore(); pill(c, `${ru(H[sel], 2)} мм`, clamp(rx + 2.6 * K + 40, 0, s.w - 46), clamp(by, top + 20, s.h - 20), { size: 16, bg: "#2f5bff", maxW: s.w });
    }
  });
  st.tick = dt => { if (Math.abs(after - goal) > .001) { after = lerp(after, goal, 1 - Math.exp(-dt * 3.2)); return true; } };
  const snap = v => clamp(Math.round(v * 4) / 4, 1.5, 7.5); let fresh = () => {};
  st.on.down = (x, y) => { if (goal) return; if (y > G.zy) { grab = [y, H[sel], G.k2]; return; } let b = 1, bd = 1e9; for (const n in G.t) { const d = Math.abs(G.t[n].x - x); if (d < bd) { bd = d; b = +n; } } if (b !== sel) Snd.tap(); sel = b; grab = [y, H[b], G.k / .7]; fresh(); };
  st.on.move = (x, y) => { if (!grab || goal || (key === "lect" && sel === 1)) return; const v = snap(grab[1] + (grab[0] - y) / grab[2]); if (v !== H[sel]) { H[sel] = v; fresh(); } };
  const nudge = d => () => { if (goal || (key === "lect" && sel === 1)) return; H[sel] = snap(H[sel] + d); st.dirty = true; fresh(); };
  let tries = 0, hints = story;
  const stop = m.closed.then(() => null);
  for (;;) {
    const go = await Promise.race([stop, new Promise(r => {
      fresh = () => { st.dirty = true; m.set(h("h3", `1${sel} — ${TOOTH_N[sel]}`), key === "lect" ? h("p", `Зубы ${sz.n}. X = ${ru(sz.X)} мм, ступенька ${ru(sz.st)} мм.`) : h("p", `Клеим по схеме: ${S.n}.`), hints ? h("p.rule", S.rule[sel]) : UI.btn("Напомнить правила", () => { hints = true; fresh(); }), h("div.step", UI.btn("−0,25", nudge(-.25)), h("b", ru(H[sel], 2) + " мм"), UI.btn("+0,25", nudge(.25))), h("p.hint", "Тащи брекет вверх к десне или вниз к краю. Другой зуб выбирается в ряду вверху."), h("div.row", UI.btn("Проверить", () => r(true), "main"))); }; fresh();
    })]); if (!go) return null; tries++;
    const bad = []; for (let n = 1; n <= 7; n++) { const d = H[n] - T[n]; if (Math.abs(d) > .26) bad.push([n, d]); }
    goal = 1; shown = true; st.dirty = true; Quiz.score({}, !bad.length);
    const next = await Promise.race([stop, new Promise(r => {
      m.set(h("h3", bad.length ? `Не сходится: ${bad.length} из 7` : "Все высоты точные"), h("p", "Так встанут зубы, когда прямая дуга отработает. Пазы вышли на одну линию, а края повторили твою ошибку или твою точность."), bad.length ? h("ul.plain", bad.map(([n, d]) => h("li", h("b", `1${n}: `), `на ${ru(Math.abs(d), 2)} мм ${d > 0 ? "ближе к десне. Зуб экструзируется и встанет ниже." : "ближе к краю. Зуб интрудируется и встанет выше."}`))) : h("p", key === "lect" ? "Боковой короче центрального на ступеньку, контактные пункты боковых стоят одной линией." : "Ступеньки совпали со схемой."), h("div.row", bad.length ? UI.btn("Поправить", () => r("fix"), "main") : UI.btn(story ? "Приклеить" : "Готово", () => r("ok"), "main"), bad.length && story && tries > 1 ? UI.btn("Приклеить так", () => r("ok")) : null, !bad.length && !story ? UI.btn("Ещё схема", () => r("again")) : null, UI.btn("Открыть лекцию", () => Library.chapter(S.ch))));
    })]); if (!next) return null; if (next === "fix") { goal = 0; continue; }
    const err = {}; for (const [n, d] of bad) err[n] = d; m.close(); if (next === "again") return playBrackets(o); return { h: H, err };
  }
}
