"use strict";
// ---------- Персонажи: глянцевые виниловые фигурки с большой головой ----------
function makePerson(o = {}) {
  const P = Object.assign({ skin: "#ffd2b3", hair: "#3b2a24", style: "bob", top: "#7fc4ee", coat: null, pants: "#7fc4ee", shoe: "#ffffff", mask: false, glasses: false, blush: "#ff9d8a", cap: null }, o);
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  const b = new Builder(), sit = P.pose === "sit", lie = P.pose === "lie";
  // ноги
  for (const s of [-1, 1]) {
    if (lie) { b.cap(.085, .34, P.pants, s * .1, .1, .42, { rx: Math.PI / 2 }); b.sph(.1, P.shoe, s * .1, .13, .68, { sy: 1.2, sz: .9 }); }
    else if (sit) { b.cap(.09, .22, P.pants, s * .11, .5, .17, { rx: Math.PI / 2 }); b.cap(.08, .2, P.pants, s * .11, .28, .36); b.sph(.1, P.shoe, s * .11, .08, .41, { sy: .75, sz: 1.35 }); }
    else { b.cap(.095, .24, P.pants, s * .11, .28, 0); b.sph(.105, P.shoe, s * .115, .075, .035, { sy: .72, sz: 1.38 }); }
  }
  // туловище
  const by = lie ? .16 : sit ? .5 : .47, main = P.coat || P.top;
  const torso = [[0, 0], [.19, .01], [.225, .06], [.215, .2], [.175, .38], [.11, .46], [0, .48]];
  if (lie) { b.push(0, .17, .2, 0, -Math.PI / 2 + .12); b.lathe(torso, main, 0, 0, 0, { sz: .8 }); b.pop(); }
  else {
    b.lathe(P.coat && !sit ? [[0, -.12], [.23, -.12], [.245, -.06], [.225, .1], [.2, .24], [.17, .38], [.11, .46], [0, .48]] : torso, main, 0, by, 0, { sz: .82 });
    b.sph(.075, P.skin, 0, by + .455, .03, { sy: .9 });
    if (P.coat) { b.box(.12, .3, .03, P.top, 0, by + .3, .128, { r: .015, rx: -.18 }); for (const s of [-1, 1]) b.box(.05, .3, .028, "#ffffff", s * .075, by + .285, .137, { r: .013, rx: -.2, rz: s * .14 }); b.box(.09, .07, .02, "#ffffff", .115, by + .1, .168, { r: .01 }); b.cyl(.008, .008, .07, "#2f5bff", .12, by + .15, .175, { n: 8 }); }
    else { b.tor(.062, .014, "#ffffff", 0, by + .43, .055, { rx: 1.15, sy: 1.1 }); b.box(.08, .065, .02, new THREE.Color(P.top).multiplyScalar(.86), .1, by + .22, .162, { r: .01 }); }
  }
  body.add(b.build());
  // руки
  const arm = s => { const a = new THREE.Group(), q = new Builder(); q.cap(.062, .19, main, 0, -.13, 0); q.sph(.066, P.glove || P.skin, 0, -.29, .005, { sy: 1.05 }); q.sph(.026, P.glove || P.skin, -s * .045, -.275, .045); a.add(q.build());
    if (lie) { a.position.set(s * .23, .22, -.1); a.rotation.set(-1.3, 0, s * .25); } else { a.position.set(s * .2, by + .385, 0); a.rotation.set(sit ? -.75 : -.1, 0, s * .3); } body.add(a); return a; };
  const armL = arm(-1), armR = arm(1);
  // голова
  const q = new Builder(), H = P.hair;
  q.sph(.29, P.skin, 0, .27, 0, { sy: .93, sz: .92, n: 28 });
  for (const s of [-1, 1]) q.sph(.055, P.skin, s * .285, .235, .0, { sx: .5 });
  if (P.style === "bald") { /* только брови */ }
  else {
    const cr = new THREE.SphereGeometry(.312, 30, 18, 0, Math.PI * 2, 0, Math.PI * .56).toNonIndexed();
    q.add(cr, H, 0, .282, -.028, { rx: -.34, sy: .98 });
    if (P.style === "bob") { q.sph(.3, H, 0, .2, -.095, { sy: .98, sz: .72, n: 24 }); for (const s of [-1, 1]) q.sph(.12, H, s * .235, .15, .015, { sy: 1.5, sx: .62 }); [[-.15, .44, .2, -.5], [.02, .46, .235, .1], [.16, .43, .195, .6]].forEach(([x, y, z, r]) => q.sph(.105, H, x, y, z, { sy: .62, rz: r, sz: .55 })); }
    if (P.style === "short") { [[-.17, .5, .13, .4], [-.05, .54, .17, .2], [.09, .53, .16, -.3], [.19, .47, .11, -.7]].forEach(([x, y, z, r]) => q.sph(.105, H, x, y, z, { sy: .75, rz: r })); for (const s of [-1, 1]) q.sph(.07, H, s * .272, .32, .03, { sy: 1.5, sx: .5 }); }
    if (P.style === "bun") { q.sph(.13, H, 0, .62, -.09); q.tor(.075, .02, "#ff5b4a", 0, .535, -.075, { rx: 1.45 }); [[-.13, .465, .175, -.7], [.13, .465, .175, .7]].forEach(([x, y, z, r]) => q.sph(.13, H, x, y, z, { sy: .5, rz: r, sz: .55 })); }
    if (P.style === "curly") for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .1 + .2 * Math.sqrt(i / 26); q.sph(.092, H, Math.cos(a) * r * 1.05, .56 - r * r * 2.3, Math.sin(a) * r - .05, { n: 12 }); }
    if (P.style === "long") { q.sph(.3, H, 0, .12, -.12, { sy: 1.25, sz: .62, n: 24 }); for (const s of [-1, 1]) q.cap(.062, .3, H, s * .255, .1, .015, { rz: s * .05 }); [[-.13, .465, .18, -.55], [.12, .46, .185, .6]].forEach(([x, y, z, r]) => q.sph(.135, H, x, y, z, { sy: .52, rz: r, sz: .5 })); }
  }
  if (P.cap) { q.add(new THREE.SphereGeometry(.325, 30, 14, 0, Math.PI * 2, 0, Math.PI * .43).toNonIndexed(), P.cap, 0, .29, -.02, { rx: -.2 }); q.tor(.3, .022, P.cap, 0, .355, -.012, { rx: 1.37 }); }
  // лицо
  const browC = new THREE.Color(P.style === "bald" ? "#6b4a3a" : H).multiplyScalar(.8);
  for (const s of [-1, 1]) {
    q.cap(.0095, .05, browC, s * .105, .345, .252, { rz: Math.PI / 2 + s * .16 });
    if (!P.closed) { q.sph(.034, "#20130f", s * .105, .262, .247, { sy: 1.32, sz: .42 }); q.sph(.0105, "#ffffff", s * .105 + .012, .281, .262, { n: 10 }); }
    else q.tor(.03, .007, "#20130f", s * .105, .27, .252, { arc: Math.PI, rz: Math.PI });
    q.sph(.034, P.blush, s * .165, .19, .222, { sy: .6, sz: .22 });
    if (P.glasses) q.tor(.062, .009, "#17203a", s * .105, .265, .268, { ry: s * .16 });
  }
  if (P.glasses) q.cap(.007, .05, "#17203a", 0, .272, .28, { rz: Math.PI / 2 });
  if (P.mask) { q.sph(.158, P.mask === true ? "#f4fbff" : P.mask, 0, .155, .165, { sy: .74, sz: .74, n: 22 }); for (const s of [-1, 1]) { q.cap(.006, .17, "#ffffff", s * .215, .215, .14, { rz: s * .9, ry: s * .7 }); } for (const y of [.13, .16, .19]) q.box(.16, .006, .01, "#dbe9f2", 0, y, .28, { r: .003 }); }
  else { q.tor(.036, .0085, "#a63b34", 0, .185, .259, { arc: Math.PI, rz: Math.PI, sy: .75 }); q.sph(.017, P.skin, 0, .222, .272, { n: 10 }); }
  head.add(q.build());
  head.position.set(0, lie ? .16 : by + .45, lie ? -.42 : 0); const headY = head.position.y;
  if (lie) head.rotation.x = -1.02;
  body.add(head); root.add(body);
  // мягкая тень-пятно
  if (!lie) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: .5 })); sh.rotation.x = -Math.PI / 2; sh.position.y = .012; root.add(sh); }
  const base = head.rotation.clone(); let look = 0, tilt = 0, ph = Math.random() * 9;
  root.userData = {
    name: P.name, walk: false, talk: 0,
    tick(dt, t, eye) {
      ph += dt;
      const u = root.userData;
      if (u.walk) { body.position.y = Math.abs(Math.sin(ph * 9)) * .035; body.rotation.z = Math.sin(ph * 9) * .035; armL.rotation.x = Math.sin(ph * 9) * .5; armR.rotation.x = -Math.sin(ph * 9) * .5; }
      else { body.position.y = 0; body.rotation.z = 0; body.scale.y = 1 + Math.sin(ph * 2) * .006; if (!sit && !lie) { armL.rotation.x = -.1 + Math.sin(ph * 1.3) * .04; armR.rotation.x = u.talk > 0 ? -1 + Math.sin(ph * 6) * .16 : -.1 - Math.sin(ph * 1.3) * .04; } }
      if (u.talk > 0) { u.talk -= dt; head.position.y = headY + Math.sin(ph * 13) * .012; }
      if (lie) { head.rotation.z = Math.sin(ph * .8) * .03; return; }
      const dx = eye.x - root.position.x, dz = eye.z - root.position.z, d = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
      const goal = d < 5 && Math.abs(a) < 1.5 ? clamp(a, -.85, .85) : Math.sin(ph * .4) * .25; look = lerp(look, goal, Math.min(1, dt * 4));
      tilt = lerp(tilt, d < 2.2 ? -.1 : 0, dt * 3);
      head.rotation.set(base.x + tilt, look, Math.sin(ph * .9) * .02);
    },
  };
  return root;
}
let _blob; const blobTex = () => _blob || (_blob = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, "rgba(23,20,40,.75)"); g.addColorStop(.55, "rgba(23,20,40,.28)"); g.addColorStop(1, "rgba(23,20,40,0)"); c.fillStyle = g; c.fillRect(0, 0, w, w); }));
