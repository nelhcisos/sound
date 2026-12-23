"use strict";
// ---------- Мини-игры рентген-кабинета ----------
// Случаи по лекции Комолова о смещениях диска. h — час заднего утолщения при закрытом рте, rep — доля пути, на которой диск встаёт на место
const MR_CASES = {
  norm: { n: "Норма", h: 11.4, X: 10.5, say: "Щелчков и боли нет, рот открывается свободно.", e: "Заднее утолщение на 11–12 часах, при открывании диск идёт вместе с головкой." },
  smallRed: { n: "Малое вентральное смещение с репозицией", h: 10, X: 10.5, rep: .3, say: "Ранний щелчок при открывании и закрывании, боли нет.", e: "9–11 часов: диск ещё на суставной поверхности. На место встаёт в первой трети пути. Репозиционный потенциал высокий." },
  smallLock: { n: "Малое вентральное смещение без репозиции", h: 10, X: 2.4, f: { fluid: .35 }, say: "Месяц назад рот резко перестал открываться, сильная боль, пациент на нервах.", e: "Острая форма: диск близко, но мышцы в спазме, и головка упирается в заднее утолщение. Рот открывается вращением. Лечится хорошо, если не тянуть." },
  fullRed: { n: "Полное вентральное смещение с репозицией", h: 8.8, X: 10.5, rep: .64, f: { flat: .15 }, say: "Щелчок поздний, почти у конца открывания.", e: "Диск ушёл с суставной поверхности, но у конца пути ещё встаёт на место. Нужен сплинт выше, а смещение на грани перехода в хроническое." },
  fullLock: { n: "Полное вентральное смещение без репозиции", h: 8.3, X: 9, push: .3, f: { flat: .3, osteo: .5, fluid: .3 }, say: "Жалоб нет, нашли случайно перед брекетами. Раньше щёлкало.", e: "Хроническая форма. Диск ездит впереди головки и на место почти никогда не возвращается, даже на сплинте. Часто без симптомов." },
  perf: { n: "Полное смещение без репозиции с перфорацией", h: 8.2, X: 8.500, push: .3, f: { flat: .5, osteo: .7, fluid: .9 }, open: { perf: 1 }, say: "«Как будто песок в суставе»: скрип при каждом движении.", e: "Биламинарная зона протёрлась. Перфорацию видно только при открытом рте: по жидкости и в верхней, и в нижней камере. Скрип — это крепитация." },
};
const smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function mrAt(cs, u, seq, seed) { // состояние среза при открывании u = 0…1
  const x = cs.X * u, on = 11.4 + (trackA(0) - trackA(x)) * DEG / 30; let hr = cs.h > 11 ? on : cs.h - (cs.push || 0) * u; if (cs.rep) hr = lerp(cs.h, on, smooth01((u - cs.rep) / .07)); const f = { ...(cs.f || {}) }; if (cs.h < 11 && !cs.rep) f.fold = u * .7; if (cs.open && u > .75) Object.assign(f, cs.open);
  return { x, hr, seq, f, seed };
}
const mrTag = (c, t, x, y) => pill(c, t, x, y, { left: true, bg: "rgba(8,14,34,.82)" });
const SEQ_HINT = { T1: "T1: жир и костный мозг светлые, жидкость тёмная. Анатомия видна хорошо.", PD: "PD: рабочий режим для диска, анатомия без искажений.", T2: "T2: светится жидкость, а ткани темнеют.", FS: "PD FatSat: жир погашен, ярко горят отёк и жидкость." };
const seqBar = (get, set) => { const row = h("div.seqs", { role: "group", "aria-label": "Режим МРТ" }, ["T1", "PD", "T2", "FS"].map(k => h("button.opt.sm" + (get() === k ? ".sel" : ""), { "data-s": k, onclick: e => { Snd.tap(); set(k); row.querySelectorAll("button").forEach(b => b.classList.toggle("sel", b.dataset.s === k)); } }, MR_SEQ[k].n))); return row; };

