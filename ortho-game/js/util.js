"use strict";
// ---------- Мелкие помощники, сохранение, звук ----------
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const ru = (v, d = 1) => (Math.abs(v) < .5 * 10 ** -d ? 0 : v).toFixed(d).replace(".", ",").replace("-", "−");
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

// h("div.card", {onclick}, "текст", узел…)
function h(tag, attrs, ...kids) {
  const [t, ...cls] = tag.split(".");
  const e = document.createElement(t || "div");
  if (cls.length) e.className = cls.join(" ");
  if (attrs && (attrs.nodeType || typeof attrs !== "object" || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") Object.assign(e.style, v);
    else if (k === "html") e.innerHTML = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  if (t === "button") e.type = "button";
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k);
  return e;
}

// ---------- Иконки ----------
const ICON = {
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500z"/><path d="M4 20.500A2.500 2.500 0 0 0 6.500 21H20v-3"/>',
  sound: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="m17 10 4 4m0-4-4 4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  walk: '<circle cx="13" cy="4.500" r="2"/><path d="m9 21 2.500-6L9 12l1-5 3.500 1L17 11M11.500 15 14 17v4M10 7 7 9v3"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-6-6l-1.500 1.500"/><path d="M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 6 6l1.500-1.500"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
};
const icon = (n, s = 22) => { const w = h("span.ico"); w.innerHTML = `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`; return w; };

// ---------- Сохранение ----------
const SAVE_KEY = "ortho-3d-v1";
const freshSave = () => ({ v: 1, story: 13, step: 0, q: {}, br: null, thp: null, ceph: null, lig: "#ff5b4a", loop: null, stats: { ok: 0, no: 0 }, seen: {}, mute: false, aligner: null, pts: 0 });
const Save = {
  d: freshSave(),
  load(extra) {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { /* нет хранилища */ }
    for (const o of [s, extra]) if (o && o.v === 1 && !o.story) { o.story = 13; if (o.step >= 2) o.step++; } // добавился этап МРТ
    if (extra && extra.v === 1 && (!s || extra.step >= s.step)) s = extra;
    if (s && s.v === 1) this.d = Object.assign(freshSave(), s);
  },
  store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { /* играем без сохранения */ } },
  reset() { const q = this.d.q, m = this.d.mute; this.d = freshSave(); this.d.q = q; this.d.mute = m; this.store(); },
};

// ---------- Звук: короткие синтезированные сигналы ----------
const Snd = {
  ctx: null,
  on() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = false; } } if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); },
  tone(f, t = .12, type = "sine", vol = .12, at = 0, to) {
    if (!this.ctx || Save.d.mute) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), s = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + t);
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + t);
    o.connect(g).connect(c.destination); o.start(s); o.stop(s + t + .02);
  },
  tap() { this.tone(520, .06, "triangle", .07); },
  ok() { this.tone(660, .12, "sine", .12); this.tone(990, .2, "sine", .12, .09); },
  no() { this.tone(220, .2, "triangle", .13, 0, 150); },
  step() { this.tone(110, .05, "sine", .05, 0, 70); },
  click() { this.tone(1500, .03, "square", .05); this.tone(300, .05, "triangle", .12, .01); },
  bend() { this.tone(900, .08, "sawtooth", .03, 0, 420); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .3, "sine", .11, i * .11)); },
};

// ---------- Холст для 2D-мини-игр ----------
function makeStage(host, draw) {
  const cv = h("canvas"), c = cv.getContext("2d");
  host.append(cv);
  const st = { cv, c, w: 0, h: 0, on: {}, dead: false, dirty: true };
  const size = () => {
    const r = host.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5);
    if (!r.width || !r.height) return;
    st.w = r.width; st.h = r.height; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    c.setTransform(d, 0, 0, d, 0, 0); st.dpr = d; st.dirty = true; if (st.onsize) st.onsize();
  };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let held = null;
  cv.addEventListener("pointerdown", e => { held = e.pointerId; try { cv.setPointerCapture(held); } catch (x) { /* ок */ } st.on.down && st.on.down(...pos(e), e); st.dirty = true; });
  cv.addEventListener("pointermove", e => { if (held === null) { st.on.hover && st.on.hover(...pos(e), e); return; } st.on.move && st.on.move(...pos(e), e); st.dirty = true; });
  const up = e => { if (held === null) return; held = null; st.on.up && st.on.up(...pos(e), e); st.dirty = true; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  let last = performance.now();
  const loop = t => {
    if (st.dead) return;
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (st.tick && st.tick(dt, t / 1000)) st.dirty = true;
    if (st.dirty && st.w) { st.dirty = false; c.clearRect(0, 0, st.w, st.h); draw(c, st, t / 1000); }
  };
  requestAnimationFrame(loop);
  st.kill = () => { st.dead = true; ro.disconnect(); };
  return st;
}
// сплайн Катмулла — Рома по точкам
function spline(c, p, closed) {
  const n = p.length, g = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2);
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
}
function rrect(c, x, y, w, hh, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const FONT = "Onest, system-ui, sans-serif";
function pill(c, text, x, y, o = {}) {
  c.font = `600 ${o.size || 14}px ${FONT}`;
  const w = c.measureText(text).width + 18, hh = (o.size || 14) + 13;
  const px = clamp(o.left ? x : x - w / 2, 4, (o.maxW || 1e4) - w - 4);
  rrect(c, px, y - hh / 2, w, hh, hh / 2); c.fillStyle = o.bg || "#17203a"; c.fill();
  c.fillStyle = o.fg || "#fff"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText(text, px + 9, y + 1);
}
