"use strict";
// ---------- Сборщик геометрии: всё в вершинных цветах, один материал — один вызов отрисовки ----------
const MAT = {};
function initMaterials(env) {
  const std = (r, m, e, o) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: r, metalness: m, envMap: env, envMapIntensity: e }, o));
  MAT.matte = std(.9, 0, .55);
  MAT.vinyl = std(.24, 0, .85);
  MAT.metal = std(.22, .92, 1.25);
  MAT.glass = std(.08, .1, 1.5, { transparent: true, opacity: .28, depthWrite: false });
  MAT.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
}
const GEO = {};
function rboxGeo(w, hh, d, r, s) {
  const key = [w, hh, d, r, s].join(); if (GEO[key]) return GEO[key];
  const n = s * 2 + 1; r = Math.min(w / 2, hh / 2, d / 2, r);
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(), P = g.attributes.position.array, N = g.attributes.normal.array;
  const bx = w / 2 - r, by = hh / 2 - r, bz = d / 2 - r, half = .5 / n, v = new THREE.Vector3();
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    v.set(x - Math.sign(x) * half, y - Math.sign(y) * half, z - Math.sign(z) * half).normalize();
    P[i] = bx * Math.sign(x) + v.x * r; P[i + 1] = by * Math.sign(y) + v.y * r; P[i + 2] = bz * Math.sign(z) + v.z * r;
    N[i] = v.x; N[i + 1] = v.y; N[i + 2] = v.z;
  }
  return GEO[key] = g;
}
const flat = (key, make) => GEO[key] || (GEO[key] = make().toNonIndexed());
class Builder {
  constructor() { this.k = {}; this.st = [new THREE.Matrix4()]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(s, s, s));
    this.st.push(this.st[this.st.length - 1].clone().multiply(m)); return this;
  }
  pop() { this.st.pop(); return this; }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, "YXZ")), new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)).premultiply(this.st[this.st.length - 1]);
    const nm = new THREE.Matrix3().getNormalMatrix(m), kind = o.m || "vinyl", b = this.k[kind] || (this.k[kind] = { p: [], n: [], c: [] });
    const P = geo.attributes.position.array, N = geo.attributes.normal.array, v = new THREE.Vector3(), c = new THREE.Color(color);
    for (let i = 0; i < P.length; i += 3) {
      v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); b.p.push(v.x, v.y, v.z);
      v.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z);
      b.c.push(c.r, c.g, c.b);
    }
    return this;
  }
  box(w, hh, d, c, x, y, z, o = {}) { return this.add(rboxGeo(w, hh, d, o.r ?? .02, o.s ?? 1), c, x, y, z, o); }
  slab(w, hh, d, c, x, y, z, o = {}) { return this.add(flat("slab" + [w, hh, d], () => new THREE.BoxGeometry(w, hh, d)), c, x, y, z, { m: "matte", ...o }); }
  cyl(a, b, hh, c, x, y, z, o = {}) { const n = o.n || 20; return this.add(flat("cyl" + [a, b, hh, n], () => new THREE.CylinderGeometry(a, b, hh, n)), c, x, y, z, o); }
  sph(r, c, x, y, z, o = {}) { const n = o.n || 18; return this.add(flat("sph" + [r, n], () => new THREE.SphereGeometry(r, n, Math.ceil(n * .7))), c, x, y, z, o); }
  cap(r, len, c, x, y, z, o = {}) { return this.add(flat("cap" + [r, len], () => new THREE.CapsuleGeometry(r, len, 5, 12)), c, x, y, z, o); }
  tor(R, r, c, x, y, z, o = {}) { const a = o.arc || Math.PI * 2; return this.add(flat("tor" + [R, r, a], () => new THREE.TorusGeometry(R, r, 8, 28, a)), c, x, y, z, o); }
  lathe(pts, c, x, y, z, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.n || 24).toNonIndexed(), c, x, y, z, o); }
  tube(pts, r, c, o = {}) { const cu = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!o.closed, "catmullrom", o.t ?? .5); return this.add(new THREE.TubeGeometry(cu, o.seg || pts.length * 6, r, o.n || 8, !!o.closed).toNonIndexed(), c, 0, 0, 0, o); }
  build(o = {}) {
    const g = new THREE.Group();
    for (const k in this.k) {
      const b = this.k[k], ge = new THREE.BufferGeometry();
      ge.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3)); ge.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3)); ge.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
      const m = new THREE.Mesh(ge, MAT[k]); m.castShadow = !!o.cast && k !== "glass" && k !== "glow"; m.receiveShadow = k === "matte" || k === "vinyl"; if (k === "glass") m.renderOrder = 5;
      g.add(m);
    }
    return g;
  }
}
// текстура с холста
function canvasTex(w, hh, draw, o = {}) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = hh; draw(cv.getContext("2d"), w, hh);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
}
function plane(w, hh, tex, x, y, z, ry = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), o.lit ? new THREE.MeshStandardMaterial({ map: tex, roughness: .8, envMap: MAT.matte.envMap, envMapIntensity: .5 }) : new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha }));
  m.position.set(x, y, z); m.rotation.set(o.rx || 0, ry, 0, "YXZ"); return m;
}
// студийное окружение для бликов на глянце
function makeEnv(renderer) {
  const s = new THREE.Scene(), add = (c, i, w, hh, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color("#b9c3cf");
  add("#ffffff", 5.5, 5, 2.4, 0, 6, 0); add("#ffffff", 3.4, 1.4, 5, 5, 3, 3); add("#dff1ff", 2.6, 6, 3, -4, 2, -6); add("#ffe3cf", 1.9, 4, 2, -6, 1, 4); add("#8b93a3", 1, 14, 14, 0, -5, 0);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .03).texture; g.dispose(); return t;
}