// подсказка под ползунком: показать и докрутить панель, чтобы её не закрывала кнопка
const tellIn = (el, t) => { el.textContent = t; const sc = el.closest(".side"); if (sc) requestAnimationFrame(() => { sc.scrollTop = sc.scrollHeight; }); };

// Станция врача: режим → циферблат → открывание рта → тип смещения
async function playMRI(o = {}) {
  const m = UI.mini(o.story ? "МРТ сустава Веры" : "Станция: МРТ сустава", { dark: true }), stop = never(m); let last = o.last;
  for (;;) {
    const key = o.story ? "smallRed" : pick(Object.keys(MR_CASES).filter(k => k !== last)), cs = o.story ? { ...MR_CASES.smallRed, rep: .4, say: "Щёлкает слева, когда Вера ест яблоко. Боли нет." } : MR_CASES[key], seed = 2 + Math.floor(Math.random() * 90); last = key;
    let seq = "T2", mode = "seq", hr = 12, u = 0, on = null, geo = null, drag = false, fails = 0; const wideOpen = () => mode === "open" || mode === "end";
    const st = m.canvas((c, s) => {
      c.fillStyle = "#04070b"; c.fillRect(0, 0, s.w, s.h); const two = wideOpen(), g = 8, w = two ? (s.w - g * 3) / 2 : s.w - g * 2, hh = s.h - g * 2;
      geo = drawMR(c, g, g, w, hh, mrAt(cs, 0, seq, seed), { r: 14, lines: mode === "end" }); mrTag(c, two ? "Рот закрыт" : `${MR_SEQ[seq].n}, рот закрыт`, g + 12, g + 20);
      if (mode === "clock") { const q = geo.T(0, 0), R = geo.k * 9.4; mrClock(c, 0, 0, { x: q[0], y: q[1], r: R }); const a = -Math.PI / 2 - (12 - hr) * 30 * RAD; c.strokeStyle = "#ffc53d"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(...q); c.lineTo(q[0] + Math.cos(a) * R * .8, q[1] + Math.sin(a) * R * .8); c.stroke(); c.fillStyle = "#ffc53d"; c.beginPath(); c.arc(q[0] + Math.cos(a) * R * .8, q[1] + Math.sin(a) * R * .8, 11, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.stroke(); }
      if (two) { drawMR(c, g * 2 + w, g, w, hh, mrAt(cs, u, seq, seed + 1), { r: 14, lines: mode === "end" }); mrTag(c, u < .05 ? "Открой рот ползунком" : `Открывание ${Math.round(u * 100)}%`, g * 2 + w + 12, g + 20); }
      c.fillStyle = "rgba(255,255,255,.8)"; c.font = `600 12px ${FONT}`; c.textBaseline = "alphabetic"; c.textAlign = "left"; c.fillText("← вперёд", g + 14, s.h - g - 12);
    });
    const put = v => { hr = clamp(v, 7.5, 12.5); st.dirty = true; const r = $("#hr"); if (r) { r.value = hr; r.previousSibling.textContent = `${ru(hr)} ч`; } }, turn = (x, y) => { if (mode !== "clock") return; const q = geo.T(0, 0); put(12 + (Math.atan2(y - q[1], x - q[0]) + Math.PI / 2) * DEG / 30 + (Math.atan2(y - q[1], x - q[0]) > Math.PI / 2 ? -12 : 0)); }; st.on.down = turn; st.on.move = turn;
    window.MRG = () => ({ key, hr: cs.h, mode }); const bar = () => seqBar(() => seq, k => { seq = k; st.dirty = true; hint && (hint.textContent = SEQ_HINT[k]); }); let hint = h("p.hint", SEQ_HINT[seq]);
    const step = body => Promise.race([stop, new Promise(body)]);
    // 1. режим
    let r = await step(res => { const msg = h("p.hint"); m.set(h("h3", "Выбери режим, чтобы найти диск"), h("p", o.story ? "Томограф отснял Веру в нескольких режимах. Диск надо искать там, где анатомия не искажена." : `Жалобы: ${cs.say}`), bar(), hint, msg, h("div.row", UI.btn("Искать диск здесь", () => { const ok = seq === "PD" || seq === "T1"; if (!ok) { fails++; Snd.no(); tellIn(msg, "Здесь сигнал утрирован: жидкость и отёк кричат, а край диска легко принять не за то. Возьми PD или T1."); return; } Quiz.score({}, !fails); res(true); }, "main"))); }); if (r === null) return null;
    // 2. циферблат
    mode = "clock"; st.dirty = true; fails = 0; r = await step(res => { const msg = h("p.hint", "Диск темнее окружающих тканей и похож на бабочку. Его заднее утолщение — то, что ближе к уху.");
      m.set(h("h3", "На скольких часах заднее утолщение?"), h("p", "Методика Orsini: центр циферблата в головке, 12 часов вверх, 9 часов вперёд. Веди стрелку к заднему краю диска."), bar(), h("label.rng", h("span", "Стрелка"), h("b", "12,0 ч"), h("input", { type: "range", id: "hr", min: 7.5, max: 12.5, step: .1, value: 12, oninput: e => put(+e.target.value) })), msg, h("div.row", UI.btn("Записать", () => { const d = Math.abs(hr - cs.h); if (d <= .55) { Quiz.score({}, !fails); Snd.ok(); res(true); } else { if (++fails === 1) Snd.no(); tellIn(msg, fails > 2 ? `Смотри на ${ru(cs.h, 0)} часов: там задний край диска.` : hr > cs.h ? "Диск лежит дальше вперёд. Ищи тёмную бабочку впереди головки." : "Слишком далеко вперёд, это уже передний край или мышца."); } }, "main"))); put(12); }); if (r === null) return null;
    // 3. открытый рот
    mode = "open"; u = 0; st.dirty = true; r = await step(res => { let far = 0, was = null; const ask = h("div.row", { hidden: true }), msg = h("p.hint", cs.X < 5 ? "Головка идёт туго." : "Следи, где диск относительно головки."), out = h("b", "0%");
      m.set(h("h3", "Открой пациенту рот"), h("p", "Снимок при закрытом рте не скажет, возвращается ли диск. Доведи открывание до конца."), h("label.rng", h("span", "Открывание"), out, h("input", { type: "range", id: "mo", min: 0, max: 100, value: 0, oninput: e => { u = e.target.value / 100; out.textContent = e.target.value + "%"; const q = cs.rep && u > cs.rep + .04; if (was !== null && q !== was) { Snd.click(); tellIn(msg, q ? "Щелчок: диск заскочил на головку." : "Щелчок: диск снова соскочил вперёд."); } was = !!q; far = Math.max(far, u); if (far > .95) ask.hidden = false; st.dirty = true; } })), msg, bar(), ask);
      const say = v => { const right = !!cs.rep, isN = cs.h > 11; if (isN ? v === 2 : v === (right ? 1 : 0)) { Quiz.score({}, true); res(true); } else { Quiz.score({}, false); tellIn(msg, isN ? "Диск и не уходил: он был на месте с самого начала." : right ? "Посмотри ещё раз около щелчка: диск встаёт между головкой и бугорком." : "Диск так и остался впереди головки."); } }; ask.append(UI.btn("Диск вернулся", () => say(1), "main"), UI.btn("Не вернулся", () => say(0)), UI.btn("Не смещался", () => say(2))); }); if (r === null) return null;
    // 4. диагноз
    mode = "end"; u = 1; st.dirty = true; const wrong = shuffle(Object.keys(MR_CASES).filter(k => k !== key)).slice(0, 3);
    r = await Promise.race([stop, m.ask({ text: `Жалобы: ${cs.say} Что пишем в заключении?`, o: [cs.n, ...wrong.map(k => MR_CASES[k].n)], why: [null, ...wrong.map(k => `Там было бы так: ${MR_CASES[k].e[0].toLowerCase() + MR_CASES[k].e.slice(1)}`)], e: cs.e, ch: "K5" })]); if (r === null) return null;
    if (o.story) { r = await Promise.race([stop, m.ask({ text: "Диск Веры на 10 часах, при открывании встаёт на место. Что это даёт плану?", o: ["Диск можно вернуть: ищем положение, где он держится", "Сустав здоров, сразу брекеты", "Диск потерян навсегда", "Нужна операция"], why: [null, "10 часов — это уже смещение, норма 11–12.", "Без репозиции остаётся полное хроническое смещение, а здесь диск встаёт.", "До операции сначала расслабляют мышцы и ставят сплинт."], e: "Малое смещение с репозицией лечится лучше всего. Точное положение найдём на кондилографе.", ch: "K5" })]); if (r === null) return null; m.close(); return { ok: true }; }
    m.set(h("h3", cs.n), h("p", cs.e), h("p.hint", "Контуры на снимке: красный — диск, голубой — головка, жёлтый — ямка и бугорок."), h("div.row", UI.btn("Ещё случай", () => m.next1(true), "main"), UI.btn("Хватит", () => m.close()))); r = await Promise.race([stop, new Promise(q => m.next1 = q)]); if (r === null) return null; st.kill(); m.stage.replaceChildren();
  }
}

// Томограф: план срезов → наборы → сканирование
async function playScan(o = {}) {
  const m = UI.mini(o.story ? "МРТ Веры: план срезов" : "Томограф: план срезов", { dark: true }), stop = never(m); let kind = "ax", ang = 0, prog = -1, res = null, tm = 0, knock = 0; const im = { ax: mrScout("ax"), fr: mrScout("fr") };
  const st = m.canvas((c, s) => {
    c.fillStyle = "#04070b"; c.fillRect(0, 0, s.w, s.h);
    if (prog >= 0) { const g = 8, two = s.w > s.h * 1.1, w = two ? (s.w - g * 3) / 2 : s.w - 16, hh = two ? s.h - 16 : (s.h - g * 3) / 2; [0, 1].forEach(i => { const p = clamp(prog * 2 - i, 0, 1), x = two ? g + i * (w + g) : g, y = two ? g : g + i * (hh + g); c.save(); c.beginPath(); c.rect(x, y, w, hh * p); c.clip(); if (p) drawMR(c, x, y, w, hh, mrAt({ ...MR_CASES.smallRed, rep: .4 }, i, "PD", 4 + i), { r: 14 }); c.restore(); if (p > 0 && p < 1) { c.fillStyle = "#7ff0bd"; c.fillRect(x, y + hh * p - 2, w, 3); } mrTag(c, i ? "Рот открыт" : "Рот закрыт", x + 12, y + 20); }); return; }
    const q = im[kind], z = Math.min((s.w - 16) / q.width, (s.h - 16) / q.height), x0 = (s.w - q.width * z) / 2, y0 = (s.h - q.height * z) / 2; c.save(); rrect(c, x0, y0, q.width * z, q.height * z, 14); c.clip(); c.imageSmoothingQuality = "high"; c.drawImage(q, x0, y0, q.width * z, q.height * z); c.restore();
    const [cx, cy, L, n, d] = kind === "ax" ? [62, 114, 34, 7, 5] : [128, 88, 58, 7, 9]; c.save(); c.translate(x0 + cx * z, y0 + cy * z); c.rotate(ang * RAD); c.strokeStyle = res ? "#7ff0bd" : "#ffc53d"; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * d * z; c.lineWidth = i === (n - 1) / 2 ? 3 : 1.6; c.beginPath(); c.moveTo(x, -L * z); c.lineTo(x, L * z); c.stroke(); } c.setLineDash([6, 6]); c.lineWidth = 1.5; c.strokeRect(-(n + 1) / 2 * d * z, -L * z, (n + 1) * d * z, L * 2 * z); c.restore();
    mrTag(c, kind === "ax" ? "Аксиальный срез, перёд сверху" : "Фронтальный срез", x0 + 12, y0 + 20);
  });
  let g0 = null; const at0 = (x, y) => { const q = im[kind], z = Math.min((st.w - 16) / q.width, (st.h - 16) / q.height); return Math.atan2(y - ((st.h - q.height * z) / 2 + (kind === "ax" ? 114 : 88) * z), x - ((st.w - q.width * z) / 2 + (kind === "ax" ? 62 : 128) * z)) * DEG; };
  const set = v => { if (res) return; ang = clamp(v, -45, 45); st.dirty = true; const r = $("#pl"); if (r) { r.value = ang; r.previousSibling.textContent = `${ru(ang, 0)}°`; } }; st.on.down = (x, y) => { g0 = [at0(x, y), ang]; }; st.on.move = (x, y) => { if (!g0 || prog >= 0) return; let d = at0(x, y) - g0[0]; d = ((d + 90) % 180 + 180) % 180 - 90; set(g0[1] + d); };
  const plan = (k, start, title, text, good, bad) => Promise.race([stop, new Promise(r => { kind = k; res = null; let fails = 0; const msg = h("p.hint"); m.set(h("h3", title), h("p", text), h("label.rng", h("span", "Поворот пачки"), h("b", "0°"), h("input", { type: "range", id: "pl", min: -45, max: 45, value: start, oninput: e => set(+e.target.value) })), msg, h("div.row", UI.btn("Так и поставить", () => { if (res) return; const ok = Math.abs(ang - good) <= 5; if (ok) { res = true; st.dirty = true; Quiz.score({}, !fails); tellIn(msg, "Пачка стоит верно."); setTimeout(() => r(true), REDUCED ? 60 : 700); } else { if (!fails++) Snd.no(); tellIn(msg, bad(ang)); } }, "main"))); set(start); })]);
  window.MRPL = { ax: MR_AX, fr: 0 };
  let r = await plan("ax", 0, "Косо-сагиттальные срезы", "Смотришь на пациента сверху. Головка стоит под углом. Поверни пачку так, чтобы срезы шли поперёк её длинной оси.", MR_AX, a => a < MR_AX ? "Мало: срезы ещё режут головку наискось, и щель на них будет искажена. Поверни по часовой." : "Перекрутил: срез снова косой."); if (r === null) return null;
  r = await plan("fr", -MR_RAM, "Наклон той же пачки спереди", "Сейчас пачка стоит вдоль ветви челюсти. Поставь её правильно.", 0, a => "Ветвь подвижная, на неё опираться нельзя. Неподвижна ямка: срезы ставят перпендикулярно ей, по анатомической вертикали. Иначе все измерения щели поедут."); if (r === null) return null;
  r = await Promise.race([stop, m.ask({ text: "Срезы стоят. В каком положении снимаем?", o: ["Рот закрыт, затем часть режимов повторить с открытым ртом", "Только рот закрыт", "Только рот открыт", "Рот приоткрыт на 5 мм"], why: [null, "Не увидишь ни репозиции, ни перфорации.", "Не узнаешь, где диск лежит в покое.", "Это ни покой, ни полный путь."], e: "Репозицию и перфорацию биламинарной зоны оценивают только при открытом рте. Планировка срезов в обоих положениях одна и та же.", ch: "K2" })]); if (r === null) return null;
  m.title("Идёт сканирование"); prog = 0; m.set(h("h3", "Не двигаться"), h("p", "Стук идёт от градиентных катушек: они быстро переключаются. Излучения здесь нет."), h("p.hint", "Сначала рот закрыт, потом с открытым ртом.")); st.tick = dt => { if (prog < 1) { prog = Math.min(1, prog + dt * (REDUCED ? 3 : .3)); tm += dt; if (tm > knock) { knock = tm + .13; Snd.tone(prog < .5 ? 180 : 150, .05, "square", .035); } if (prog >= 1) done(); return true; } return false; };
  let done; r = await Promise.race([stop, new Promise(q => done = () => q(true))]); if (r === null) return null; Snd.ok(); m.title("Снимки готовы");
  m.set(h("h3", "Снимки готовы"), h("p", "Есть рот закрытый и открытый, срезы одинаковые. Читать их будем на станции за стеклом."), h("div.row", UI.btn(o.story ? "К станции" : "Читать на станции", () => m.close("read"), "main"), o.story ? null : UI.btn("Хватит", () => m.close()))); const v = await m.closed; return v === "read" ? { read: true } : null;
}

