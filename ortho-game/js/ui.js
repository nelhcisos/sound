"use strict";
// ---------- Интерфейс: диалоги, вопросы, окна мини-игр, библиотека ----------
const UI = {
  open: 0, // сколько окон перекрывает мир
  lock() { this.open++; document.body.classList.add("busy"); },
  unlock() { this.open = Math.max(0, this.open - 1); if (!this.open) document.body.classList.remove("busy"); },
  toast(text, kind = "") { const t = h("div.toast" + (kind ? "." + kind : ""), text); $("#toasts").append(t); setTimeout(() => t.classList.add("out"), 3200); setTimeout(() => t.remove(), 3600); },
  btn(text, fn, cls = "") { return h("button.btn" + (cls ? "." + cls : ""), { onclick: () => { Snd.on(); Snd.tap(); fn(); } }, text); },
  links(ids) { return h("ul.links", ids.map(id => { const l = LINKS[id]; return h("li", h("a", { href: l.url, target: "_blank", rel: "noopener" }, icon("link", 18), h("span", h("b", l.t), h("small", l.d)))); })); },

  // Окно мини-игры: сцена слева/сверху, панель справа/снизу
  mini(title, o = {}) {
    const stage = h("div.stage" + (o.dark ? ".dark" : "")), side = h("div.side"), head = h("h2", title);
    const root = h("section.mini" + (o.clear ? ".clear" : "") + (o.tall ? ".tall" : ""), { role: "dialog", "aria-label": title }, h("header", h("button.round", { "aria-label": "Закрыть", onclick: () => m.close() }, icon("close")), head), stage, side);
    let done; const m = {
      root, stage, side, closed: new Promise(r => done = r), alive: true, kills: [],
      close(v) { if (!m.alive) return; m.alive = false; m.kills.forEach(k => k()); root.classList.add("out"); setTimeout(() => root.remove(), REDUCED ? 0 : 200); UI.unlock(); done(v); },
      canvas(draw) { const s = makeStage(stage, draw); m.kills.push(s.kill); return s; },
      set(...kids) { side.replaceChildren(...kids.flat().filter(Boolean)); side.scrollTop = 0; return m; },
      title(t) { head.textContent = t; },
      ask(item, o2) { return new Promise(r => { side.replaceChildren(); Quiz.render(side, item, { ...o2, done: ok => r(ok) }); side.scrollTop = 0; }); },
      next(label = "Дальше") { return new Promise(r => side.append(h("div.row", UI.btn(label, () => r(true), "main")))); },
      choice(opts) { return new Promise(r => side.append(h("div.opts", opts.map((t, i) => h("button.opt", { onclick: () => { Snd.tap(); r(i); } }, t))))); },
    };
    this.lock(); $("#layer").append(root); return m;
  },
  // Простая карточка
  card(title, kids, actions, cls = "") {
    return new Promise(r => {
      const close = v => { root.classList.add("out"); setTimeout(() => root.remove(), REDUCED ? 0 : 180); this.unlock(); r(v); };
      const root = h("div.modal", h("section.card" + (cls ? "." + cls : ""), { role: "dialog", "aria-label": title }, h("h2", title), ...[kids].flat(), h("div.row", (actions || [["Понятно", true]]).map(([t, v], i) => this.btn(t, () => close(v), i ? "" : "main")))));
      this.lock(); $("#layer").append(root);
    });
  },
  // Диалог с персонажем
  talk(name, role = "") {
    const box = h("div.tbody"), root = h("section.talk", { role: "dialog", "aria-label": name }, h("div.who", h("b", name), role && h("span", role)), box);
    this.lock(); $("#layer").append(root);
    let quit; const t = {
      root, gone: new Promise(r => quit = r),
      person(p) { t.p = p; return t; },
      say(text, btn = "Дальше") { if (t.p) t.p.userData.talk = 1.2; return new Promise(r => { box.replaceChildren(h("p", text), h("div.row", UI.btn(btn, () => r(true), "main"))); }); },
      choose(text, opts) { if (t.p) t.p.userData.talk = 1.2; return new Promise(r => box.replaceChildren(h("p", text), h("div.opts", opts.map((o, i) => h("button.opt", { onclick: () => { Snd.tap(); r(i); } }, o))))); },
      quiz(item) { if (t.p) t.p.userData.talk = 1.2; return new Promise(r => { box.replaceChildren(); Quiz.render(box, item, { done: ok => r(ok) }); root.scrollTop = 0; }); },
      add(...n) { box.append(...n); },
      close() { root.classList.add("out"); setTimeout(() => root.remove(), REDUCED ? 0 : 180); UI.unlock(); quit(); },
    };
    return t;
  },
};

