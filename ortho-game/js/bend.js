"use strict";
// ---------- Гибка петель и работа МПД ----------
const LOOPS = { // [длина до изгиба, новое направление]: 0 дистально, 90 к десне, 180 мезиально, −90 к зубам
  L: { n: "L-петля для МПД", d: "Пять таких петель в каждом квадранте. Носок смотрит мезиально.", seq: [[4, 90], [2.5, 180], [4, 90], [1.5, 0], [5.5, -90], [4, 0]] },
  V: { n: "Вертикальная петля", d: "Простая петля: вверх, полтора миллиметра, вниз.", seq: [[4, 90], [6, 0], [1.5, -90], [6, 0]] },
  S: { n: "Ступенька на 1 мм", d: "Два изгиба: часть дуги уходит к десне и идёт параллельно.", seq: [[5, 90], [1, 0]] },
  F: { n: "Свободная гибка", d: "Гни что хочешь, без эталона.", seq: null },
};
const DIRN = { 0: "дистально", 90: "к десне", 180: "мезиально", "-90": "к зубам", 270: "к зубам" };
const hv = a => [Math.cos(a * RAD), Math.sin(a * RAD)], nrm = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
const wirePts = (bends, tail = 0) => { let p = [0, 0], a = 0; const out = [p]; for (const [l, to] of bends) { const v = hv(a); p = [p[0] + v[0] * l, p[1] + v[1] * l]; out.push(p); a = to; } if (tail) { const v = hv(a); out.push([p[0] + v[0] * tail, p[1] + v[1] * tail]); } return out; };
function strokeWire(c, pts, T, w, o = {}) {
  c.lineJoin = "round"; c.lineCap = "round"; const path = () => { c.beginPath(); pts.forEach((p, i) => { const q = T(p); if (!i) return c.moveTo(...q); const nx = pts[i + 1]; if (nx) c.arcTo(...q, ...T(nx), w * .9); else c.lineTo(...q); }); };
  if (o.ghost) { c.strokeStyle = o.ghost; c.lineWidth = w * 1.9; path(); c.stroke(); return; } c.strokeStyle = "#6d7a8c"; c.lineWidth = w; path(); c.stroke(); c.strokeStyle = "#eef3f8"; c.lineWidth = w * .42; path(); c.stroke();
}
async function playBend(kind = "L", story) {
  const L = LOOPS[kind], m = UI.mini(L.n), B = []; let d = 2, a = 0, grab = null, G = null, msg = "", tries = 0, done = false; const seq = L.seq; const stop = m.closed.then(() => null);
  const st = m.canvas((c, s) => {
    const k = seq ? Math.min(s.w / 13, s.h / 11.5) : Math.min(s.w / 17.5, s.h / 13.5), ox = (s.w - (seq ? 9 : 14) * k) / 2, oy = s.h * .5 + (seq ? 2.4 : 3.4) * k, T = p => [ox + p[0] * k, oy - p[1] * k]; G = { k, T, inv: (x, y) => [(x - ox) / k, (oy - y) / k] };
    c.fillStyle = "#232a5c"; c.fillRect(0, 0, s.w, s.h); for (let i = -6; i < 30; i++) { c.strokeStyle = i % 5 ? "rgba(255,255,255,.07)" : "rgba(255,255,255,.18)"; c.lineWidth = 1; c.beginPath(); c.moveTo(...T([i, -20])); c.lineTo(...T([i, 30])); c.moveTo(...T([-20, i])); c.lineTo(...T([40, i])); c.stroke(); }
    c.font = `600 13px ${FONT}`; c.fillStyle = "rgba(255,255,255,.7)"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText("← мезиально", 12, s.h - 18); c.textAlign = "right"; c.fillText("дистально →", s.w - 12, s.h - 18); c.textAlign = "center"; c.fillText("к десне ↑", s.w / 2, 18);
    if (seq) strokeWire(c, wirePts(seq, 3.5), T, k * .5, { ghost: "rgba(255,197,61,.42)" });
    const base = B.length ? B[B.length - 1][1] : 0; const pts = done ? wirePts(B, 3.5) : wirePts([...B, [d, a]], Math.max(3, 5 - d * .2)); strokeWire(c, pts, T, k * .46);
    if (!done) {
      const P = pts[pts.length - 2], E = pts[pts.length - 1], q = T(P), e = T(E), pa = -base * RAD; // щипцы держат точку изгиба
      c.save(); c.translate(...q); c.rotate(pa); for (const s2 of [-1, 1]) { c.fillStyle = s2 < 0 ? "#dfe6ee" : "#b7c2cf"; c.beginPath(); c.moveTo(-k * .36, s2 * k * .2); c.lineTo(k * .1, s2 * k * .2); c.lineTo(k * .16, s2 * k * 1.5); c.lineTo(-k * .8, s2 * k * 1.9); c.closePath(); c.fill(); } c.fillStyle = "#ff5b4a"; c.beginPath(); c.arc(-k * .2, 0, Math.max(6, k * .26), 0, 7); c.fill(); c.restore();
      c.strokeStyle = "rgba(255,197,61,.9)"; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.arc(...q, Math.hypot(e[0] - q[0], e[1] - q[1]), 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = "#ffc53d"; c.beginPath(); c.arc(...e, 13, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke();
      pill(c, `${ru(d)} мм · ${Math.round(Math.abs(nrm(a - base)))}°`, q[0], q[1] + k * 2.7, { bg: "#ff5b4a", size: 15, maxW: s.w });
    }
  });
  const base = () => B.length ? B[B.length - 1][1] : 0, P0 = () => { const p = wirePts(B); return p[p.length - 1]; }; let fresh = () => {};
  st.on.down = (x, y) => { if (done) return; const pts = wirePts([...B, [d, a]], Math.max(3, 5 - d * .2)), e = G.T(pts[pts.length - 1]), q = G.T(pts[pts.length - 2]); grab = Math.hypot(e[0] - x, e[1] - y) < 34 ? "end" : Math.hypot(q[0] - x, q[1] - y) < 60 ? "pl" : null; if (!grab) grab = Math.hypot(e[0] - x, e[1] - y) < Math.hypot(q[0] - x, q[1] - y) ? "end" : "pl"; };
  st.on.move = (x, y) => { if (done || !grab) return; const p = G.inv(x, y); if (grab === "pl") { const v = hv(base()), o = P0(); d = clamp(Math.round(((p[0] - o[0]) * v[0] + (p[1] - o[1]) * v[1]) * 2) / 2, .5, 9); } else { const q = wirePts([...B, [d, 0]]), o = q[q.length - 1]; let g = Math.atan2(p[1] - o[1], p[0] - o[0]) * DEG; const r = Math.round(g / 90) * 90; g = Math.abs(nrm(g - r)) < 14 ? r : Math.round(g / 5) * 5; a = nrm(g); } fresh(); };
  await new Promise(r => { fresh = () => { const i = B.length, t = seq && seq[i]; m.set(h("h3", seq ? `Изгиб ${i + 1} из ${seq.length}` : L.n), h("p", !i && !msg ? L.d + (seq ? " Жёлтый след показывает эталон." : "") : msg), t ? h("p.rule", `Отмерь ${ru(t[0])} мм и согни ${DIRN[t[1]]}.`) : null, h("div.step", UI.btn("−0,5", () => { d = Math.max(.5, d - .5); st.dirty = true; fresh(); }), h("b", ru(d) + " мм"), UI.btn("+0,5", () => { d = Math.min(9, d + .5); st.dirty = true; fresh(); })), h("div.dirs", [["К десне", 90], ["К зубам", -90], ["Мезиально", 180], ["Дистально", 0]].map(([n, v]) => h("button.opt.sm" + (nrm(a - v) === 0 ? ".sel" : ""), { onclick: () => { a = v; st.dirty = true; Snd.tap(); fresh(); } }, n))),
      h("div.row", UI.btn("Согнуть", () => {
        const turn = Math.abs(nrm(a - base())); if (turn < 4) { msg = "Выбери направление: сейчас проволока прямая."; Snd.no(); return fresh(); } if (turn > 170) { msg = "Проволоку нельзя сложить вдвое, она сломается."; Snd.no(); return fresh(); }
        if (t) { const de = Math.abs(d - t[0]), da = Math.abs(nrm(a - t[1])); if (de > .55 || da > 11) { tries++; Snd.no(); msg = de > .55 ? `Длина не та: у тебя ${ru(d)}, нужно ${ru(t[0])} мм.` : `Угол не тот: нужно согнуть ${DIRN[t[1]]}.`; return fresh(); } }
        B.push([d, a]); Snd.bend(); msg = t ? "Есть. Следующий изгиб." : `Изгибов: ${B.length}.`; d = 2; st.dirty = true; if (seq && B.length === seq.length) { done = true; r(); } else fresh();
      }, "main"), B.length ? UI.btn("Разогнуть", () => { const x = B.pop(); d = x[0]; a = x[1]; msg = "Последний изгиб убран. В жизни сталь от этого устаёт."; st.dirty = true; fresh(); }) : null, !seq && B.length ? UI.btn("Закончить", () => { done = true; r(); }) : null)); st.dirty = true; }; fresh(); stop.then(r); });
  if (!m.alive) return null; Snd.win(); st.dirty = true; if (seq) Quiz.score({}, tries < 3);
  const clean = tries === 0; m.set(h("h3", seq ? (clean ? "Петля без единой ошибки" : "Петля готова") : "Готово"), h("p", kind === "L" ? "Осталось повторить её пять раз на каждой стороне: в каждом промежутке от бокового резца до второго моляра. Горизонтальная часть даёт гибкость по вертикали, вертикальные ножки — по горизонтали." : seq ? "Проверь симметрию: петли справа и слева должны быть одинаковы." : "Можешь попробовать другую петлю."));
  const go = await Promise.race([stop, m.next(story ? "Согнуть остальные и активировать" : kind === "L" ? "Посмотреть, как работает МПД" : "Готово")]); if (!go) return null; m.close(); if (story || kind === "L") return playMPD(story ? "vera" : null, story); return true;
}
// ---------- Как работает МПД ----------
const MPD_SC = {
  vera: { n: "Вера после сплинта", d: "Челюсть стоит в ThP. Спереди перекрытие 4 мм, а между боковыми зубами щель 1,7 мм. Её надо закрыть и удержать высоту.", tip: 4, front: 4, back: 1.7, want: "side" },
  open: { n: "Открытый прикус", d: "Боковые зубы наклонены мезиально и держат прикус спереди открытым на 4 мм.", tip: 12, front: -4, back: 0, want: "front" },
  three: { n: "III класс", d: "Нижние боковые наклонены мезиально, резцы в обратном перекрытии.", tip: 11, front: 1, back: 0, sag: -2.5, want: "three" },
};
const ELS = { none: "Без эластиков", front: "Вертикальные спереди", side: "Вертикальные на боковых", two: "II класс", three: "III класс" };
function mpdResult(sc, tb, el) {
  const S = MPD_SC[sc], act = tb < 2.5 ? tb / 6 : tb <= 5.5 ? 1 : .7, ok = tb >= 2.5 && tb <= 5.5 && el === S.want, r = { tip: S.tip * (1 - act), front: S.front, back: S.back, sag: S.sag || 0, ok, t: "" };
  if (tb < 2.5) r.t = "Активация слишком слабая: зубы почти не сдвинулись. Нужно 3–5° на зуб."; else if (tb > 5.5) r.t = "Активация грубая. Боль, потеря контроля и риск для корней. Держись 3–5° на зуб.";
  if (sc === "open") { if (el === "front") r.front = lerp(-4, tb > 5.5 ? .5 : 2, act); else r.front = -4 - 1.6 * act; if (!r.t) r.t = ok ? "Боковые выпрямились, эластики удержали резцы, прикус закрылся." : "Боковые выпрямились, но спереди тянуть некому. Реакция ушла на резцы, и прикус открылся сильнее."; }
  if (sc === "vera") { if (el === "side") { r.back = lerp(1.7, 0, act); r.front = lerp(4, 2, act); } else if (el === "front") r.front = 4 + 1.5; else if (el === "none") { r.back = 1.5; r.front = 3; } else r.back = 1.2; if (!r.t) r.t = ok ? "Боковые экструзировались навстречу друг другу, щель закрылась, а высота и ThP остались." : el === "front" ? "Тяга спереди углубила прикус, а сзади щель осталась." : el === "none" ? "Дуга активна, но боковые зубы никто не тянет друг к другу: щель на месте." : "Сагиттальная тяга почти не закрывает щель сзади. Нужна вертикальная на боковых."; }
  if (sc === "three") { if (el === "three") { r.sag = lerp(-2.5, 1.8, act); r.front = lerp(1, 2, act); } else if (el === "none") { r.front = -1.5 * act; } else if (el === "two") r.sag = -4; if (!r.t) r.t = ok ? "Нижние боковые выпрямились дистально, резцы вышли из обратного перекрытия." : el === "two" ? "Тяга II класса ведёт нижнюю челюсть вперёд: стало хуже." : "Без тяги III класса обратное перекрытие останется."; }
  return r;
}
async function playMPD(only, story) {
  let sc = only || "open", tb = 0, el = "none", p = 0, run = false, res = null; const m = UI.mini("Как работает МПД"), stop = m.closed.then(() => null);
  const st = m.canvas((c, s) => {
    const S = MPD_SC[sc], R = res || { tip: S.tip, front: S.front, back: S.back, sag: S.sag || 0 }, e = ease(p), v = q => lerp(q === "sag" ? S.sag || 0 : S[q], R[q], e), k = Math.min((s.w - 20) / 60, (s.h - 20) / 40), x0 = (s.w - 57.2 * k) / 2, cy = s.h / 2;
    c.fillStyle = "#ffe6a8"; c.fillRect(0, 0, s.w, s.h); const up = [], lo = [];
    for (const [arr, sp, u] of [[up, UP_SPEC, 1], [lo, LO_SPEC, -1]]) {
      let x = x0 + 57.2 * k + (u < 0 ? (v("sag") > 0 ? -1.5 : -1) * k * 1.2 - v("sag") * k * .7 : 0); for (let n = 1; n <= 7; n++) { const [kd, w, hh] = sp[n]; x -= w * k / 2; const f = clamp((n - 1) / 4, 0, 1), over = lerp(v("front"), v("back") > 0 ? -v("back") : 1.2, f ** 1.1), y = cy + u * over / 2 * k, tip = n >= 4 ? v("tip") * (sc === "three" && u > 0 ? .3 : 1) : 0; arr.push({ n, kd, x, y, w, hh, a: tip * RAD, u }); x -= w * k / 2; }
    }
    // десны
    for (const [arr, u] of [[lo, -1], [up, 1]]) { for (const t of arr) { c.save(); c.translate(t.x, t.y - u * t.hh * k); c.rotate(t.a * u); drawCrown(c, t.kd, 0, u * t.hh * k, t.w, t.hh, k, { up: u }); c.restore(); }
      c.fillStyle = "#f2818a"; c.strokeStyle = "#d9606c"; c.lineWidth = 2; c.beginPath(); c.moveTo(s.w + 20, cy - u * 90 * k); arr.forEach((t, i) => { const g = t.y - u * t.hh * k, a = t.x + t.w * k / 2, b = t.x - t.w * k / 2; if (!i) c.lineTo(s.w + 20, g + u * 2 * k); c.lineTo(a, g + u * 2.3 * k); c.bezierCurveTo(a - t.w * k * .12, g - u * .4 * k, b + t.w * k * .12, g - u * .4 * k, b, g + u * 2.3 * k); }); c.lineTo(-20, arr[6].y - u * 5 * k); c.lineTo(-20, cy - u * 90 * k); c.closePath(); c.fill(); c.stroke(); }
    // дуги
    const H = { 1: 4.5, 2: 4.3, 3: 4.6, 4: 4, 5: 3.6, 6: 3.2, 7: 2.9 }; const slot = t => { const r = t.hh - H[t.n], a = t.a * t.u; return [t.x - Math.sin(a) * t.u * r * k, t.y - t.u * t.hh * k + Math.cos(a) * t.u * r * k]; };
    for (const arr of [up, lo]) { const P = []; arr.forEach((t, i) => { const q = slot(t); P.push(q); const nx = arr[i + 1]; if (nx && t.n >= 2) { const z = slot(nx), mx = (q[0] + z[0]) / 2, my = (q[1] + z[1]) / 2, u = t.u; [[.6, 0], [.6, 2], [3, 2.1], [3, 3.4], [-.6, 3.4], [-.6, 0]].forEach(([dx, dy]) => P.push([mx + dx * k, my - u * dy * k])); } }); strokeWire(c, P, z => z, Math.max(2.5, k * .42)); arr.forEach(t => { const q = slot(t); c.save(); c.translate(...q); c.rotate(t.a * t.u); drawBracket(c, 0, 0, k * .9, { w: t.n > 5 ? 3.8 : 2.8, lig: Save.d.lig }); c.restore(); }); }
    // эластики
    const E = { front: [[2, 3, 3, 2]], side: [[4, 5, 5, 4], [6, 6]], two: [[3, 6]], three: [[6, 3]] }[el] || []; c.strokeStyle = "#ff5b4a"; c.lineWidth = Math.max(3, k * .55); c.lineJoin = "round"; for (const q of E) { c.beginPath(); const pt = q.length === 2 ? [slot(up[q[0] - 1]), slot(lo[q[1] - 1])] : [slot(up[q[0] - 1]), slot(up[q[1] - 1]), slot(lo[q[2] - 1]), slot(lo[q[3] - 1])]; pt.forEach((z, i) => c[i ? "lineTo" : "moveTo"](...z)); c.closePath(); c.stroke(); }
    const fr = v("front"); pill(c, fr < 0 ? `Спереди открыт на ${ru(-fr)} мм` : `Перекрытие ${ru(fr)} мм`, s.w - 80, 22, { bg: fr < 0 || fr > 3 ? "#b0322c" : "#1f7f4d", maxW: s.w }); if (sc === "vera") pill(c, `Щель сзади ${ru(v("back"))} мм`, 12, 22, { left: true, bg: v("back") > .3 ? "#b0322c" : "#1f7f4d" }); if (tb && !run && !res) { c.strokeStyle = "#2f5bff"; c.lineWidth = 3; for (const arr of [up, lo]) for (const t of arr.slice(3)) { const q = slot(t), r = 2.6 * k, a0 = t.u > 0 ? -2.2 : 2.2; c.beginPath(); c.arc(q[0], q[1], r, a0, a0 - t.u * (.4 + tb * .16), t.u > 0); c.stroke(); } }
  });
  st.tick = dt => { if (run && p < 1) { p = Math.min(1, p + dt / 2.2); return true; } }; let won = false;
  for (;;) {
    const act = await Promise.race([stop, new Promise(r => {
      const draw = () => { const out = h("b", `${ru(tb, 0)}°`); m.set(only ? null : h("div.dirs", Object.keys(MPD_SC).map(q => h("button.opt.sm" + (q === sc ? ".sel" : ""), { onclick: () => { sc = q; res = null; p = 0; run = false; st.dirty = true; draw(); } }, MPD_SC[q].n))), h("p", MPD_SC[sc].d), h("label.rng", h("span", "Tip-back на каждый боковой зуб"), out, h("input", { type: "range", id: "tb", min: 0, max: 10, value: tb, oninput: e => { tb = +e.target.value; out.textContent = `${tb}°`; res = null; p = 0; run = false; st.dirty = true; } })), h("div.dirs", Object.keys(ELS).map(q => h("button.opt.sm" + (q === el ? ".sel" : ""), { onclick: () => { el = q; Snd.tap(); res = null; p = 0; run = false; st.dirty = true; draw(); } }, ELS[q]))), h("div.row", UI.btn("Прошло 3 месяца", () => r("run"), "main"))); }; draw();
    })]); if (!act) return won || null;
    res = mpdResult(sc, tb, el); p = 0; run = true; await wait(REDUCED ? 100 : 2300); if (!m.alive) return won || null; Quiz.score({}, res.ok); won = won || res.ok;
    m.set(h("h3", res.ok ? "Сработало" : "Не то"), h("p", res.t), res.ok && !story ? h("p.hint", "Это игровая модель по обзору MEAW и общим правилам. Протокол сверь со своей лекцией по МПД.") : null, res.ok ? UI.links(["meaw"]) : null, h("div.row", res.ok ? UI.btn(story ? "Забрать дугу" : "Готово", () => m.close(true), "main") : null, UI.btn(res.ok ? "Поэкспериментировать" : "Попробовать иначе", () => again(), res.ok ? "" : "main"))); let again; const v = await Promise.race([m.closed.then(() => "end"), new Promise(r => again = () => r("again"))]); if (v === "end") return won || null; res = null; p = 0; run = false; st.dirty = true;
  }
}
