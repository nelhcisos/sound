"use strict";
// ---------- Клиника: комнаты, мебель, предметы ----------
const C = { ink: "#17203a", white: "#fdfdfb", coral: "#ff5b4a", cobalt: "#2f5bff", sun: "#ffc53d", sky: "#7ccdf0", lilac: "#a995f5", steel: "#d3dae2", wood: "#e2a86b", leaf: "#39a86b", night: "#232a5c" };
const ROOMS = {
  office: { x0: -8, x1: -1.6, z0: -6.5, z1: -1.1, wall: "#7ccdf0", name: "Твой кабинет" },
  diag: { x0: -1.6, x1: 4, z0: -6.5, z1: -1.1, wall: "#4a4fb0", name: "Диагностика" },
  lab: { x0: -8, x1: -2, z0: 1.1, z1: 6.1, wall: "#ffc53d", name: "Лаборатория" },
  gnath: { x0: -2, x1: 4, z0: 1.1, z1: 6.1, wall: "#ff8b74", name: "Кабинет гнатолога" },
  hall: { x0: -8, x1: 4, z0: -1.1, z1: 1.1, wall: "#fdfdfb", name: "Коридор" },
  mri: { x0: -14, x1: -8, z0: -3.2, z1: 2.4, wall: "#5cc79a", name: "Рентген и МРТ" },
  lobby: { x0: 4, x1: 9, z0: -6.5, z1: 6.1, wall: "#ff5b4a", name: "Ресепшн" },
};
const DOORS = [ // проёмы: ось, координата стены, центр, ширина, комнаты
  { ax: "x", at: -1.1, c: -4.6, w: 1.5, a: "office", b: "hall" }, { ax: "x", at: -1.1, c: 1.2, w: 1.5, a: "diag", b: "hall" },
  { ax: "x", at: 1.1, c: -5, w: 1.5, a: "lab", b: "hall" }, { ax: "x", at: 1.1, c: 1, w: 1.5, a: "gnath", b: "hall" },
  { ax: "z", at: 4, c: 0, w: 2.2, a: "hall", b: "lobby" }, { ax: "z", at: -8, c: 0, w: 1.5, a: "mri", b: "hall" },
];
const World = {
  hots: [], solids: [], people: {}, spin: [],
  solid(x, z, w, d) { this.solids.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); },
  hot(o) { // o: id, room, at:[x,y,z], size:[w,h,d], label, view:[x,z], act
    const m = new THREE.Mesh(new THREE.BoxGeometry(...o.size), MAT.matte); m.position.set(...o.at); m.visible = false; m.userData.hot = o; o.mesh = m; o.top = o.at[1] + o.size[1] / 2 + .16; this.scene.add(m); this.hots.push(o); return o;
  },
  roomAt(x, z) { for (const k in ROOMS) { const r = ROOMS[k]; if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return k; } return "hall"; },
  build(scene) {
    this.scene = scene;
    for (const k in ROOMS) this.shell(k, ROOMS[k]);
    this.doors(); this.lobby(); this.office(); this.diag(); this.lab(); this.gnath(); this.mri();
  },
  shell(k, r) {
    const b = new Builder(), w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, T = .06, H = 3, dark = new THREE.Color(r.wall).multiplyScalar(.86), UP = { office: "#e4f4fc", diag: "#e3e4fb", lab: "#fff3d2", gnath: "#ffe9e2", mri: "#e6f7ee", hall: "#fff8f0", lobby: "#fff0e8" }[k];
    const side = (ax, at, a0, a1, inward) => {
      const gaps = DOORS.filter(q => q.ax === ax && Math.abs(q.at - at) < .01 && (q.a === k || q.b === k)).map(q => [q.c - q.w / 2, q.c + q.w / 2]).sort((p, q) => p[0] - q[0]);
      const seg = (s0, s1, y0, y1, col, t = T, off = 0) => { if (s1 - s0 < .01) return; const m = (s0 + s1) / 2, p = at + inward * (t / 2 + off); ax === "x" ? b.slab(s1 - s0, y1 - y0, t, col, m, (y0 + y1) / 2, p) : b.slab(t, y1 - y0, s1 - s0, col, p, (y0 + y1) / 2, m); };
      let s = a0; for (const g of [...gaps, [a1, a1]]) {
        const lower = k === "hall" ? "#ffd9d2" : r.wall; seg(s, g[0], 0, 1.15, lower); seg(s, g[0], 1.15, H, UP);
        seg(s, g[0], 1.13, 1.19, C.white, .03, T); seg(s, g[0], 0, .1, k === "hall" ? C.coral : dark, .025, T); s = g[1];
      }
      for (const g of gaps) seg(g[0], g[1], 2.25, H, UP);
      let q = a0; for (const g of [...gaps, [a1, a1]]) { if (g[0] - q > .02) { const m = (q + g[0]) / 2; ax === "x" ? this.solid(m, at, g[0] - q, .14) : this.solid(at, m, .14, g[0] - q); } q = g[1]; }
    };
    side("x", r.z0, r.x0, r.x1, 1); side("x", r.z1, r.x0, r.x1, -1); side("z", r.x0, r.z0, r.z1, 1); side("z", r.x1, r.z0, r.z1, -1);
    // потолок и лампы
    b.add(rboxGeo(w, .05, d, .01, 1), { diag: "#e9eafb", office: "#f1f7fb", mri: "#eef8f2" }[k] || "#fbf4ee", cx, H + .02, cz, { m: "glow" });
    const nx = Math.max(1, Math.round(w / 2.7)), nz = Math.max(1, Math.round(d / 2.6));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = r.x0 + w * (i + .5) / nx, z = r.z0 + d * (j + .5) / nz; b.box(1.2, .06, .34, "#eef2f6", x, H - .02, z, { r: .03 }); b.box(1.1, .02, .26, k === "diag" ? "#cfd8ff" : "#ffffff", x, H - .055, z, { r: .01, m: "glow" }); }
    this.scene.add(b.build());
    // пол-терраццо
    const base = { office: "#f3efe6", diag: "#cfd0ee", lab: "#f5eee0", gnath: "#f6e7df", mri: "#e9f3ec", hall: "#f7f3ea", lobby: "#f7f3ea" }[k];
    const tex = canvasTex(512, 512, (c, W) => { c.fillStyle = base; c.fillRect(0, 0, W, W); for (let i = 0; i < 420; i++) { c.fillStyle = pick(["#ff5b4a", "#ffc53d", "#7ccdf0", "#17203a", "#ffffff", "#a995f5", "#d9c7ad", "#d9c7ad"]); c.globalAlpha = .28 + Math.random() * .5; const x = Math.random() * W, y = Math.random() * W, s = 2 + Math.random() * 8, a = Math.random() * 6; c.beginPath(); for (let q = 0; q < 5; q++) { const t = a + q * 1.256, rr = s * (.55 + Math.random() * .5); c.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } c.fill(); } }, { repeat: [w / 2.2, d / 2.2] });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: .32, envMap: MAT.vinyl.envMap, envMapIntensity: .45 }));
    f.rotation.x = -Math.PI / 2; f.position.set(cx, 0, cz); f.receiveShadow = true; this.scene.add(f);
  },
  sign(text, color, x, y, z, ry, w = 1.7) {
    const t = canvasTex(768, 160, (c, W, H) => { rrect(c, 4, 4, W - 8, H - 8, 74); c.fillStyle = color; c.fill(); c.fillStyle = "#fff"; let s = 66; c.font = `700 ${s}px Unbounded, Onest, sans-serif`; while (c.measureText(text).width > W - 90) c.font = `700 ${s -= 2}px Unbounded, Onest, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, W / 2, H / 2 + 5); });
    this.scene.add(plane(w, w * 160 / 768, t, x, y, z, ry, { alpha: true }));
  },
  doors() {
    const b = new Builder();
    for (const d of DOORS) {
      const col = d.b === "lobby" ? C.coral : ROOMS[d.a].wall, hw = d.w / 2, y = 2.25;
      const bar = (a, len, yy, hh) => d.ax === "x" ? b.box(len, hh, .2, col, d.c + a, yy, d.at, { r: .035 }) : b.box(.2, hh, len, col, d.at, yy, d.c + a, { r: .035 });
      bar(-hw, .1, y / 2, y); bar(hw, .1, y / 2, y); bar(0, d.w + .1, y, .1);
    }
    this.scene.add(b.build());
    this.sign("Твой кабинет", "#1f86b8", -4.6, 2.62, -1.02, 0); this.sign("Диагностика", "#4a4fb0", 1.2, 2.62, -1.02, 0);
    this.sign("Лаборатория", "#c98500", -5, 2.62, 1.02, Math.PI); this.sign("Гнатолог", "#d9553d", 1, 2.62, 1.02, Math.PI); this.sign("Рентген и МРТ", "#1f8a5b", -7.92, 2.62, 0, Math.PI / 2);
  },
  poster(w, hh, x, y, z, ry, draw) { const b = new Builder(); b.push(x, y, z, ry); b.box(w + .08, hh + .08, .035, "#ffffff", 0, 0, -.022, { r: .015 }); b.pop(); this.scene.add(b.build(), plane(w, hh, canvasTex(Math.round(w * 460), Math.round(hh * 460), draw), x, y, z, ry, { lit: true })); },
  windowView(w, hh, x, y, z, ry) {
    const t = canvasTex(1024, Math.round(1024 * hh / w), (c, W, H) => {
      let g = c.createLinearGradient(0, 0, 0, H * .62); g.addColorStop(0, "#5fb9ee"); g.addColorStop(1, "#e4f5ff"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const cloud = (cx, cy, s) => { c.fillStyle = "rgba(255,255,255,.95)"; [[0, 0, 1], [-.9, .25, .7], [.9, .25, .75], [1.6, .45, .45], [-1.600, .45, .4]].forEach(([a, b, r]) => { c.beginPath(); c.arc(cx + a * s, cy + b * s, r * s, 0, 7); c.fill(); }); };
      cloud(W * .2, H * .2, 34); cloud(W * .62, H * .13, 26); cloud(W * .86, H * .28, 38);
      c.fillStyle = "#8ecfa8"; c.beginPath(); c.moveTo(0, H * .6); spline(c, [[0, H * .52], [W * .2, H * .42], [W * .42, H * .53], [W * .66, H * .4], [W, H * .52]]); c.lineTo(W, H * .7); c.lineTo(0, H * .7); c.fill();
      g = c.createLinearGradient(0, H * .58, 0, H * .8); g.addColorStop(0, "#a9e2f5"); g.addColorStop(1, "#49b3df"); c.fillStyle = g; c.fillRect(0, H * .58, W, H * .24);
      c.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 26; i++) c.fillRect(Math.random() * W, H * (.6 + Math.random() * .18), 30 + Math.random() * 60, 2);
      c.fillStyle = "#58bd63"; c.beginPath(); c.moveTo(0, H); spline(c, [[0, H * .78], [W * .3, H * .74], [W * .6, H * .81], [W, H * .73]]); c.lineTo(W, H); c.lineTo(0, H); c.fill();
      for (let i = 0; i < 150; i++) { const x = Math.random() * W, y = H * (.84 + Math.random() * .16); c.strokeStyle = "#3f9e4c"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y - 13); c.stroke(); if (i % 2) { c.fillStyle = "#ffd23d"; c.beginPath(); c.arc(x + 3, y - 14, 5, 0, 7); c.fill(); } }
    });
    const b = new Builder(); b.push(x, y, z, ry); for (const s of [-1, 1]) { b.box(.09, hh + .18, .09, "#ffffff", s * (w / 2 + .04), 0, .02, { r: .03 }); b.box(w + .18, .09, .09, "#ffffff", 0, s * (hh / 2 + .04), .02, { r: .03 }); }
    b.box(.06, hh, .06, "#ffffff", 0, 0, .02, { r: .02 }); b.box(w + .3, .05, .22, "#ffffff", 0, -hh / 2 - .08, .1, { r: .02 }); b.pop(); this.scene.add(b.build(), plane(w, hh, t, x, y, z, ry));
  },
  plant(b, x, z, s = 1) { b.push(x, 0, z, 0, 0, 0, s); b.lathe([[0, 0], [.17, 0], [.2, .06], [.23, .34], [.2, .36], [.18, .33], [0, .33]], C.coral, 0, 0, 0); for (let i = 0; i < 11; i++) { const a = i * 2.4, t = .25 + (i % 4) * .17; b.add(flat("leaf", () => new THREE.SphereGeometry(.13, 12, 8)), i % 3 ? "#39a86b" : "#6cc98d", Math.cos(a) * .17 * (1 + t), .55 + t * .95, Math.sin(a) * .17 * (1 + t), { ry: -a, rz: .75 - t * .6, sx: 1.7, sy: .22, sz: .85 }); b.tube([[0, .3, 0], [Math.cos(a) * .07, .45 + t * .4, Math.sin(a) * .07], [Math.cos(a) * .17 * (1 + t), .55 + t * .95, Math.sin(a) * .17 * (1 + t)]], .008, "#2c8a55", { n: 5, seg: 6 }); } b.pop(); this.solid(x, z, .4 * s, .4 * s); },
  chair(b, col) { // стоматологическое кресло, голова в −z
    b.lathe([[0, 0], [.42, 0], [.42, .04], [.3, .09], [.12, .12], [.11, .4], [0, .4]], C.white, 0, 0, .1); b.box(.56, .12, .8, C.white, 0, .44, .1, { r: .06, s: 2 });
    b.box(.6, .14, .74, col, 0, .55, .2, { r: .07, s: 2 }); b.box(.5, .12, .7, col, 0, .5, .86, { r: .06, s: 2, rx: .2 }); b.box(.42, .06, .12, C.white, 0, .44, 1.2, { r: .03, rx: .3 });
    b.box(.62, .14, .84, col, 0, .72, -.5, { r: .07, s: 2, rx: .38 }); b.box(.3, .12, .28, col, 0, .92, -1, { r: .06, s: 2, rx: .3 }); for (const s of [-1, 1]) { b.box(.09, .06, .46, C.white, s * .37, .78, .06, { r: .03, s: 2 }); b.box(.05, .24, .06, C.white, s * .37, .65, .16, { r: .02 }); }
  },
  office() {
    const b = new Builder(), R = "office";
    b.push(-4.8, 0, -4); this.chair(b, C.coral);
    // установка: колонна, столик, лампа
    b.lathe([[0, 0], [.2, 0], [.2, .05], [.12, .09], [.07, .12], [.07, 1.05], [0, 1.05]], C.white, 1.02, 0, -.35); b.box(.36, .5, .34, C.white, 1.02, .62, -.35, { r: .07, s: 2 }); b.lathe([[0, 0], [.1, .02], [.15, .1], [.16, .12], [.13, .1], [0, .05]], "#e9f4fb", 1.02, 1, -.35); b.tube([[1.12, 1.05, -.35], [1.13, 1.25, -.35], [1.04, 1.27, -.35], [1.02, 1.16, -.35]], .012, C.steel, { m: "metal" });
    b.tube([[1.02, .98, -.42], [1.2, 1.5, -.6], [.95, 2.05, -.75], [.35, 2.13, -.75], [.02, 2.02, -.72]], .022, C.white, { seg: 30 }); b.box(.34, .1, .2, C.white, 0, 1.96, -.72, { r: .05, s: 2, rx: .3 }); b.box(.26, .02, .13, "#fff6d8", 0, 1.905, -.705, { r: .01, m: "glow", rx: .3 });
    b.tube([[-.62, .78, .5], [-.8, .9, .3], [-.86, .96, .02]], .02, C.white); b.box(.46, .035, .34, C.white, -.84, .97, .04, { r: .017 }); b.box(.4, .012, .28, C.steel, -.84, .992, .04, { r: .006, m: "metal" });
    for (let i = 0; i < 5; i++) { b.cyl(.0075, .0075, .22, i % 2 ? C.steel : "#eef3f7", -1 + i * .075, 1.008, .04, { m: "metal", rx: Math.PI / 2, n: 8, ry: 0 }); b.cap(.013, .05, [C.coral, C.cobalt, C.sun, C.leaf, C.lilac][i], -1 + i * .075, 1.01, .13, { rx: Math.PI / 2 }); }
    b.lathe([[0, 0], [.2, 0], [.2, .03], [.03, .06], [.03, .42], [.17, .45], [.18, .5], [.14, .54], [0, .54]], C.cobalt, -.75, 0, -.95); b.pop();
    this.solid(-4.8, -3.7, .95, 2.5); this.solid(-3.78, -4.35, .5, .5); this.solid(-5.55, -4.95, .4, .4);
    // стол врача у западной стены
    b.push(-7.5, 0, -3.3, Math.PI / 2); this.desk(b, 1.7, .72, C.wood); b.box(.72, .44, .035, "#ffffff", 0, 1.13, -.16, { r: .016 }); b.cyl(.03, .03, .16, C.steel, 0, .84, -.18, { m: "metal" }); b.box(.26, .015, .16, C.steel, 0, .762, -.16, { m: "metal" }); b.box(.42, .018, .14, "#ffffff", -.02, .765, .14, { r: .008 }); b.sph(.035, "#ffffff", .3, .77, .14, { sy: .5, sz: 1.4 }); b.cyl(.045, .04, .1, C.coral, -.62, .81, .1); b.box(.22, .03, .3, C.cobalt, .6, .77, .02, { r: .01, ry: .2 }); b.box(.2, .03, .28, C.sun, .6, .8, .02, { r: .01, ry: -.1 }); b.pop();
    this.screen(.67, .39, -7.655, 1.13, -3.3, Math.PI / 2, "plan"); this.solid(-7.5, -3.3, .8, 1.75);
    b.push(-6.72, 0, -3.3, -Math.PI / 2); this.stool(b, C.cobalt); b.pop(); this.solid(-6.72, -3.3, .4, .4);
    // столешница вдоль восточной стены
    b.box(.62, .86, 4.1, C.white, -1.97, .43, -4.25, { r: .03 }); b.box(.68, .05, 4.2, "#ffd9d2", -1.98, .885, -4.25, { r: .02 }); for (let i = 0; i < 5; i++) { b.box(.02, .6, .74, "#ffffff", -2.29, .48, -6 + .1 + i * .82, { r: .01 }); b.cap(.012, .2, C.coral, -2.315, .66, -5.9 + i * .82, { rx: Math.PI / 2 }); }
    this.solid(-1.98, -4.25, .75, 4.2);
    b.lathe([[0, .0], [.13, .0], [.18, .06], [.19, .08], [.165, .07], [0, .03]], "#e9f4fb", -1.98, .88, -2.75); b.tube([[-1.78, .9, -2.75], [-1.78, 1.18, -2.75], [-1.92, 1.22, -2.75], [-1.97, 1.13, -2.75]], .014, C.steel, { m: "metal" }); b.box(.32, .8, .9, C.white, -1.81, 1.95, -3.3, { r: .03 }); b.box(.02, .72, .4, "#7ccdf0", -1.975, 1.95, -3.52, { r: .01 }); b.box(.02, .72, .4, "#7ccdf0", -1.975, 1.95, -3.08, { r: .01 });
    // типодонт
    b.push(-2, .91, -5.55, -Math.PI / 2); this.typodont(b); b.pop();
    // лоток со щипцами
    b.push(-2, .915, -4.25, -Math.PI / 2); b.box(.86, .025, .36, C.steel, 0, 0, 0, { m: "metal", r: .012 }); [C.coral, C.cobalt, C.sun, C.leaf, C.lilac, C.ink].forEach((col, i) => this.plier(b, -.34 + i * .137, .03, .02, col, i)); b.pop();
    // книжный шкаф
    b.push(-7.72, 0, -5.55, Math.PI / 2); this.shelf(b, 1.45); b.pop(); this.solid(-7.7, -5.55, .5, 1.5);
    this.plant(b, -2.1, -1.65, 1.05); this.plant(b, -7.55, -1.65, .8);
    this.scene.add(b.build({ cast: true }));
    this.windowView(3.1, 1.35, -4.75, 1.85, -6.43, 0);
    this.poster(.9, 1.2, -7.92, 1.95, -2, Math.PI / 2, (c, W, H) => { c.fillStyle = C.coral; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.font = `800 ${W * .13}px Unbounded, sans-serif`; c.textAlign = "center"; c.fillText("Арка", W / 2, H * .16); c.fillText("улыбки", W / 2, H * .27); const y0 = H * .5; c.fillStyle = "#c62f3d"; c.beginPath(); c.moveTo(W * .08, y0 - 10); c.quadraticCurveTo(W / 2, y0 + H * .42, W * .92, y0 - 10); c.quadraticCurveTo(W / 2, y0 - H * .04, W * .08, y0 - 10); c.fill(); c.fillStyle = "#fff"; [[-3, .5, 40], [-2, .62, 52], [-1, .8, 66], [0, 1, 84]].forEach(([i, k]) => { for (const s of i ? [-1, 1] : [1, -1]) { const x = W / 2 + s * (Math.abs(i) + .5) * W * .095, hh = H * .23 * k; rrect(c, x - W * .043, y0 - 6, W * .086, hh, 14); c.fill(); } }); });
    this.people.vera = makePerson({ name: "Вера", hair: "#8d3f2c", style: "long", top: "#ffc53d", pants: "#34406e", shoe: "#ff5b4a", pose: "lie" }); this.people.vera.position.set(-4.8, .62, -4.02); this.people.vera.visible = false; this.scene.add(this.people.vera);
    this.hot({ id: "chair", room: R, at: [-4.8, .95, -4.1], size: [1, .95, 2.4], label: "Кресло", view: [-3.75, -2.75] });
    this.hot({ id: "desk", room: R, at: [-7.55, 1.05, -3.3], size: [.8, .8, 1.5], label: "Компьютер: план лечения", view: [-6.1, -2.75] });
    this.hot({ id: "typodont", room: R, at: [-2, 1.12, -5.55], size: [.6, .5, .8], label: "Типодонт: высота брекетов", view: [-3.1, -5.55] });
    this.hot({ id: "pliers", room: R, at: [-2, 1.02, -4.25], size: [.65, .4, 1.1], label: "Лоток со щипцами", view: [-3.0, -4.25] });
    this.hot({ id: "books", room: R, at: [-7.72, 1.05, -5.55], size: [.6, 2, 1.45], label: "Книжный шкаф: лекции", view: [-6.4, -5.3] });
    this.hot({ id: "sink", room: R, at: [-1.98, 1.05, -2.75], size: [.5, .5, .5], label: "Раковина", view: [-3, -2.75] });
  },
  desk(b, w, d, col) { b.box(w, .05, d, col, 0, .73, 0, { r: .02 }); for (const s of [-1, 1]) b.box(.06, .7, d - .08, C.white, s * (w / 2 - .07), .355, 0, { r: .02 }); b.box(w - .2, .34, .03, C.white, 0, .52, -d / 2 + .06, { r: .012 }); },
  stool(b, col) { b.lathe([[0, 0], [.22, 0], [.23, .03], [.04, .07], [.035, .42], [.19, .45], [.21, .5], [.17, .55], [0, .55]], col, 0, 0, 0); b.box(.36, .3, .07, col, 0, .85, -.2, { r: .035, s: 2, rx: -.1 }); b.tube([[0, .45, -.1], [0, .55, -.24], [0, .8, -.23]], .018, C.steel, { m: "metal" }); },
  plier(b, x, y, z, col, i) { b.push(x, y, z, .06 * (i % 3 - 1)); for (const s of [-1, 1]) { b.cap(.013, .15, col, s * .023, .008 + (s > 0 ? .004 : 0), .085, { rx: Math.PI / 2, ry: s * .13 }); b.cap(.0075, .04, C.steel, s * .008, .008, -.045, { rx: Math.PI / 2, ry: -s * .1, m: "metal" }); } b.cyl(.017, .017, .022, C.steel, 0, .01, -.005, { m: "metal", n: 14 }); b.pop(); },
  typodont(b) { b.lathe([[0, 0], [.13, 0], [.13, .03], [.03, .05], [.025, .22], [0, .22]], C.ink, 0, 0, -.05); for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; pts.push([Math.cos(a) * .15, .29 + s * .062, Math.sin(a) * .17 - .04]); } b.tube(pts, .04, "#ff8b86", { seg: 28 }); for (let i = 0; i < 12; i++) { const a = Math.PI * (i + .5) / 12; b.box(.034, .052, .03, "#fffdf6", Math.cos(a) * .15, .29 + s * .024, Math.sin(a) * .17 - .04, { r: .011, ry: Math.PI / 2 - a }); b.box(.014, .013, .012, C.steel, Math.cos(a) * .17, .29 + s * .026, Math.sin(a) * .19 - .04, { r: .003, ry: Math.PI / 2 - a, m: "metal" }); } } },
  shelf(b, w) { b.box(w, 2, .4, C.white, 0, 1, -.06, { r: .03 }); for (let r = 0; r < 4; r++) { b.box(w - .1, .4, .3, "#dfeaf2", 0, .3 + r * .47, .02, { r: .01, m: "matte" }); let x = -w / 2 + .12; while (x < w / 2 - .12) { if (Math.random() < .1) { x += .1; continue; } const t = .035 + Math.random() * .035, hh = .24 + Math.random() * .1; b.box(t, hh, .2, pick([C.coral, C.cobalt, C.sun, C.lilac, C.sky, C.ink, C.leaf, "#ffffff"]), x + t / 2, .105 + r * .47 + hh / 2, .12, { r: .006, rz: Math.random() < .12 ? .12 : 0 }); x += t + .004; } } },
  screen(w, hh, x, y, z, ry, kind) {
    const t = canvasTex(640, Math.round(640 * hh / w), (c, W, H) => {
      if (kind === "maestro") { c.fillStyle = "#1c2347"; c.fillRect(0, 0, W, H); c.fillStyle = "#2b3566"; c.fillRect(0, 0, W * .2, H); for (let i = 0; i < 6; i++) { rrect(c, 14, 20 + i * 50, W * .2 - 28, 34, 9); c.fillStyle = i === 1 ? C.coral : "#3d4a86"; c.fill(); } for (let i = 0; i < 14; i++) { const a = Math.PI * (i + .5) / 14, x2 = W * .6 + Math.cos(a) * W * .27, y2 = H * .26 + Math.sin(a) * H * .54; c.save(); c.translate(x2, y2); c.rotate(a - Math.PI / 2); rrect(c, -20, -17, 40, 34, 13); c.fillStyle = [3, 9].includes(i) ? C.sun : "#f6f3ea"; c.fill(); c.restore(); } }
      else { c.fillStyle = "#f3f7ff"; c.fillRect(0, 0, W, H); c.fillStyle = C.cobalt; c.fillRect(0, 0, W, 54); c.fillStyle = "#fff"; c.font = "700 28px Onest, sans-serif"; c.fillText("План лечения", 22, 37); for (let i = 0; i < 5; i++) { rrect(c, 22, 78 + i * 56, 30, 30, 8); c.fillStyle = i < 3 ? C.leaf : "#cdd7ee"; c.fill(); rrect(c, 66, 84 + i * 56, 200 + (i * 67) % 160, 18, 9); c.fillStyle = "#b9c6e6"; c.fill(); } c.save(); const k = 1.15; c.translate(W * .63, 66); c.beginPath(); c.rect(0, 0, 220, 270); c.clip(); c.scale(k, k); c.translate(-CEPH_BOX.x, -CEPH_BOX.y); drawCeph(c, cephLandmarks()); c.restore(); }
    }); this.scene.add(plane(w, hh, t, x, y, z, ry));
  },
  diag() {
    const b = new Builder(), R = "diag";
    // негатоскоп на северной стене
    b.box(1.74, 1.92, .1, "#ffffff", 1.2, 1.72, -6.4, { r: .04, s: 2 }); const t = canvasTex(856, 944, (c) => { const k = 4; c.scale(k, k); c.translate(-CEPH_BOX.x, -CEPH_BOX.y); drawCeph(c, cephLandmarks({ SNA: 82, SNB: 76, MP: 22, LF: .52, OB: 6, PP: 1 })); }); this.scene.add(plane(1.6, 1.76, t, 1.2, 1.72, -6.345, 0));
    b.push(1.2, 0, -6.05); this.desk(b, 1.9, .55, "#a995f5"); b.box(.3, .02, .22, "#ffffff", -.5, .765, .05, { r: .008, ry: .2 }); b.box(.3, .02, .02, C.sun, -.46, .785, .06, { r: .004, ry: .5 }); b.cyl(.04, .035, .1, C.coral, .7, .81, .02); for (let i = 0; i < 4; i++) b.cap(.007, .12, [C.cobalt, C.leaf, C.sun, C.ink][i], .69 + i * .009, .88, .01 + i * .006, { rz: (i - 1.5) * .13 }); b.pop(); this.solid(1.2, -6.1, 2, .7);
    // цефалостат
    b.push(3.1, 0, -4.4); b.box(.9, .06, .9, "#ffffff", 0, .03, 0, { r: .03 }); b.box(.26, 2.25, .24, "#ffffff", .25, 1.15, -.25, { r: .06, s: 2 }); b.box(.24, .6, .26, C.cobalt, .25, 1.7, -.23, { r: .06, s: 2 }); b.box(2.1, .16, .2, "#ffffff", -.62, 2.16, -.2, { r: .07, s: 2 }); b.box(.3, .42, .3, C.coral, .02, 1.75, .08, { r: .08, s: 2 }); b.cyl(.05, .07, .1, C.ink, -.17, 1.75, .08, { rz: Math.PI / 2 }); b.cap(.03, .34, "#ffffff", -1.5, 1.95, -.1); for (const s of [-1, 1]) { b.cap(.012, .3, C.steel, -1.5, 1.68, -.1 + s * .16, { m: "metal" }); b.sph(.028, C.ink, -1.5, 1.52, -.1 + s * .14); } b.cap(.012, .3, C.steel, -1.34, 1.72, -.1, { m: "metal" }); b.box(.03, .5, .42, C.ink, -1.68, 1.62, -.1, { r: .012 }); b.pop();
    this.solid(3.1, -4.4, 1, 1);
    // кондилограф: кресло пациента, стойка, экран
    b.push(-.75, 0, -4.1, Math.PI / 2 - .2); this.stool(b, C.sun); b.pop(); this.solid(-.75, -4.1, .5, .5);
    b.push(-1.12, 0, -5.35, Math.PI / 2); this.desk(b, 1.25, .62, "#ffffff"); b.box(.7, .44, .035, C.ink, 0, 1.13, -.2, { r: .016 }); b.cyl(.03, .03, .16, C.steel, 0, .84, -.2, { m: "metal" }); b.box(.26, .015, .16, C.steel, 0, .762, -.18, { m: "metal" });
    b.tube([[-.5, .78, .16], [-.52, .9, .1], [-.4, .97, .04], [-.28, .9, .1], [-.3, .78, .16]], .011, C.steel, { m: "metal" }); b.box(.07, .06, .02, C.coral, -.52, .82, .16, { r: .008 }); b.box(.07, .06, .02, C.coral, -.28, .82, .16, { r: .008 }); b.pop(); this.solid(-1.15, -5.35, .7, 1.3);
    const ct = canvasTex(640, 400, (c, W, H) => { c.fillStyle = "#0e1433"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(140,160,240,.25)"; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(i * 42, 0); c.lineTo(i * 42, H); c.moveTo(0, i * 42); c.lineTo(W, i * 42); c.stroke(); } const cv = condCurve("recip"); for (const [p, col] of [[cv.open, C.coral], [cv.close, "#5fd3ff"]]) { c.strokeStyle = col; c.lineWidth = 7; c.lineJoin = "round"; c.beginPath(); p.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](110 + x * 34, 40 + y * 30)); c.stroke(); } });
    this.scene.add(plane(.65, .4, ct, -1.31, 1.13, -5.35, Math.PI / 2));
    this.plant(b, 3.6, -1.6, 1); this.scene.add(b.build({ cast: true }));
    this.poster(1.3, .9, 3.92, 1.95, -2.6, -Math.PI / 2, (c, W, H) => { c.fillStyle = "#f3f1ff"; c.fillRect(0, 0, W, H); const k = H / 236; c.save(); c.scale(k, k); c.translate(-CEPH_BOX.x, -CEPH_BOX.y); drawCeph(c, cephLandmarks()); c.restore(); c.fillStyle = C.ink; c.textAlign = "left"; c.font = `800 ${W * .066}px Unbounded, sans-serif`; c.fillText("SNA 82°", W * .66, H * .28); c.fillText("SNB 80°", W * .66, H * .46); c.fillText("ANB 2°", W * .66, H * .64); });
    const T = this.people.taya = makePerson({ name: "Тая", hair: "#20202e", style: "bun", top: "#a995f5", pants: "#a995f5", shoe: "#ffffff", glasses: true }); T.position.set(2.75, 0, -2.3); T.rotation.y = -2.5; this.scene.add(T); this.solid(2.75, -2.3, .45, .45);
    this.hot({ id: "lightbox", room: R, at: [1.2, 1.6, -6.3], size: [1.8, 1.9, .5], label: "Негатоскоп: ТРГ", view: [1.2, -4.5] });
    this.hot({ id: "cond", room: R, at: [-.95, .95, -4.85], size: [.95, 1.1, 2.1], label: "Кондилограф и лицевая дуга", view: [.55, -4.3] });
    this.hot({ id: "cephalostat", room: R, at: [2.6, 1.4, -4.4], size: [1.9, 1.7, .9], label: "Цефалостат", view: [2.0, -2.9] });
    this.hot({ id: "taya", room: R, person: "taya", at: [2.75, .85, -2.3], size: [.7, 1.6, .7], label: "Рентгенолог Тая", view: [1.7, -3.1] });
  },
  lab() {
    const b = new Builder(), R = "lab";
    b.box(5.7, .06, .72, C.wood, -5, .88, 5.68, { r: .02 }); b.box(5.6, .84, .6, "#ffffff", -5, .43, 5.72, { r: .02 }); for (let i = 0; i < 7; i++) b.box(.72, .6, .02, i % 2 ? "#ffe6a8" : "#ffffff", -7.4 + i * .8, .47, 5.41, { r: .008 }); this.solid(-5, 5.7, 5.8, .8);
    // место для гибки проволоки
    b.push(-5, .91, 5.6, Math.PI); b.box(.95, .02, .46, C.night, 0, .01, 0, { r: .008 }); const pts = [[-.38, .06, .02]]; for (let i = 0; i < 5; i++) { const x = -.3 + i * .14; pts.push([x, .06, .02], [x, .1, .02], [x - .05, .1, .02], [x - .05, .13, .02], [x + .03, .13, .02], [x + .03, .06, .02]); } pts.push([.42, .06, .02]); b.tube(pts, .006, "#f2f5f8", { m: "metal", t: .08, seg: 180, n: 6 });
    for (const s of [-1, 1]) b.box(.03, .07, .05, C.coral, s * .4, .045, .02, { r: .01 }); this.plier(b, .3, .03, .16, C.coral, 0); this.plier(b, .12, .03, .17, C.cobalt, 2); b.cyl(.03, .03, .012, C.steel, -.3, .03, .16, { m: "metal" }); b.tor(.085, .004, C.steel, -.3, .03, .16, { m: "metal", rx: Math.PI / 2 }); b.pop();
    b.tube([[-4.35, .9, 5.85], [-4.35, 1.4, 5.9], [-4.6, 1.6, 5.75], [-4.85, 1.5, 5.62]], .014, C.ink, { seg: 24 }); b.lathe([[0, .1], [.04, .1], [.1, 0], [.09, 0], [0, .06]], C.coral, -4.9, 1.42, 5.6, { rz: -.3 }); b.sph(.045, "#fff3c9", -4.9, 1.43, 5.6, { m: "glow" });
    // компьютер с Маэстро
    b.push(-7.1, 0, 5.6, Math.PI); b.box(.86, .52, .035, C.ink, 0, 1.24, -.1, { r: .016 }); b.cyl(.03, .03, .14, C.steel, 0, .96, -.12, { m: "metal" }); b.box(.3, .015, .18, C.steel, 0, .918, -.1, { m: "metal" }); b.box(.42, .018, .14, "#ffffff", 0, .92, .16, { r: .008 }); b.sph(.035, "#ffffff", .32, .925, .16, { sy: .5, sz: 1.4 }); b.pop(); this.screen(.8, .47, -7.1, 1.24, 5.678, Math.PI, "maestro");
    // 3D-принтер и модели
    b.push(-3.05, .91, 5.65, Math.PI); b.box(.5, .14, .46, C.ink, 0, .07, 0, { r: .04, s: 2 }); b.box(.44, .4, .4, "#ff9d2e", 0, .35, 0, { r: .04, m: "glass", s: 2 }); b.box(.08, .46, .08, C.steel, 0, .37, -.16, { m: "metal" }); b.box(.24, .03, .24, C.steel, 0, .42, 0, { m: "metal" }); for (let i = 0; i < 9; i++) { const a = Math.PI * (i + .5) / 9; b.box(.024, .035, .022, "#f7c78b", Math.cos(a) * .08, .385, Math.sin(a) * .08 - .03, { r: .008 }); } b.pop();
    for (let m = 0; m < 4; m++) { b.push(-3.75 - (m % 2) * .28, .91 + Math.floor(m / 2) * .075, 5.62, Math.PI + m * .1); b.box(.22, .04, .17, "#f5efe0", 0, .02, 0, { r: .02, m: "matte" }); for (let i = 0; i < 10; i++) { const a = Math.PI * (i + .5) / 10; b.box(.02, .03, .018, "#fffaf0", Math.cos(a) * .08, .05, Math.sin(a) * .08 - .04, { r: .007 }); } b.pop(); }
    // полки, стол в центре с капами
    for (let r = 0; r < 2; r++) { b.box(2.2, .04, .24, C.white, -3.4, 1.62 + r * .42, 5.93, { r: .015 }); for (let i = 0; i < 9; i++) b.push(-4.3 + i * .22, 1.64 + r * .42, 5.92, Math.PI), b.box(.17, .14 + (i * 7 % 4) * .03, .16, [C.sky, C.coral, "#ffffff", C.lilac, C.sun][(i + r * 2) % 5], 0, .08, 0, { r: .02 }), b.pop(); }
    b.lathe([[0, 0], [.34, 0], [.34, .04], [.06, .08], [.06, .68], [.62, .72], [.64, .76], [.62, .78], [0, .78]], C.white, -3.6, 0, 3.4); this.solid(-3.6, 3.4, 1.05, 1.05);
    b.push(-3.6, .79, 3.4, -.5); for (let m = 0; m < 3; m++) { const pts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; pts.push([Math.cos(a) * .12 - .24 + m * .26, .035, Math.sin(a) * .14 - .05 + (m % 2) * .08]); } b.tube(pts, .028, "#bfeaff", { m: "glass", seg: 26 }); b.tube(pts, .012, "#ffffff", { m: "glass", seg: 26 }); } b.pop();
    this.plant(b, -2.4, 1.6, .9); this.scene.add(b.build({ cast: true })); this.windowView(1.9, 1.15, -7.93, 1.9, 3.3, Math.PI / 2);
    const T = this.people.pasha = makePerson({ name: "Паша", hair: "#d98b3a", style: "curly", top: "#ffffff", pants: "#34406e", shoe: "#ff5b4a", glove: "#7fc4ee", glasses: true }); T.position.set(-6.4, 0, 3.9); T.rotation.y = 2.4; this.scene.add(T); this.solid(-6.4, 3.9, .45, .45);
    this.hot({ id: "bench", room: R, at: [-5, 1.1, 5.6], size: [1.25, .75, .6], label: "Стол гибки: МПД и петли", view: [-5, 4.45] });
    this.hot({ id: "maestro", room: R, at: [-7.1, 1.2, 5.6], size: [1.0, .75, .6], label: "Компьютер: Maestro 3D", view: [-7.0, 4.65] });
    this.hot({ id: "printer", room: R, at: [-3.05, 1.2, 5.6], size: [.65, .65, .6], label: "3D-принтер", view: [-3.05, 4.55] });
    this.hot({ id: "aligners", room: R, at: [-3.6, .85, 3.4], size: [1.1, .4, 1.1], label: "Капы на столе", view: [-4.6, 2.6] });
    this.hot({ id: "pasha", room: R, person: "pasha", at: [-6.4, .85, 3.9], size: [.7, 1.6, .7], label: "Техник Паша", view: [-5.4, 3.1] });
  },
  gnath() {
    const b = new Builder(), R = "gnath";
    b.push(1, 0, 5.5, Math.PI); this.desk(b, 2.6, .8, C.wood); b.pop(); this.solid(1, 5.5, 2.7, .9);
    // артикулятор
    b.push(.35, .755, 5.42, Math.PI); b.box(.3, .02, .22, C.ink, 0, .01, 0, { r: .01 }); for (const s of [-1, 1]) { b.box(.025, .24, .03, C.steel, s * .12, .13, -.08, { r: .008, m: "metal" }); b.sph(.024, C.steel, s * .12, .26, -.08, { m: "metal" }); b.box(.05, .04, .05, C.coral, s * .12, .285, -.075, { r: .01 }); } b.box(.27, .02, .2, C.ink, 0, .315, .0, { r: .01 }); b.cyl(.007, .007, .3, C.steel, 0, .165, .13, { m: "metal" }); b.box(.12, .05, .1, "#f5efe0", 0, .285, .02, { r: .02, m: "matte" }); b.box(.12, .06, .1, "#f5efe0", 0, .05, .02, { r: .02, m: "matte" });
    for (let i = 0; i < 10; i++) { const a = Math.PI * (i + .5) / 10; for (const s of [-1, 1]) b.box(.019, .03, .016, "#fffaf0", Math.cos(a) * .052, .165 + s * .0155, Math.sin(a) * .06 + .01, { r: .006 }); } for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; p.push([Math.cos(a) * .052, .165 + s * .05, Math.sin(a) * .06 + .01]); } b.tube(p, .024, "#f5efe0", { m: "matte" }); } b.pop();
    // череп-модель сустава
    b.push(1.6, .755, 5.42, Math.PI - .5); b.lathe([[0, 0], [.1, 0], [.1, .025], [.02, .04], [.018, .12], [0, .12]], C.ink, 0, 0, 0); b.sph(.13, "#fff6e3", 0, .33, -.02, { sz: 1.22, sy: .98, n: 24 }); b.box(.13, .09, .1, "#fff6e3", 0, .22, .09, { r: .04, s: 2 }); for (const s of [-1, 1]) { b.sph(.036, C.ink, s * .048, .3, .118, { sz: .5 }); b.cap(.013, .07, "#ffe9c4", s * .092, .255, .05, { rx: 1.3 }); b.tube([[s * .085, .24, -.03], [s * .082, .14, -.02], [s * .06, .12, .06], [0, .12, .125]], .017, "#ffe9c4"); b.sph(.02, C.coral, s * .087, .247, -.03); } b.sph(.013, C.ink, 0, .245, .138, { sy: 1.5 }); for (let i = 0; i < 8; i++) { const a = Math.PI * (i + .5) / 8; for (const s of [0, 1]) b.box(.016, .02, .012, "#ffffff", Math.cos(a) * .05, .172 - s * .022, .07 + Math.sin(a) * .066, { r: .005 }); } b.pop();
    b.box(.26, .04, .34, C.cobalt, 2.05, .78, 5.4, { r: .01, ry: .3 }); b.box(.24, .035, .32, C.coral, 2.05, .815, 5.4, { r: .01, ry: .1 }); b.cyl(.045, .04, .1, "#ffffff", -.05, .8, 5.35);
    b.push(2.9, 0, 3.05, -.5); this.chair(b, C.lilac); b.pop(); this.solid(2.9, 3.15, 1.1, 2);
    b.push(-1.72, 0, 3.6, Math.PI / 2); this.shelf(b, 1.5); b.pop(); this.solid(-1.7, 3.6, .5, 1.6); this.plant(b, 3.55, 5.6, 1.1);
    this.scene.add(b.build({ cast: true })); this.windowView(2, 1.1, 1, 1.95, 6.03, Math.PI);
    const T = this.people.artur = makePerson({ name: "Артур", hair: "#3a3f52", style: "short", top: "#ff8b74", coat: "#ffffff", pants: "#34406e", shoe: "#17203a", skin: "#f3c19d" }); T.position.set(.2, 0, 3.5); T.rotation.y = 2.8; this.scene.add(T); this.solid(.2, 3.5, .45, .45);
    this.hot({ id: "artic", room: R, at: [.35, .95, 5.4], size: [.6, .6, .6], label: "Артикулятор", view: [.35, 4.3] });
    this.hot({ id: "skull", room: R, at: [1.6, 1, 5.4], size: [.6, .65, .6], label: "Череп: читаем кривые сустава", view: [1.5, 4.3] });
    this.hot({ id: "artur", room: R, person: "artur", at: [.2, .85, 3.5], size: [.7, 1.6, .7], label: "Гнатолог Артур", view: [.9, 2.4] });
  },
  lobby() {
    const b = new Builder(), R = "lobby";
    // стойка
    b.push(7.3, 0, -3.1, -Math.PI / 2 + Math.PI); b.box(2.6, 1.02, .5, C.white, 0, .51, .3, { r: .2, s: 3 }); b.box(2.7, .06, .6, C.coral, 0, 1.05, .3, { r: .03, s: 2 }); b.box(2.4, .05, .5, C.wood, 0, .74, -.15, { r: .02 }); b.box(.5, .32, .03, C.ink, -.5, 1.02, -.1, { r: .014 }); b.box(.2, .1, .14, "#ffffff", .75, 1.13, .3, { r: .03 }); b.cyl(.05, .045, .1, C.sun, -.95, 1.13, .3); for (let i = 0; i < 4; i++) b.sph(.04, [C.coral, "#ffffff", C.lilac, C.sun][i], -.98 + i * .025, 1.25 + (i % 2) * .04, .28 + (i % 3) * .03); b.pop(); this.solid(7.0, -3.1, .8, 2.7);
    // диваны
    for (const [x, z, ry, c1] of [[8.45, 3.2, -Math.PI / 2, C.cobalt], [6.7, 5.55, Math.PI, C.sun]]) { b.push(x, 0, z, ry); b.box(2, .3, .78, c1, 0, .28, .02, { r: .13, s: 3 }); b.box(2, .52, .24, c1, 0, .62, -.3, { r: .11, s: 3 }); for (const s of [-1, 1]) b.box(.22, .46, .78, c1, s * .95, .38, .02, { r: .1, s: 3 }); b.box(.36, .32, .14, C.coral, -.6, .6, -.08, { r: .06, s: 2, rx: -.3, rz: .15 }); for (const s of [-1, 1]) b.cyl(.03, .02, .14, C.ink, s * .85, .07, .2); b.pop(); }
    this.solid(8.45, 3.2, .85, 2.1); this.solid(6.7, 5.55, 2.1, .85);
    b.lathe([[0, 0], [.2, 0], [.2, .03], [.03, .06], [.03, .36], [.38, .38], [.4, .41], [.38, .43], [0, .43]], "#ffffff", 6.9, 0, 3.6); this.solid(6.9, 3.6, .6, .6); b.box(.24, .012, .32, C.coral, 6.85, .437, 3.55, { r: .004, ry: .3 }); b.box(.24, .012, .32, C.sky, 7, .45, 3.66, { r: .004, ry: -.4 });
    // кофе
    b.push(4.45, 0, 3.6, Math.PI / 2); b.box(1.5, .9, .55, "#ffffff", 0, .45, 0, { r: .04 }); b.box(1.56, .05, .6, C.wood, 0, .92, 0, { r: .02 }); b.box(.34, .42, .34, C.coral, -.35, 1.16, -.02, { r: .07, s: 2 }); b.box(.2, .14, .1, C.ink, -.35, 1.06, .15, { r: .02 }); b.cyl(.012, .012, .05, C.steel, -.35, 1.12, .16, { m: "metal" }); b.box(.22, .02, .16, C.steel, -.35, .955, .15, { m: "metal" }); b.cyl(.036, .03, .07, "#ffffff", -.35, 1, .15); for (let i = 0; i < 6; i++) b.cyl(.036, .03, .07, [C.sky, C.sun, C.lilac][i % 3], .05 + (i % 3) * .1, .985, i < 3 ? -.08 : .06); b.sph(.13, "#fff", .5, 1.03, 0, { sy: .55 }); for (let i = 0; i < 5; i++) b.tor(.035, .016, ["#d98b3a", "#c56f27"][i % 2], .43 + (i % 3) * .06, 1.1 + (i > 2) * .02, -.03 + (i % 2) * .06, { rx: 1.3 }); b.pop(); this.solid(4.45, 3.6, .65, 1.6);
    // аквариум
    b.push(6, 0, -6); b.box(1.7, .7, .5, "#ffffff", 0, .35, 0, { r: .05 }); b.box(1.6, .07, .46, C.cobalt, 0, .74, 0, { r: .02 }); b.box(1.6, .06, .46, C.cobalt, 0, 1.52, 0, { r: .02 }); b.box(1.54, .1, .4, "#ffd9a0", 0, .82, 0, { r: .03, m: "matte" }); for (let i = 0; i < 7; i++) b.tube([[-.65 + i * .21, .84, -.08], [-.63 + i * .21, 1.0, -.06], [-.67 + i * .21, 1.12 + (i % 3) * .08, -.08]], .014, i % 2 ? "#39a86b" : "#ff8bb0", { n: 6 }); b.pop(); this.solid(6, -6, 1.75, .6);
    const gl = new Builder(); gl.box(1.56, .74, .42, "#7fd9ff", 6, 1.14, -6, { m: "glass", r: .02 }); this.scene.add(gl.build());
    for (let i = 0; i < 6; i++) { const f = new Builder(), col = [C.coral, C.sun, "#ffffff", C.lilac, "#ff8b3d", C.cobalt][i]; f.sph(.05, col, 0, 0, 0, { sx: 1.35, sz: .55 }); f.add(flat("fin", () => new THREE.ConeGeometry(.04, .06, 10)), col, -.08, 0, 0, { rz: -Math.PI / 2, sz: .35 }); for (const s of [-1, 1]) f.sph(.009, C.ink, .038, .01, s * .022, { n: 8 }); const g = f.build(); this.scene.add(g); const ph = i * 1.7, sp = .35 + i * .06; this.spin.push(t => { const a = t * sp + ph; g.position.set(6 + Math.cos(a) * .58, 1.0 + (i % 3) * .14 + Math.sin(t * 1.3 + i) * .03, -6 + Math.sin(a) * .11); g.rotation.y = Math.sin(a) > 0 ? Math.PI : 0; }); }
    // входная дверь
    b.box(.1, 2.4, 1.9, C.white, 8.95, 1.2, .3, { r: .03 }); b.box(.06, 2.2, .82, "#a9defa", 8.9, 1.2, -.13, { r: .02 }); b.box(.06, 2.2, .82, "#a9defa", 8.9, 1.2, .73, { r: .02 }); for (const s of [-1, 1]) b.cap(.018, .5, C.steel, 8.84, 1.15, .3 + s * .09, { m: "metal" });
    this.plant(b, 8.5, 1.75, 1.15); this.plant(b, 8.5, -1.05, 1.15); this.plant(b, 4.5, -6, 1.2); this.scene.add(b.build({ cast: true }));
    this.windowView(2.6, 1.4, 8.92, 1.8, 3.5, -Math.PI / 2); this.sign("Кабинет ортодонта", C.coral, 8.92, 2.1, -3.1, -Math.PI / 2, 3);
    this.poster(1.5, 1, 4.08, 1.95, -3.4, Math.PI / 2, (c, W, H) => { c.fillStyle = C.sun; c.fillRect(0, 0, W, H); c.fillStyle = C.ink; c.textAlign = "left"; c.font = `800 ${W * .078}px Unbounded, sans-serif`; c.fillText("Сначала сустав,", W * .07, H * .22); c.fillText("потом зубы", W * .07, H * .38); c.lineWidth = 13; c.lineCap = "round"; c.strokeStyle = C.coral; const cv = condCurve("recip"); c.beginPath(); cv.open.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](W * .14 + x * W * .058, H * .5 + y * H * .038)); c.stroke(); c.strokeStyle = C.cobalt; c.beginPath(); cv.close.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](W * .14 + x * W * .058, H * .5 + y * H * .038)); c.stroke(); });
    const add = (id, o, x, z, ry) => { const p = this.people[id] = makePerson(o); p.position.set(x, 0, z); p.rotation.y = ry; this.scene.add(p); return p; };
    add("yulia", { name: "Юля", hair: "#f0c36a", style: "bob", top: "#ff5b4a", pants: "#34406e" }, 7.9, -3.45, -Math.PI / 2 + .25).position.y = .3; this.solid(7.9, -3.1, .5, .5);
    add("lina", { name: "Лина", hair: "#2b1d2f", style: "bob", top: "#2f5bff", coat: "#ffffff", pants: "#7fc4ee", shoe: "#ffc53d", skin: "#e8b48c" }, 5.35, 2.6, .9); this.solid(5.35, 2.6, .45, .45);
    add("veraSit", { name: "Вера", hair: "#8d3f2c", style: "long", top: "#ffc53d", pants: "#34406e", shoe: "#ff5b4a", pose: "sit" }, 8.3, 3.1, -Math.PI / 2);
    this.hot({ id: "veraSit", room: R, person: "veraSit", at: [8.3, .8, 3.1], size: [.8, 1.3, .7], label: "Вера, пациентка", view: [6.9, 2.45] });
    this.hot({ id: "lina", room: R, person: "lina", at: [5.35, .85, 2.6], size: [.7, 1.6, .7], label: "Ортодонт Лина", view: [6.5, 1.9] });
    this.hot({ id: "yulia", room: R, person: "yulia", at: [7.4, .95, -3.1], size: [1.4, 1.7, 2.4], label: "Администратор Юля", view: [5.6, -2.7] });
    this.hot({ id: "coffee", room: R, at: [4.5, 1.1, 3.95], size: [.6, .6, .6], label: "Кофемашина", view: [5.7, 4] });
    this.hot({ id: "fish", room: R, at: [6, 1.1, -6], size: [1.6, .95, .5], label: "Аквариум", view: [6, -4.75] });
  },
};