// Негатоскоп: найти изменение, переключая режимы, и назвать его
const MR_FINDS = [
  { n: "Отёк костного мозга", f: { edema: 1 }, h: 10, at: (p, D, y) => [p, y - 1.6], r: 4.6, best: "FS", clue: "Переключи на PD FatSat: жир погаснет, и загорится то, чего на других режимах почти не видно.", e: "На T1 это место темнее, на PD FatSat ярко светится. Костные балки перегружены. Если не снять нагрузку, головка потеряет форму." },
  { n: "Избыточная жидкость", f: { fluid: .9 }, h: 10, at: (p, D) => [D.front[0] + 1.3, D.front[1] + .4], r: 4.4, best: "T2", clue: "Ищи яркое на T2 в верхнем этаже и переднем кармане сустава.", e: "Жидкость яркая на T2 и тёмная на T1. Чуть лишней жидкости при смещении — функциональный синовит." },
  { n: "Остеофит", f: { osteo: 1, flat: .3 }, h: 8.6, at: (p, D, y) => [p + 4.6, y + .4], r: 3, best: "T1", clue: "Проследи контур головки спереди: на T1 и PD он виден лучше всего.", e: "Костный клюв на переднем крае головки: сустав подстраивается под нагрузку. Мелкие — артроз первой степени, крупный клювовидный — уже граница второй и третьей." },
  { n: "Эрозия", f: { erosion: 1, flat: .15 }, h: 9.2, at: (p, D, y) => [p, y - 4], r: 3.4, best: "T1", clue: "Чёрная кортикальная линия на вершине головки должна быть непрерывной.", e: "Кортикальная пластинка прервана. Это необратимая потеря кости." },
  { n: "Склероз", f: { scl: 1, flat: .7 }, h: 8.6, at: (p, D, y) => [p + .4, y - 2.6], r: 3.8, best: "T1", clue: "Ищи место, которое остаётся тёмным во всех режимах.", e: "Уплотнённая кость тёмная везде: и на T1, и на T2. У отёка на PD FatSat было бы ярко. С остеофитами это уже вторая степень артроза." },
  { n: "Субхондральная киста", f: { cyst: 1, flat: .4 }, h: 8.8, at: (p, D, y) => [p + .8, y - 1.5], r: 2.8, best: "T2", clue: "На T2 внутри головки есть маленькая яркая точка с ровным краем.", e: "Полость с жидкостью под суставной поверхностью. Яркая на T2, с чёткими краями." },
  { n: "Изменений нет", f: {}, h: 11.4, best: "PD", clue: "Кортикал непрерывный, мозг ровный, лишней жидкости нет, диск на 11–12 часах.", e: "Это норма. Писать «без изменений» тоже надо уметь." },
];
async function playFind() {
  const m = UI.mini("Негатоскоп: что на снимке", { dark: true }), stop = never(m); let bag = [], again;
  for (;;) {
    if (!bag.length) bag = shuffle([...MR_FINDS]); const F = bag.pop(), seed = 2 + Math.floor(Math.random() * 90); let seq = "T1", geo = null, mark = null, hit = null, res, bad = 0;
    const st = m.canvas((c, s) => { c.fillStyle = "#04070b"; c.fillRect(0, 0, s.w, s.h); geo = drawMR(c, 8, 8, s.w - 16, s.h - 16, { x: 0, hr: F.h, seq, f: F.f, seed }, { r: 14 }); mrTag(c, MR_SEQ[seq].n, 20, 28); c.fillStyle = "rgba(255,255,255,.8)"; c.font = `600 12px ${FONT}`; c.textBaseline = "alphabetic"; c.textAlign = "left"; c.fillText("← вперёд", 22, s.h - 20); if (mark) { c.strokeStyle = hit ? "#7ff0bd" : "#ff7a6b"; c.lineWidth = 3; c.beginPath(); c.arc(...mark, hit ? F.r * geo.k * .8 : 20, 0, 7); c.stroke(); } });
    const hint = h("p.hint", SEQ_HINT[seq]), msg = h("p.hint"), miss = t => { if (!bad++) Snd.no(); tellIn(msg, bad > 1 ? F.clue : t); };
    window.MRF = () => { const q = F.at && F.at(0, geo.D, geo.y); return { n: F.n, at: q && geo.T(...q) }; };
    st.on.down = (x, y) => { if (hit) return; const t = F.at && geo.T(...F.at(0, geo.D, geo.y)); mark = [x, y]; if (t && Math.hypot(x - t[0], y - t[1]) < Math.max(26, F.r * geo.k)) { hit = true; mark = t; Snd.ok(); setTimeout(() => res(true), REDUCED ? 40 : 500); } else miss("Здесь обычная картина. Попробуй другой режим."); st.dirty = true; };
    let r = await Promise.race([stop, new Promise(q => { res = q; m.set(h("h3", "Найди изменение и нажми на него"), h("p", "Переключай режимы и сравнивай. Одно и то же место в них выглядит по-разному. Иногда снимок чистый."), seqBar(() => seq, k => { seq = k; hint.textContent = SEQ_HINT[k]; st.dirty = true; }), hint, msg, h("div.row", UI.btn("Снимок чистый", () => { if (hit) return; if (!F.at) { hit = true; Snd.ok(); q(true); } else miss("Не чистый. Посмотри во всех четырёх режимах."); }))); })]); if (r === null) return null;
    seq = F.best; st.dirty = true; Quiz.score({}, !bad); const wrong = shuffle(MR_FINDS.filter(x => x !== F && x.at)).slice(0, 3);
    if (F.at) { r = await Promise.race([stop, m.ask({ text: "Что ты нашёл?", o: [F.n, ...wrong.map(x => x.n)], why: [null, ...wrong.map(x => x.e)], e: F.e, ch: "K6" })]); if (r === null) return null; }
    m.set(h("h3", F.n), h("p", F.e), h("p.hint", F.at ? `Лучше всего видно в режиме ${MR_SEQ[F.best].n}.` : F.clue), h("div.row", UI.btn("Ещё снимок", () => again(true), "main"), UI.btn("Хватит", () => m.close()))); r = await Promise.race([stop, new Promise(q => again = q)]); if (r === null) return null; st.kill(); m.stage.replaceChildren();
  }
}