// ---------- Вопросы ----------
const Quiz = {
  bank: {}, byTopic: {},
  init() {
    const add = (t, it) => { it.topic = t; this.bank[it.id] = it; (this.byTopic[t] = this.byTopic[t] || []).push(it); };
    for (const ch of LECTURES) ch.steps.forEach((s, i) => {
      const id = ch.id + "." + i, src = `${ch.title} · ${ch.pages}`;
      if (s.q) add(ch.topic, { id, kind: "q", text: s.q, o: s.o, why: s.why, e: s.e, src, ch: ch.id });
      else if (s.tf) add(ch.topic, { id, kind: "q", text: `Верно или нет? ${s.tf}`, o: s.t ? ["Верно", "Неверно"] : ["Неверно", "Верно"], why: [], e: s.e, src, ch: ch.id });
      else if (s.mt) add(ch.topic, { id, kind: "mt", text: s.mt, pairs: s.pairs, e: s.e, src, ch: ch.id });
      else if (s.ord) add(ch.topic, { id, kind: "ord", text: s.ord, items: s.items, e: s.e, src, ch: ch.id });
    });
    for (const t in EXTRA_Q) EXTRA_Q[t].forEach((q, i) => add(t, { id: t + "." + i, kind: "q", text: q[0], o: q[1], why: q[2] || [], e: q[3], src: "Общая литература — сверь со своей лекцией" }));
  },
  // сначала ошибки, потом новые, потом давно не виденные
  take(topic, n, filter) {
    const pool = [].concat(...[topic].flat().map(t => this.byTopic[t] || [])).filter(filter || (() => true)), S = Save.d.q;
    const w = q => { const s = S[q.id]; return (s ? (s.ok ? 20 + s.streak * 10 + s.at / 1e13 : 0) : 10) + Math.random() * 6; };
    return pool.map(q => [w(q), q]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
  },
  score(item, ok) {
    const st = Save.d.stats; ok ? st.ok++ : st.no++;
    if (item.id) { const s = Save.d.q[item.id] || { n: 0, streak: 0 }; s.n++; s.ok = ok; s.streak = ok ? s.streak + 1 : 0; s.at = Date.now(); Save.d.q[item.id] = s; }
    Save.store(); ok ? Snd.ok() : Snd.no();
  },
  render(host, item, o = {}) {
    const fin = (ok, note) => {
      if (!o.quiet) this.score(item, ok);
      const box = h("div.verdict" + (ok ? ".ok" : ".no"), h("b", ok ? pick(["Верно", "Точно", "Так и есть"]) : pick(["Не так", "Нет", "Мимо"])), note && h("p", note), item.e && h("p", item.e), item.src && h("small", item.src));
      const row = h("div.row", UI.btn(o.nextLabel || "Дальше", () => o.done(ok), "main"));
      if (item.ch) row.append(UI.btn("Открыть лекцию", () => Library.chapter(item.ch, item.id)));
      host.append(box, row); const sc = host.closest(".talk,.side") || host; requestAnimationFrame(() => sc.scrollTo({ top: sc.scrollHeight, behavior: REDUCED ? "auto" : "smooth" }));
    };
    host.append(h("p.qtext", item.text));
    if (item.kind === "mt") {
      const L = shuffle(item.pairs), R = shuffle(item.pairs), done = new Set(); let sel = null, miss = 0;
      const mk = (p, side) => { const b = h("button.opt.sm", { onclick: () => tap(p, side, b) }, p[side]); return b; };
      const tap = (p, side, b) => { if (b.disabled) return; Snd.tap(); if (!sel || sel.side === side) { if (sel) sel.b.classList.remove("sel"); sel = { p, side, b }; b.classList.add("sel"); return; } const a = sel; sel = null; a.b.classList.remove("sel"); if (a.p === p) { [a.b, b].forEach(x => { x.classList.add("good"); x.disabled = true; }); done.add(p); if (done.size === L.length) fin(miss === 0, miss ? `Ошибок по пути: ${miss}.` : null); } else { miss++; Snd.no(); [a.b, b].forEach(x => { x.classList.add("bad"); setTimeout(() => x.classList.remove("bad"), 450); }); } };
      host.append(h("div.pairs", h("div", L.map(p => mk(p, 0))), h("div", R.map(p => mk(p, 1))))); return;
    }
    if (item.kind === "ord") {
      const right = item.items.map(x => x[0]); let i = 0, miss = 0; const list = h("ol.ordered");
      const box = h("div.opts", shuffle(right).map(t => h("button.opt.sm", { onclick: e => { const b = e.currentTarget; if (t === right[i]) { Snd.tap(); b.remove(); list.append(h("li", t)); if (++i === right.length) fin(miss === 0, miss ? `Ошибок по пути: ${miss}.` : null); } else { miss++; Snd.no(); b.classList.add("bad"); setTimeout(() => b.classList.remove("bad"), 450); } } }, t)));
      host.append(h("p.hint", "Нажимай шаги по порядку."), list, box); return;
    }
    const order = o.keep ? item.o.map((_, i) => i) : shuffle(item.o.map((_, i) => i)); if (item.o.length === 2 && /ерно/.test(item.o[0])) order.sort((a, b) => item.o[a] === "Верно" ? -1 : 1);
    const right = item.right ?? 0, btns = order.map(i => h("button.opt", { onclick: () => { btns.forEach((b, k) => { b.disabled = true; if (order[k] === right) b.classList.add("good"); }); if (i !== right) btns[order.indexOf(i)].classList.add("bad"); fin(i === right, i !== right && item.why ? item.why[i] : null); } }, item.o[i]));
    host.append(h("div.opts", btns));
  },
};

// ---------- Библиотека: лекции, словарь, ссылки, повторение ----------
const Library = {
  open(tab = "lect") {
    const m = UI.mini("Лекции и материалы", { tall: true }); m.root.classList.add("lib"); this.m = m;
    const tabs = [["lect", "Лекции"], ["gloss", "Словарь"], ["links", "Ссылки"], ["rep", "Повторить"]];
    const bar = h("nav.tabs", tabs.map(([k, t]) => h("button", { onclick: () => show(k), "data-k": k }, t))); m.stage.append(bar);
    const body = h("div.libbody"); m.stage.append(body); m.side.remove();
    const show = k => { bar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.k === k)); body.replaceChildren(...[this[k]()].flat()); body.scrollTop = 0; };
    show(tab); return m.closed;
  },
  lect() {
    const out = []; let part = "";
    for (const c of LECTURES) {
      if (c.book + c.part !== part) { if (!part.startsWith(c.book)) out.push(h("h3", c.book)); part = c.book + c.part; out.push(h("p.part", c.part)); }
      const qs = Quiz.byTopic[c.topic].filter(q => q.ch === c.id), ok = qs.filter(q => (Save.d.q[q.id] || {}).ok).length;
      out.push(h("button.lrow", { onclick: () => this.chapter(c.id) }, h("span", h("b", c.title), h("small", c.sub)), h("em" + (ok === qs.length ? ".full" : ""), `${ok}/${qs.length}`)));
    }
    return out;
  },
  gloss() {
    const inp = h("input", { type: "search", id: "gl", placeholder: "Найти термин", "aria-label": "Найти термин" }), dl = h("dl"), draw = () => { const q = inp.value.trim().toLowerCase(); dl.replaceChildren(...GLOSSARY.filter(([a, b]) => !q || (a + b).toLowerCase().includes(q)).flatMap(([a, b]) => [h("dt", a), h("dd", b)])); if (!dl.children.length) dl.append(h("dd", "Такого термина в лекциях нет.")); };
    inp.addEventListener("input", draw); draw(); return [inp, dl];
  },
  links() { return LINK_GROUPS.flatMap(([t, ids]) => [h("h3", t), UI.links(ids)]); },
  rep() {
    const S = Save.d.q, bad = Object.keys(S).filter(id => !S[id].ok && Quiz.bank[id]).map(id => Quiz.bank[id]), st = Save.d.stats, tot = st.ok + st.no;
    const names = { base: "Основы окклюзии", cond: "Кондилография", pos: "Позиционирование", mri: "МРТ сустава", ceph: "ТРГ", mpd: "МПД", align: "Элайнеры", tools: "Инструменты" };
    const rows = Object.keys(names).map(t => { const all = Quiz.byTopic[t], ok = all.filter(q => (S[q.id] || {}).ok).length; return h("div.bar", h("span", names[t]), h("i", h("u", { style: { width: ok / all.length * 100 + "%" } })), h("em", `${ok}/${all.length}`)); });
    return [h("h3", tot ? `Верных ответов: ${Math.round(st.ok / tot * 100)}% из ${tot}` : "Пока нет ответов"), ...rows, bad.length ? h("div.row", UI.btn(`Повторить ошибки: ${bad.length}`, () => this.drill(bad), "main")) : h("p.hint", tot ? "Ошибок в запасе нет. Поговори с коллегами, у них есть новые вопросы." : "Ответь на вопросы коллег в клинике, и здесь появится твой прогресс.")];
  },
  async drill(list) { this.m && this.m.close(); const m = UI.mini("Повторение", { tall: true }); m.root.classList.add("lib", "drill"); m.stage.remove(); let ok = 0; const L = shuffle(list).slice(0, 10); for (const q of L) { if (await Promise.race([m.ask(q), m.closed.then(() => null)])) ok++; if (!m.alive) return; } m.set(h("h3", `Исправлено ${ok} из ${L.length}`)); await m.next("Готово"); m.close(); },
  chapter(id, qid) {
    const c = LECTURES.find(x => x.id === id), body = h("div.read");
    body.append(h("p.part", c.book), h("h2", c.title), h("p.hint", c.pages));
    let p = null; for (const s of c.steps) { if (!s.s) continue; if (s.sec) { body.append(h("h4", s.sec.replace(/^\(?\d+\)\s*/, ""))); p = null; } if (!p || p.dataset.n > 2) { p = h("p"); p.dataset.n = 0; body.append(p); } p.append((p.textContent ? " " : "") + s.s); p.dataset.n++; }
    const root = h("div.modal.reader", h("section.card", h("button.round.x", { "aria-label": "Закрыть", onclick: () => { root.remove(); UI.unlock(); } }, icon("close")), body, h("div.row", UI.btn("Проверить себя по главе", async () => { root.remove(); UI.unlock(); this.drill(Quiz.byTopic[c.topic].filter(q => q.ch === id)); }, "main"))));
    if (qid && Quiz.bank[qid]) { const ans = Quiz.bank[qid]; if (ans.o) body.insertBefore(h("div.verdict.ok", h("b", ans.text), h("p", ans.o[0] + ". " + (ans.e || ""))), body.children[3] || null); }
    UI.lock(); $("#layer").append(root);
  },
};
