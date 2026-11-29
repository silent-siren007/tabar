// A parametric, schematic skull. It is not a scan: every shape comes from a handful of
// numbers (content/species.json → skull), which is what lets one skull morph into another.
import * as THREE from 'three';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const boxy = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

export function createSkull(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 200);
  camera.position.set(0, 0, 62);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-20, 30, 40); scene.add(key);

  const root = new THREE.Group(); scene.add(root);
  const bone = new THREE.MeshStandardMaterial({ color: 0xe9dfc8, roughness: .85 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x1c2227 });
  const tooth = new THREE.MeshStandardMaterial({ color: 0xfaf6ea, roughness: .6 });
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x8fa5ae, wireframe: true, transparent: true, opacity: .22 });

  // One continuous cranium (braincase + face) plus a separate mandible.
  function makeSet(mat, solidSet) {
    const g = new THREE.Group();
    const part = name => { const geo = new THREE.SphereGeometry(1, 96, 64); const mesh = new THREE.Mesh(geo, mat.clone());
      mesh.userData.part = name; mesh.userData.unit = geo.attributes.position.array.slice();
      if (solidSet) { geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(mesh.userData.unit.length).fill(1), 3)); mesh.material.vertexColors = true; }
      g.add(mesh); return mesh; };
    return { g, cranium: part('cranium'), jaw: part('jaw') };
  }
  const solid = makeSet(bone, true);
  const teeth = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), tooth); teeth.userData.part = 'jaw'; solid.g.add(teeth);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), dark), eyeR = eyeL.clone(), nose = eyeL.clone();
  for (const m of [eyeL, eyeR, nose]) { m.userData.part = 'face'; solid.g.add(m); }
  const ghost = makeSet(ghostMat, false); ghost.g.visible = false;
  root.add(solid.g, ghost.g);

  // Which named part a point of the unit sphere belongs to.
  const region = (x, y, z) => (z > .35 && Math.abs(y - .04) < .13) ? 'brow' : (z > .05 && y < -.08) ? 'face' : 'brain';

  function deform(mesh, fn) {
    const u = mesh.userData.unit, pos = mesh.geometry.attributes.position;
    for (let i = 0; i < u.length; i += 3) { const p = fn(u[i], u[i + 1], u[i + 2]); pos.array[i] = p[0]; pos.array[i + 1] = p[1]; pos.array[i + 2] = p[2]; }
    pos.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere();
  }

  // p: {cc, vault, forehead, brow, prognathism, jaw, chin, crest, bun}
  function craniumFn(p) {
    const a = Math.cbrt(p.cc / 1350);
    const W = 7 * a, H = 6.6 * a * p.vault, L = 9 * a * (1.25 - .25 * p.vault), fw = 5.2 + 1.3 * p.jaw, drop = 5.2 + 2 * p.jaw;
    const fn = (x, y, z) => {
      let px = x * W, py = y * H, pz = z * L - 1;
      if (y < -.45) py = H * (-.45 + (y + .45) * .3);                                   // flat skull base
      if (z > 0 && y > 0) { const k = (1 - p.forehead) * smooth(0, 1, y) * z; pz -= k * L * .32; py -= k * H * .1; }
      py += p.crest * 1.7 * Math.exp(-(x * x) / .012) * Math.max(0, y) * smooth(-.7, -.2, z) * smooth(.75, .3, z);
      pz -= p.bun * 1.4 * Math.exp(-Math.pow((y + .05) / .35, 2)) * Math.pow(Math.max(0, -z), 3);
      const f = smooth(.12, -.3, y) * smooth(-.05, .45, z);                              // the face grows out of the front-lower quarter
      const low = smooth(-.1, -.8, y);
      px = px * (1 - f) + f * boxy(x, .8) * fw * (1 - .25 * low) * 1.25;
      py -= f * drop * smooth(.1, -.75, y);
      pz += f * (L * .12 * (1 - z) * 2 + .8 + 5.2 * p.prognathism * low);
      pz += p.brow * 1.9 * Math.exp(-Math.pow((y - .04) / .09, 2)) * smooth(.3, .8, z);   // brow ridge
      pz -= .9 * Math.exp(-Math.pow((y + .22) / .12, 2)) * smooth(.4, .9, z) * Math.exp(-(x * x) / .5) * (0.4 + p.brow); // dip below the brow
      return [px, py, pz];
    };
    return { fn, H, fw, drop };
  }
  const unit = (x, y, z) => { const n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; };

  function shape(set, p, extras) {
    const c = craniumFn(p); deform(set.cranium, c.fn);
    const mouth = c.fn(...unit(0, -.86, .5)), jh = 1.5 + p.jaw, jw = c.fw * .82, jd = 3 + 2.4 * p.prognathism;
    const jy = mouth[1] - jh + .5, jz = mouth[2] - jd * .55;
    deform(set.jaw, (x, y, z) => {
      let pz = jz + boxy(z, .8) * jd;
      pz += p.chin * 1.2 * Math.exp(-Math.pow((y + .8) / .35, 2)) * Math.max(0, z) * Math.exp(-(x * x) / .2);
      pz -= (1 - p.chin) * 1.4 * Math.max(0, -y) * Math.max(0, z);
      const back = smooth(.2, -1, z);                                                    // the ramus rises at the back
      return [boxy(x, .8) * jw * (1 - .2 * smooth(0, -1, y)) * (1 + .12 * back), jy + boxy(y, .8) * jh + back * Math.max(0, y) * (2.5 + p.jaw), pz];
    });
    if (extras) {
      const e = c.fn(...unit(.42, -.2, .88)), n = c.fn(...unit(0, -.55, .84)), r = 1.25 + .15 * p.jaw;
      eyeL.position.set(-e[0], e[1], e[2] - r * .45); eyeR.position.set(e[0], e[1], e[2] - r * .45); eyeL.scale.set(r * 1.1, r, r); eyeR.scale.set(r * 1.1, r, r);
      nose.position.set(0, n[1], n[2] - .35); nose.scale.set(.85, 1.25, .6);
      teeth.position.set(0, mouth[1] - .1, jz + .2); teeth.scale.set(jw * .9, .45, jd * .98);
    }
    set.g.position.y = -(jy - jh + c.H) / 2;                                             // keep the whole skull centred
  }
  function paint(part) {
    const m = solid.cranium, u = m.userData.unit, col = m.geometry.attributes.color;
    for (let i = 0; i < u.length; i += 3) { const on = part && region(u[i], u[i + 1], u[i + 2]) === part; col.array[i] = 1; col.array[i + 1] = on ? .78 : 1; col.array[i + 2] = on ? .42 : 1; }
    col.needsUpdate = true; solid.jaw.material.emissive.setHex(part === 'jaw' ? 0x6a4a08 : 0);
  }

  let rotY = -1.05, rotX = .08, tY = rotY, tX = rotX, dirty = true, hot = null;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.position.z = w / h < .9 ? 62 / Math.max(.55, w / h) * .8 : 62; camera.updateProjectionMatrix(); dirty = true;
  }
  function frame() {
    if (Math.abs(tY - rotY) + Math.abs(tX - rotX) > .001) { rotY += (tY - rotY) * .15; rotX += (tX - rotX) * .15; dirty = true; }
    if (dirty) { dirty = false; root.rotation.set(rotX, rotY, 0); renderer.render(scene, camera); }
    requestAnimationFrame(frame);
  }
  new ResizeObserver(resize).observe(canvas); resize(); requestAnimationFrame(frame);

  // drag to rotate, tap to pick a part
  const ray = new THREE.Raycaster(); let drag = null; const onPick = [];
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, ry: tY, rx: tX, moved: 0 }; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved > 4) { tY = drag.ry + dx * .01; tX = Math.max(-1.2, Math.min(1.2, drag.rx + dy * .01)); } });
  canvas.addEventListener('pointerup', e => { if (drag && drag.moved <= 4) { const b = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(solid.g.children, false)[0]; let part = hit ? hit.object.userData.part : null;
      if (part === 'cranium') { const u = hit.object.userData.unit, i = hit.face.a * 3; part = region(u[i], u[i + 1], u[i + 2]); }
      onPick.forEach(f => f(part)); } drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });

  return {
    set(p) { shape(solid, p, true); dirty = true; },
    setGhost(p) { shape(ghost, p, false); dirty = true; },
    showGhost(v) { ghost.g.visible = v; dirty = true; },
    highlight(part) { if (part !== hot) { hot = part; paint(part); } dirty = true; },
    view(name) { if (name === 'front') { tY = 0; tX = 0; } else if (name === 'top') { tY = -Math.PI / 2; tX = 1.2; } else { tY = -Math.PI / 2 + .25; tX = .05; } },
    colors(boneHex, socketHex) { for (const m of [solid.cranium, solid.jaw]) m.material.color.set(boneHex); dark.color.set(socketHex); dirty = true; },
    onPick(f) { onPick.push(f); }
  };
}