// КЛКТ: какой снимок отвечает на вопрос врача
const CT_ASK = [
  ["Где лежит суставной диск?", 0, "На КЛКТ диск не виден: он сливается с мягкими тканями."],
  ["Есть ли отёк костного мозга в головке?", 0, "Это видно только на МРТ с подавлением жира."],
  ["Протёрлась ли биламинарная зона?", 0, "МРТ с открытым ртом: жидкость в обеих камерах."],
  ["Мешает ли зуб мудрости дистализации?", 1, "Решение об удалении перед дистализацией принимают по КТ."],
  ["Сколько кости у корня перед расширением?", 1, "Тонкую кость и корни показывает КЛКТ."],
  ["Насколько большая киста в пазухе и связана ли она с корнем?", 1, "МРТ преувеличивает слизистую пазух, размер уточняют на КТ."],
  ["Какой объём дыхательных путей?", 1, "Срезы МРТ сустава плоские, объём считают по КТ."],
  ["Есть ли лишняя жидкость в суставе?", 0, "На КЛКТ жидкость не отличить от мышц."],
];
async function playCT() {
  const m = UI.mini("КЛКТ: какой снимок нужен", { dark: true }), stop = never(m); let show = null, ok = 0, boxes = [], choose = null;
  const st = m.canvas((c, s) => { c.fillStyle = "#04070b"; c.fillRect(0, 0, s.w, s.h); const g = 8, two = s.w > s.h * .8, w = two ? (s.w - g * 3) / 2 : s.w - 16, hh = two ? s.h - 16 : (s.h - g * 3) / 2; boxes = [0, 1].map(i => [two ? g + i * (w + g) : g, two ? g : g + i * (hh + g), w, hh]); boxes.forEach(([x, y], i) => { drawMR(c, x, y, w, hh, { x: 0, hr: 9.6, seq: i ? "CT" : "PD", seed: 6, noise: i ? 12 : 20 }, { r: 14 }); mrTag(c, i ? "КЛКТ" : "МРТ", x + 12, y + 20); if (show !== null && show[0] === i) { c.strokeStyle = show[1] ? "#7ff0bd" : "#ff7a6b"; c.lineWidth = 4; rrect(c, x + 2, y + 2, w - 4, hh - 4, 12); c.stroke(); } }); });
  st.on.down = (x, y) => { const i = boxes.findIndex(b => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3]); if (i >= 0 && choose) choose(i); };
  const list = shuffle([...CT_ASK]).slice(0, 5);
  for (let i = 0; i < list.length; i++) { const [q, a, e] = list[i]; window.CTA = a; show = null; st.dirty = true; const v = await Promise.race([stop, new Promise(r => { choose = r; m.set(h("p.hint", `Вопрос ${i + 1} из ${list.length}`), h("h3", q), h("p", "Один и тот же сустав снят на двух аппаратах. Какой снимок ответит?"), h("div.shots", ["МРТ", "КЛКТ"].map((t, j) => h("button.opt", { "data-a": j, style: { textAlign: "center" }, onclick: () => r(j) }, t)))); })]); if (v === null) return null; choose = null; const good = v === a; if (good) { ok++; Snd.ok(); } else Snd.no(); Quiz.score({}, good); show = [a, true]; st.dirty = true;
    m.set(h("h3", good ? "Верно" : `Нет, здесь нужна ${a ? "КЛКТ" : "МРТ"}`), h("p", e), h("div.row", UI.btn("Дальше", () => m.next2(true), "main"))); if (await Promise.race([stop, new Promise(r => m.next2 = r)]) === null) return null; }
  show = null; st.dirty = true; if ((await Promise.race([stop, m.ask({ kind: "ord", text: "КЛКТ пригодится и для кап. Загрузи верхнюю челюсть в Maestro по порядку.", items: [["Разделить КТ на зубы и кости"], ["Загрузить скан челюсти"], ["Добавить зубы с корнями"], ["Добавить кость"]], e: "С корнями и костью видно, куда зуб двигать нельзя.", ch: "A3" })])) === null) return null;
  m.set(h("h3", `${ok} из ${list.length}`), h("p", "МРТ показывает мягкие ткани и костный мозг, КЛКТ — твёрдую кость и корни. При КЛКТ есть облучение, при МРТ его нет."), h("div.row", UI.btn("Закрыть", () => m.close(), "main"))); await m.closed; return true;
}
