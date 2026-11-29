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

  function makeSet(mat) {
    const g = new THREE.Group();
    const part = (name, m) => { const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 40), (m || mat).clone()); mesh.userData.part = name; mesh.userData.unit = mesh.geometry.attributes.position.array.slice(); g.add(mesh); return mesh; };
    return { g, brain: part('brain'), face: part('face'), jaw: part('jaw'), brow: part('brow') };
  }
  const solid = makeSet(bone);
  const teeth = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), tooth); teeth.userData.part = 'jaw'; solid.g.add(teeth);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), dark), eyeR = eyeL.clone(), nose = eyeL.clone();
  for (const m of [eyeL, eyeR, nose]) { m.userData.part = 'face'; solid.g.add(m); }
  const ghost = makeSet(ghostMat); ghost.g.visible = false;
  root.add(solid.g, ghost.g);

  function deform(mesh, fn) {
    const u = mesh.userData.unit, pos = mesh.geometry.attributes.position;
    for (let i = 0; i < u.length; i += 3) { const p = fn(u[i], u[i + 1], u[i + 2]); pos.array[i] = p[0]; pos.array[i + 1] = p[1]; pos.array[i + 2] = p[2]; }
    pos.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere();
  }

  // p: {cc, vault, forehead, brow, prognathism, jaw, chin, crest, bun}
  function shape(set, p, extras) {
    const a = Math.cbrt(p.cc / 1350);
    const W = 7 * a, H = 6.6 * a * p.vault, L = 9 * a * (1.25 - .25 * p.vault);
    deform(set.brain, (x, y, z) => {
      let px = x * W, py = y * H, pz = z * L - 1;
      if (z > 0 && y > 0) { const k = (1 - p.forehead) * smooth(0, 1, y) * z; pz -= k * L * .32; py -= k * H * .1; }
      py += p.crest * 1.7 * Math.exp(-(x * x) / .012) * Math.max(0, y) * smooth(-.7, -.2, z) * smooth(.75, .3, z);
      pz -= p.bun * 1.4 * Math.exp(-Math.pow((y + .05) / .35, 2)) * Math.pow(Math.max(0, -z), 3);
      return [px, py, pz];
    });
    const fw = 5 + 1.5 * p.jaw, fh = 3 + 1.2 * p.jaw, fd = 2.6 + 2 * p.prognathism;
    const fy = -H * .45 - fh + 1.2, fz = (L - 1) - fd * .8 + p.prognathism * 4.2;
    deform(set.face, (x, y, z) => [boxy(x, .75) * fw * (1 - .18 * smooth(0, -1, y)), fy + boxy(y, .75) * fh, fz + boxy(z, .75) * fd + p.prognathism * 3 * smooth(.25, -1, y) * Math.max(0, z)]);
    const jh = 1.5 + p.jaw, jw = fw * .8, jy = fy - fh - jh + .9, jz = fz + p.prognathism * 2.2 - .6;
    deform(set.jaw, (x, y, z) => {
      let pz = jz + boxy(z, .75) * fd * .95;
      pz += p.chin * 1.1 * Math.exp(-Math.pow((y + .8) / .35, 2)) * Math.max(0, z) * Math.exp(-(x * x) / .2);
      pz -= (1 - p.chin) * 1.3 * Math.max(0, -y) * Math.max(0, z);
      return [boxy(x, .75) * jw * (1 - .15 * smooth(0, -1, y)), jy + boxy(y, .75) * jh, pz];
    });
    const ey = fy + fh * .5, ez = fz + fd * .8;
    deform(set.brow, (x, y, z) => [x * fw * .97, ey + 1.7 + y * (.45 + .75 * p.brow), ez - .9 + z * (.7 + 1.5 * p.brow) - Math.abs(x) * 1.2]);
    if (extras) {
      eyeL.position.set(-fw * .45, ey, ez); eyeR.position.set(fw * .45, ey, ez); eyeL.scale.setScalar(1.5); eyeR.scale.setScalar(1.5);
      nose.position.set(0, fy - fh * .12, fz + fd * .93 + p.prognathism * 1.2); nose.scale.set(.95, 1.3, .7);
      teeth.position.set(0, fy - fh + .15, jz + .25 + p.prognathism * .5); teeth.scale.set(jw * .93, .42, fd * .97);
    }
    set.g.position.y = -(fy - fh - jh) / 2 - H / 2 + 1; // keep the whole skull centred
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
      const hit = ray.intersectObjects(solid.g.children, false)[0]; onPick.forEach(f => f(hit ? hit.object.userData.part : null)); } drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });

  return {
    set(p) { shape(solid, p, true); dirty = true; },
    setGhost(p) { shape(ghost, p, false); dirty = true; },
    showGhost(v) { ghost.g.visible = v; dirty = true; },
    highlight(part) { hot = part; for (const m of [solid.brain, solid.face, solid.jaw, solid.brow]) m.material.emissive.setHex(m.userData.part === part ? 0x6a4a08 : 0x000000); dirty = true; },
    view(name) { if (name === 'front') { tY = 0; tX = 0; } else if (name === 'top') { tY = -Math.PI / 2; tX = 1.2; } else { tY = -Math.PI / 2 + .25; tX = .05; } },
    colors(boneHex, socketHex) { for (const m of [solid.brain, solid.face, solid.jaw, solid.brow]) m.material.color.set(boneHex); dark.color.set(socketHex); dirty = true; },
    onPick(f) { onPick.push(f); }
  };
}
