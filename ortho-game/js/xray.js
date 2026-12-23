"use strict";
// ---------- Кабинет «Рентген и МРТ» ----------
World.mri = function () {
  const b = new Builder(), R = "mri", M = "#5cc79a", W = C.white;
  // томограф: кольцо, стол, катушка для сустава
  b.push(-12.55, 1.16, -.6);
  b.lathe([[.47, -.6], [.5, -.72], [.58, -.78], [.9, -.8], [1.06, -.74], [1.13, -.6], [1.15, 0], [1.13, .6], [1.06, .74], [.9, .8], [.58, .78], [.5, .72], [.47, .6], [.46, 0], [.47, -.6]], W, 0, 0, 0, { rz: Math.PI / 2, n: 64 });
  b.tor(.6, .035, C.coral, .79, 0, 0, { ry: Math.PI / 2 }); b.tor(.97, .022, M, .765, 0, 0, { ry: Math.PI / 2 }); b.box(.05, .16, .3, C.ink, .79, .78, .0, { r: .02 }); b.box(.02, .1, .22, "#8fe0ff", .818, .78, 0, { r: .01, m: "glow" });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.sph(.026, [C.sun, C.cobalt, C.leaf][i], .8, -.12 + i * .12, s * .8);
  b.box(1.5, .5, 1.3, W, 0, -.93, 0, { r: .1, s: 2 }); b.pop();
  b.box(3.1, .09, .54, W, -11.65, .77, -.6, { r: .045, s: 2 }); b.box(2.9, .05, .46, C.cobalt, -11.6, .83, -.6, { r: .025, s: 2 }); b.box(.9, .68, .42, "#e8eef2", -10.75, .38, -.6, { r: .08, s: 2 }); b.box(.98, .07, .5, M, -10.75, .05, -.6, { r: .03 });
  b.tube([[-12.25, .86, -.88], [-12.25, 1.18, -.86], [-12.25, 1.28, -.6], [-12.25, 1.18, -.34], [-12.25, .86, -.32]], .022, W, { seg: 26 }); for (const s of [-1, 1]) b.cyl(.09, .09, .04, C.coral, -12.25, 1.06, -.6 + s * .27, { rx: Math.PI / 2 });
  this.solid(-12.55, -.6, 1.75, 2.35); this.solid(-11.1, -.6, 1.75, .62);
  // станция врача за стеклом
  b.push(-9.15, 0, -2.78); this.desk(b, 1.9, .7, C.wood); for (const s of [-1, 1]) { b.box(.78, .56, .035, C.ink, s * .42, 1.2, -.18, { r: .016, ry: -s * .12 }); b.cyl(.025, .025, .18, C.steel, s * .42, .85, -.2, { m: "metal" }); b.box(.24, .015, .16, C.steel, s * .42, .762, -.18, { m: "metal" }); } b.box(.42, .018, .14, "#ffffff", 0, .765, .12, { r: .008 }); b.sph(.035, "#ffffff", .3, .77, .12, { sy: .5, sz: 1.4 }); b.cyl(.045, .04, .1, C.sun, -.78, .81, .1); b.box(.22, .03, .3, C.lilac, .78, .77, .06, { r: .01, ry: -.2 }); b.pop(); this.solid(-9.15, -2.8, 2, .8);
  const scr = (o, x, ry) => this.scene.add(plane(.72, .5, canvasTex(576, 400, (c, w, hh) => drawMR(c, 0, 0, w, hh, o)), x, 1.2, -2.936, ry)); scr({ x: 0, hr: 9.8, seq: "PD" }, -9.572, .12); scr({ x: 9.4, hr: 11.3, seq: "PD", seed: 5 }, -8.728, -.12);
  b.box(.08, 1.1, 1.9, W, -10.45, .55, -2.25, { r: .03 }); b.box(.08, .08, 1.9, W, -10.45, 2.3, -2.25, { r: .03 }); for (const z of [-3.16, -1.33]) b.box(.08, 1.2, .08, W, -10.45, 1.7, z, { r: .03 }); this.solid(-10.45, -2.25, .16, 2);
  b.push(-9.15, 0, -2.02, Math.PI); this.stool(b, M); b.pop(); this.solid(-9.15, -2.02, .4, .4);
  // негатоскоп с режимами
  b.box(2.5, 1.02, .09, W, -9.75, 1.65, 2.33, { r: .035, s: 2 }); ["T1", "PD", "T2", "FS"].forEach((q, i) => this.scene.add(plane(.57, .86, canvasTex(300, 452, (c, w, hh) => { drawMR(c, 0, 0, w, hh, { x: 0, hr: 9, seq: q, f: { fluid: .7, edema: 1 }, seed: i + 2 }); c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(0, hh - 54, w, 54); c.fillStyle = "#fff"; c.font = "700 30px Onest, sans-serif"; c.textAlign = "center"; c.fillText(MR_SEQ[q].n, w / 2, hh - 17); }), -9.75 + 1.5 * .605 - i * .605, 1.65, 2.28, Math.PI)));
  // КЛКТ
  b.push(-12.85, 0, 1.72); b.box(.95, .06, .8, W, 0, .03, 0, { r: .03 }); b.box(.24, 2.2, .24, W, -.32, 1.12, .2, { r: .07, s: 2 }); b.box(.26, .5, .26, C.lilac, -.32, 1.75, .2, { r: .07, s: 2 }); b.box(.2, .14, .9, W, -.1, 2.1, -.02, { r: .06, s: 2 }); b.cyl(.09, .09, .14, C.ink, .06, 2.03, -.02); b.box(.16, .16, 1.02, W, .06, 1.9, -.02, { r: .06, s: 2 }); b.box(.22, .5, .2, C.coral, .06, 1.66, -.46, { r: .07, s: 2 }); b.box(.3, .42, .08, C.ink, .06, 1.66, .42, { r: .03 }); b.box(.28, .03, .2, "#e8eef2", .06, 1.44, -.02, { r: .014 }); b.cap(.02, .2, C.steel, -.12, 1.42, -.02, { rz: Math.PI / 2, m: "metal" }); b.pop();
  b.push(-12.4, 0, 1.62, Math.PI / 2); this.stool(b, C.sun); b.pop(); this.solid(-12.75, 1.7, 1.15, .95);
  this.plant(b, -8.45, 1.95, .95); this.plant(b, -13.55, -2.75, 1.1);
  this.scene.add(b.build({ cast: true }));
  const gl = new Builder(); gl.box(.03, 1.2, 1.8, "#cdeffb", -10.45, 1.7, -2.25, { m: "glass", r: .01 }); this.scene.add(gl.build());
  this.poster(1.25, 1.25, -12.2, 1.95, -3.12, 0, (c, w, hh) => { drawMR(c, 0, 0, w, hh, { x: 0, hr: 11.6, seq: "PD" }, { zoom: 1.35, mx: 0, my: 0 }); mrClock(c, w, hh); });
  this.people.gleb = makePerson({ name: "Глеб", hair: "#5a3b26", style: "short", top: "#5cc79a", pants: "#5cc79a", shoe: "#ffffff", skin: "#f2c6a2", glasses: true }); this.people.gleb.position.set(-11.35, 0, 1.5); this.people.gleb.rotation.y = 1.9; this.scene.add(this.people.gleb); this.solid(-11.35, 1.5, .45, .45);
  const v = this.people.veraMri = makePerson({ name: "Вера", hair: "#8d3f2c", style: "long", top: "#ffc53d", pants: "#34406e", shoe: "#ff5b4a", pose: "lie" }); v.position.set(-11.55, .76, -.6); v.rotation.y = Math.PI / 2; v.visible = false; this.scene.add(v);
  this.hot({ id: "scanner", room: R, at: [-11.9, 1.15, -.6], size: [2.4, 1.6, 1.8], label: "Томограф: сделать МРТ сустава", view: [-9.9, .35] });
  this.hot({ id: "mrstation", room: R, at: [-9.15, 1.15, -2.85], size: [1.9, .9, .6], label: "Станция: читаем МРТ сустава", view: [-9.15, -1.45] });
  this.hot({ id: "mrseq", room: R, at: [-9.75, 1.65, 2.25], size: [2.5, 1.1, .3], label: "Негатоскоп: режимы МРТ", view: [-9.75, .75] });
  this.hot({ id: "cbct", room: R, at: [-12.75, 1.5, 1.65], size: [1, 1.5, 1], label: "КЛКТ", view: [-11.75, .95] });
  this.hot({ id: "gleb", room: R, person: "gleb", at: [-11.35, .85, 1.5], size: [.7, 1.6, .7], label: "Врач МРТ Глеб", view: [-10.35, .75] });
};
// циферблат поверх снимка: центр — центр головки
function mrClock(c, w, hh, o = {}) { const x = o.x ?? w * .5, y = o.y ?? hh * .5, r = o.r ?? Math.min(w, hh) * .36; c.save(); c.strokeStyle = "rgba(255,255,255,.75)"; c.setLineDash([7, 7]); c.lineWidth = 2; for (const hr of [8, 9, 10, 11, 12]) { const a = -Math.PI / 2 - (12 - hr) * 30 * RAD; c.beginPath(); c.moveTo(x + Math.cos(a) * r * .2, y + Math.sin(a) * r * .2); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); c.fillStyle = "#fff"; c.font = `700 ${Math.max(15, r * .15)}px Unbounded, Onest, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(hr, x + Math.cos(a) * r * 1.16, y + Math.sin(a) * r * 1.16); } c.restore(); }
