"use strict";
// ---------- Мини-игра ТРГ: точки → углы → вывод ----------
const CEPH_POINTS = [
  ["S", "Sella", "Центр турецкого седла. Ищи чашу в середине основания черепа, точка — в её центре."],
  ["N", "Nasion", "Самая передняя точка лобно-носового шва: лоб переходит в носовую кость."],
  ["Po", "Porion", "Верхняя точка наружного слухового прохода, тёмного овала перед мыщелком."],
  ["Or", "Orbitale", "Самая нижняя точка края глазницы."],
  ["ANS", "Передняя носовая ость", "Кончик костного шипа под носом, перед твёрдым нёбом."],
  ["PNS", "Задняя носовая ость", "Задний конец твёрдого нёба."],
  ["A", "Точка A", "Самое глубокое место вогнутости между ANS и альвеолой верхних резцов."],
  ["B", "Точка B", "Самое глубокое место вогнутости между альвеолой нижних резцов и подбородком."],
  ["Go", "Gonion", "Угол нижней челюсти: где задний край ветви переходит в нижний край."],
  ["Me", "Menton", "Самая нижняя точка симфиза подбородка."],
];
const CEPH_MEAS = [
  { k: "SNA", n: "SNA", u: "°", lo: 80, hi: 84, w: "Верхняя челюсть относительно основания черепа.", t: ["Верхняя челюсть стоит сзади.", "Верхняя челюсть на месте.", "Верхняя челюсть впереди."] },
  { k: "SNB", n: "SNB", u: "°", lo: 78, hi: 82, w: "Нижняя челюсть относительно основания черепа.", t: ["Нижняя челюсть стоит сзади.", "Нижняя челюсть на месте.", "Нижняя челюсть впереди."] },
  { k: "ANB", n: "ANB", u: "°", lo: 0, hi: 4, w: "Разность SNA и SNB: как челюсти стоят друг к другу.", t: ["Скелетный III класс.", "Скелетный I класс.", "Скелетный II класс."] },
  { k: "MP", n: "FH–MP", u: "°", lo: 21, hi: 29, w: "Наклон плоскости нижней челюсти к франкфуртской горизонтали.", t: ["Плоскость пологая: горизонтальный рост.", "Нейтральный рост.", "Плоскость крутая: вертикальный рост."] },
  { k: "LF", n: "Нижняя треть лица", u: "%", lo: 53, hi: 57, w: "ANS–Me от всей высоты N–Me.", t: ["Нижняя треть уменьшена, высоты прикуса не хватает.", "Высота гармонична.", "Нижняя треть увеличена, лицо длинное."] },
  { k: "ODI", n: "ODI", u: "°", lo: 68.5, hi: 80.5, w: "Угол AB–MP плюс угол нёбной плоскости к FH. Если нёбная плоскость спереди поднята, её угол вычитают.", t: ["Склонность к открытому прикусу.", "Вертикаль в норме.", "Склонность к глубокому прикусу."] },
  { k: "APDI", n: "APDI", u: "°", lo: 77.6, hi: 85.2, w: "Линия AB к нёбной плоскости: сагитталь по Kim.", t: ["Склонность ко II классу.", "Сагитталь в норме.", "Склонность к III классу."] },
];
const VERA_CEPH = { SNA: 82, SNB: 76, MP: 20, LF: .52, OB: 6, PP: 1 };
function randomCeph() {
  const cl = pick([1, 2, 3]), v = pick(["low", "mid", "high"]), SNA = 80 + Math.random() * 4 + (cl === 3 ? -2 : 0), ANB = cl === 1 ? 1 + Math.random() * 2 : cl === 2 ? 5.5 + Math.random() * 2 : -2 - Math.random() * 2;
  return { SNA, SNB: SNA - ANB, MP: v === "low" ? 16 + Math.random() * 3 : v === "mid" ? 24 + Math.random() * 3 : 33 + Math.random() * 4, LF: v === "low" ? .505 + Math.random() * .015 : v === "mid" ? .55 : .585 + Math.random() * .015, OB: v === "low" ? 5 : v === "mid" ? 2.5 : -2, PP: v === "high" ? -2 : v === "low" ? 1 : 0 };
}
async function playCeph(o = {}) {
  const story = !!o.story, L = cephLandmarks(story ? VERA_CEPH : randomCeph()), m = UI.mini(story ? "ТРГ Веры" : "ТРГ: новый снимок", { dark: true }), P = {};
  let img = null, view = null, cur = null, pos = null, show = null, ghost = null, held = false, reveal = 0, zoomed = null;
  const st = m.canvas((c, s) => {
    const V = view; c.fillStyle = "#04070b"; c.fillRect(0, 0, s.w, s.h); if (img) c.drawImage(img, V.x, V.y, CEPH_BOX.w * V.k, CEPH_BOX.h * V.k);
    const T = p => [V.x + (p[0] - CEPH_BOX.x) * V.k, V.y + (p[1] - CEPH_BOX.y) * V.k];
    const ln = (a, b, col, ext = 0) => { a = T(a); b = T(b); const d = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(...d) || 1; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a[0] - d[0] / n * ext, a[1] - d[1] / n * ext); c.lineTo(b[0] + d[0] / n * ext, b[1] + d[1] / n * ext); c.stroke(); };
    if (show) {
      const r = "#ff7a6b", b = "#7ccdf0", y = "#ffc53d", K = { SNA: () => { ln(P.S, P.N, b, 14); ln(P.N, P.A, r, 14); }, SNB: () => { ln(P.S, P.N, b, 14); ln(P.N, P.B, y, 14); }, ANB: () => { ln(P.N, P.A, r, 14); ln(P.N, P.B, y, 14); }, MP: () => { ln(P.Po, P.Or, b, 60); ln(P.Go, P.Me, y, 40); }, ODI: () => { ln(P.A, P.B, r, 60); ln(P.Go, P.Me, y, 40); ln(P.PNS, P.ANS, b, 20); }, APDI: () => { ln(P.A, P.B, r, 60); ln(P.PNS, P.ANS, b, 40); },
        LF: () => { const x = CEPH_BOX.x + CEPH_BOX.w - 14; for (const [a, q, col] of [[P.N, P.ANS, b], [P.ANS, P.Me, r]]) { ln([x, a[1]], [x, q[1]], col); ln([a[0], a[1]], [x + 4, a[1]], "rgba(255,255,255,.35)"); ln([q[0], q[1]], [x + 4, q[1]], "rgba(255,255,255,.35)"); } } };
      K[show]();
    }
    for (const n in P) { const p = T(P[n]); c.beginPath(); c.arc(p[0], p[1], 4.5, 0, 7); c.fillStyle = "#ffc53d"; c.fill(); c.lineWidth = 1.5; c.strokeStyle = "#04070b"; c.stroke(); c.font = `600 13px ${FONT}`; c.textBaseline = "alphabetic"; c.textAlign = "left"; c.lineWidth = 3; c.strokeText(n, p[0] + 7, p[1] - 6); c.fillStyle = "#fff"; c.fillText(n, p[0] + 7, p[1] - 6); }
    if (ghost) { const p = T(ghost); c.strokeStyle = "#5be0a0"; c.lineWidth = 2.5; c.beginPath(); c.arc(p[0], p[1], 2 * V.k + 3, 0, 7); c.stroke(); }
    if (reveal > 0 && cur) { const p = T(L[cur]); c.strokeStyle = `rgba(124,205,240,${.5 + .5 * Math.sin(performance.now() / 160)})`; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], 34, 0, 7); c.stroke(); }
    if (pos) {
      const p = T(pos), q = (x, y, l) => { c.beginPath(); c.moveTo(x - l, y); c.lineTo(x - 4, y); c.moveTo(x + 4, y); c.lineTo(x + l, y); c.moveTo(x, y - l); c.lineTo(x, y - 4); c.moveTo(x, y + 4); c.lineTo(x, y + l); c.stroke(); };
      c.strokeStyle = "#ff5b4a"; c.lineWidth = 2.5; q(p[0], p[1], 15); c.beginPath(); c.arc(p[0], p[1], 1.8, 0, 7); c.fillStyle = "#fff"; c.fill();
      const R = Math.min(74, s.w * .19), lx = p[0] < s.w / 2 ? s.w - R - 12 : R + 12, ly = R + 12, z = 3.1; // лупа
      c.save(); c.beginPath(); c.arc(lx, ly, R, 0, 7); c.fillStyle = "#04070b"; c.fill(); c.clip(); if (img) { const iw = CEPH_BOX.w * V.k * z, ih = CEPH_BOX.h * V.k * z; c.drawImage(img, lx - (pos[0] - CEPH_BOX.x) * V.k * z, ly - (pos[1] - CEPH_BOX.y) * V.k * z, iw, ih); } c.strokeStyle = "#ff5b4a"; c.lineWidth = 2; q(lx, ly, 22); c.restore(); c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(lx, ly, R, 0, 7); c.stroke();
    }
  });
  const fit = () => { const pad = 6, k = Math.min((st.w - pad * 2) / CEPH_BOX.w, (st.h - pad * 2) / CEPH_BOX.h); view = { k, x: (st.w - CEPH_BOX.w * k) / 2, y: (st.h - CEPH_BOX.h * k) / 2 }; const q = Math.min(k * st.dpr * 1.8, 6); img = document.createElement("canvas"); img.width = CEPH_BOX.w * q; img.height = CEPH_BOX.h * q; const c = img.getContext("2d"); c.scale(q, q); c.translate(-CEPH_BOX.x, -CEPH_BOX.y); drawCeph(c, L, 3); st.dirty = true; };
  st.onsize = fit; if (st.w) fit();
  st.tick = dt => { if (reveal > 0) { reveal -= dt; return true; } };
  const inv = (x, y) => [clamp((x - view.x) / view.k, 0, CEPH_BOX.w) + CEPH_BOX.x, clamp((y - view.y) / view.k, 0, CEPH_BOX.h) + CEPH_BOX.y];
  st.on.down = (x, y, e) => { if (!cur) return; held = e.pointerType === "touch" ? 42 : 0; pos = inv(x, y - held); };
  st.on.move = (x, y) => { if (cur) pos = inv(x, y - held); };
  let errs = [], tries = 0;
  m.set(h("p", story ? "Снимок Веры. Поставь десять точек, игра посчитает углы по твоим точкам. Ошибёшься с точкой — ошибёшься и с диагнозом." : "Случайный пациент. Поставь точки, прочитай углы и сделай вывод."), h("p.hint", "Веди пальцем или мышью: лупа покажет место точнее. Допуск 4 мм, отлично — до 2 мм.")); await Promise.race([m.next("Начать"), m.closed]); if (!m.alive) return null;
  for (let i = 0; i < CEPH_POINTS.length; i++) {
    const [k, name, hint] = CEPH_POINTS[i]; cur = k; pos = null; ghost = null; tries = 0;
    await new Promise(res => {
      const msg = h("p.hint"), put = UI.btn("Поставить точку", () => {
        if (!pos) { msg.textContent = "Сначала укажи место на снимке."; return; }
        const d = Math.hypot(pos[0] - L[k][0], pos[1] - L[k][1]);
        if (d <= 4) { P[k] = pos; ghost = L[k]; pos = null; cur = null; errs.push(d); Snd.ok(); st.dirty = true; msg.textContent = d <= 2 ? `Отлично: ${ru(d)} мм от эталона.` : `Принято: ${ru(d)} мм от эталона, зелёный круг.`; put.disabled = true; setTimeout(res, d <= 2 ? 550 : 1000); }
        else { tries++; Snd.no(); const dx = L[k][0] - pos[0], dy = L[k][1] - pos[1]; msg.textContent = `Мимо на ${ru(d, 0)} мм. Ищи ${Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "правее" : "левее") : (dy > 0 ? "ниже" : "выше")}.`; if (tries > 1) reveal = 2.5; }
      }, "main");
      m.set(h("div.dots", CEPH_POINTS.map((q, j) => h("i" + (j < i ? ".done" : j === i ? ".on" : "")))), h("h3", `${k} — ${name}`), h("p", hint), msg, h("div.row", put, UI.btn("Подсказать место", () => { reveal = 3; tries++; })));
      m.closed.then(res);
    });
    if (!m.alive) return null;
  }
  ghost = null; cur = null; const V = cephMeasure(P), R = cephMeasure(L), avg = errs.reduce((a, b) => a + b) / errs.length; let ok = 0; const table = h("table.meas.run");
  for (const q of CEPH_MEAS) {
    show = q.k; st.dirty = true; const v = V[q.k], c = v < q.lo ? 0 : v > q.hi ? 2 : 1, z = h("div");
    const res = await Promise.race([m.closed.then(() => null), new Promise(r => { m.set(table, h("h3", q.n + " = " + ru(v) + q.u), h("p", q.w), story ? h("p.hint", `Норма ${ru(q.lo, q.lo % 1 ? 1 : 0)}–${ru(q.hi, q.hi % 1 ? 1 : 0)}${q.u}`) : null, z); Quiz.render(z, { text: "Как оценишь?", o: ["Уменьшен", "Норма", "Увеличен"], right: c, why: [], e: q.t[c] + (story ? "" : ` Норма ${ru(q.lo, q.lo % 1 ? 1 : 0)}–${ru(q.hi, q.hi % 1 ? 1 : 0)}${q.u}.`) }, { keep: true, done: r }); })]);
    if (res === null) return null; if (res) ok++; table.append(h("tr", h("td", q.n), h("td", ru(v) + q.u), h("td" + (c === 1 ? "" : ".off"), ["меньше нормы", "норма", "больше нормы"][c]))); const cm = R[q.k]; if (Math.abs(cm - v) > 2.5) table.lastChild.append(h("td.off", `эталон ${ru(cm)}`));
  }
  show = "ANB"; st.dirty = true;
  const cls = V.ANB > 4 ? 0 : V.ANB < 0 ? 2 : 1, ver = V.LF < 53 || V.ODI > 80.5 ? 0 : V.LF > 57 || V.ODI < 68.5 ? 2 : 1, CL = ["Скелетный II класс", "Скелетный I класс", "Скелетный III класс"], VE = ["Склонность к глубокому прикусу, высоты не хватает", "Вертикаль в норме", "Склонность к открытому прикусу, высота увеличена"];
  const a1 = await Promise.race([m.closed.then(() => null), new Promise(r => { const z = h("div"); m.set(table, z); Quiz.render(z, { text: "Собери вывод. Сагитталь:", o: CL, right: cls, why: [], e: `ANB ${ru(V.ANB)}°, APDI ${ru(V.APDI)}°.` }, { keep: true, done: r }); })]); if (a1 === null) return null;
  show = "LF"; st.dirty = true; const a2 = await Promise.race([m.closed.then(() => null), new Promise(r => { const z = h("div"); m.set(table, z); Quiz.render(z, { text: "Вертикаль:", o: VE, right: ver, why: [], e: `Нижняя треть ${ru(V.LF)}%, ODI ${ru(V.ODI)}°, FH–MP ${ru(V.MP)}°.` }, { keep: true, done: r }); })]); if (a2 === null) return null;
  if (story) { const a3 = await Promise.race([m.closed.then(() => null), new Promise(r => { const z = h("div"); m.set(table, z); Quiz.render(z, { text: "Как из этого следует движение?", o: ["Челюсть вести вперёд и вниз, а сзади строить высоту экструзией боковых", "Интрудировать все боковые зубы", "Ретрагировать верхнюю челюсть", "Удалить четыре премоляра и закрыть промежутки"], why: [null, "Высоты и так не хватает: интрузия боковых сделает прикус ещё глубже.", "SNA в норме, верхняя челюсть стоит правильно.", "Нижняя треть уменьшена, места по вертикали мало. Удаление углубит прикус."], e: "II класс, глубокий прикус, нижняя треть уменьшена. По свитку «Опора: рост и нагрузка» при II классе сзади не хватает высоты, а мыщелок сдавлен." }, { done: r }); })]); if (a3 === null) return null; }
  table.classList.remove("run"); m.set(h("h3", `Точность точек: ${ru(avg)} мм`), h("p", `Углов прочитано верно: ${ok} из ${CEPH_MEAS.length}.`), table, h("p.hint", "Нормы взяты из общей литературы. Если в твоей лекции другие, пришли её, и я заменю."), UI.links(["odi", "odi2"]));
  await Promise.race([m.next(story ? "Записать в карту" : "Готово"), m.closed]); const res = { V, avg, ok }; if (m.alive) m.close(); return res;
}
