import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { touchControls } from './touch.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import * as P from './plan.js';
import { CIRCUITS, energized } from './electric.js';
import { buildTP, buildTS, wire as tube } from './boards.js';
import { KINDS, SOCKETS, EXITS, EXIT_DROP, SHIFT, SPREAD, exitPath, exitPoint, boxHeight, boxSpec, lightBox, teeBoxes, conductorPaths, conduitSegments, mount as wallMount } from './wiring.js';
import { boxKeyAt } from './empalmes.js';
import { plateDataUrl } from './drawings.js';
import { CABLES, ACO_PTS, EARTH_PTS } from './cables.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Recorridos agrupados por circuito (para la vista normal y los metros)
export function circuitRuns() {
  const runs = {};
  const seen = new Set();
  for (const p of conductorPaths()) {
    const c = p.kind === 'PE' ? 'pe' : p.circuit;
    const key = c + p.pts.join(';');
    if (seen.has(key)) continue;
    seen.add(key);
    (runs[c] ||= []).push(p.pts);
  }
  runs.aco = [ACO_PTS];
  runs.pe.push(EARTH_PTS);
  return runs;
}

// Metros de cañería por circuito, sin contar dos veces los tramos compartidos
export function runLengths() {
  const out = {};
  for (const [c, runs] of Object.entries(circuitRuns())) {
    const lines = {};
    let loose = 0;
    for (const pts of runs)
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const diff = [0, 1, 2].filter((k) => Math.abs(a[k] - b[k]) > 1e-6);
        if (diff.length === 1) {
          const k = diff[0];
          const key = k + ':' + a.filter((_, j) => j !== k).map((v) => v.toFixed(3));
          (lines[key] ||= []).push([Math.min(a[k], b[k]), Math.max(a[k], b[k])]);
        } else if (diff.length) loose += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      }
    for (const iv of Object.values(lines)) {
      iv.sort((p, q) => p[0] - q[0]);
      let [s, e] = iv[0];
      for (const [x, y] of iv.slice(1)) {
        if (x > e) {
          loose += e - s;
          [s, e] = [x, y];
        } else e = Math.max(e, y);
      }
      loose += e - s;
    }
    out[c] = loose;
  }
  return out;
}

export function createScene(mount, { onPick }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#10151c');
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 200);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mount.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer();
  labels.domElement.className = 'labels';
  mount.appendChild(labels.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 0.3;
  controls.maxDistance = 60;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;

  scene.add(new THREE.HemisphereLight('#ffffff', '#47525f', 1.7));
  const sun = new THREE.DirectionalLight('#fff3e0', 1.3);
  sun.position.set(-9, 14, 6);
  scene.add(sun);

  const pickables = [];
  const handles = {};
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const addBox = (w, h, d, m, x, y, z, parent = scene) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const label = (text, cls, x, y, z, onClick) => {
    const el = document.createElement(onClick ? 'button' : 'div');
    el.className = `tag ${cls}`;
    el.textContent = text;
    if (onClick) el.addEventListener('click', onClick);
    const o = new CSS2DObject(el);
    o.position.set(x, y, z);
    scene.add(o);
    return o;
  };

  // Terreno
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 34), mat('#18202a'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.06, 5);
  scene.add(ground);
  const grid = new THREE.GridHelper(34, 34, '#27323f', '#202a35');
  grid.position.set(0, -0.05, 5);
  scene.add(grid);

  const roomTags = [];
  for (const r of P.ROOMS) {
    const h = P.HOUSES[r.house - 1];
    addBox(r.w - 0.02, 0.04, r.d - 0.02, mat(r.open ? '#465160' : h.floor), r.x + r.w / 2, -0.02, r.z + r.d / 2);
    roomTags.push(label(r.name, 'room', r.x + r.w / 2, 0.05, r.z + r.d / 2 + Math.min(0.55, r.d / 4)));
  }

  // Paredes
  const walls = new THREE.Group();
  scene.add(walls);
  for (const [house, x1, z1, x2, z2, gaps] of P.WALLS) {
    const color = P.HOUSES[house - 1].wall;
    const glass = mat(color, { transparent: true, opacity: 0.16, depthWrite: false });
    const solid = mat(color);
    const horiz = z1 === z2;
    const from = horiz ? x1 : z1;
    const to = horiz ? x2 : z2;
    const piece = (a, b, h, y, m) => {
      const len = b - a;
      if (len < 0.01) return;
      const c = (a + b) / 2;
      addBox(horiz ? len : 0.09, h, horiz ? 0.09 : len, m, horiz ? c : x1, y, horiz ? z1 : c, walls);
    };
    let cur = from;
    for (const [a, b] of [...gaps, [to, to]]) {
      piece(cur, a, P.WALL_H, P.WALL_H / 2, glass);
      piece(cur, a, 0.22, 0.11, solid); // zócalo: dibuja el plano
      if (b > a) piece(a, b, P.WALL_H - 2.05, 2.05 + (P.WALL_H - 2.05) / 2, glass);
      cur = b;
    }
  }
  // pilares de la galería
  for (const x of [-0.05, 1.86]) addBox(0.1, P.WALL_H, 0.1, mat('#9aa6b2'), x, P.WALL_H / 2, 15.66, walls);

  // Cotas
  const dims = [
    ['3 m', -1.5, -4], ['4 m', -3, -2], ['2,5 m', 1.25, -0.75], ['2,5 m', 3.75, -0.75],
    ['2,5 m', -0.9, 3.75], ['2 m', -0.6, 6], ['1,7 m', -0.4, 7.85], ['1,5 m', 4.25, 9.4],
    ['2 m', 5.55, 8], ['5 m', -3.7, 11.2], ['2 m', -4.6, 14.7], ['≈3 m', -1.55, 7.3],
  ].map(([txt, x, z]) => label(txt, 'dim', x, 0.02, z));

  // Poste y jabalina
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, P.POLE.h, 16), mat('#8b8f94'));
  pole.position.set(P.POLE.x, P.POLE.h / 2, P.POLE.z);
  scene.add(pole);
  label('Poste', 'board', P.POLE.x, P.POLE.h + 0.25, P.POLE.z);

  const earth = new THREE.Group();
  scene.add(earth);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 12), mat('#c77b3f', { metalness: 0.7, roughness: 0.3 }));
  rod.position.set(P.EARTH.x, -0.15, P.EARTH.z);
  earth.add(rod);
  addBox(0.32, 0.08, 0.32, mat('#2f9e55'), P.EARTH.x, 0.02, P.EARTH.z, earth);

  // Tableros: miran al oeste
  const tp = buildTP(pickables, handles);
  const ts = buildTS(pickables, handles);
  for (const [g, p] of [[tp, P.TP_POS], [ts, P.TS_POS]]) {
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = -Math.PI / 2;
    scene.add(g);
    for (const dz of [-0.2, 0.2]) addBox(0.07, p.y - 0.4, 0.07, mat('#5d6875'), p.x + 0.12, (p.y - 0.4) / 2, p.z + dz);
  }
  // Alimentación TP → TS: fase y neutro de cada casa, a la vista
  for (const [k, kind] of [[0, 'F'], [1, 'N'], [2, 'F'], [3, 'N']]) {
    const y = P.TP_POS.y - 0.3 - k * 0.03;
    const x = P.BOARD_X - (kind === 'F' ? 0.115 : 0.09);
    const z0 = P.TP_POS.z + 0.51;
    const z1 = P.TS_POS.z - 0.3;
    const link = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, z1 - z0, 8), mat(KINDS[kind].color));
    link.rotation.x = Math.PI / 2;
    link.position.set(x, y, (z0 + z1) / 2);
    link.userData = { cable: `link-${k < 2 ? 1 : 2}-${kind}` };
    pickables.push(link);
    scene.add(link);
  }
  const boardTags = [
    label('TP', 'board', P.TP_POS.x - 0.1, 2.3, P.TP_POS.z - 0.1, () => onPick({ view: 'tp' })),
    label('TS', 'board', P.TS_POS.x - 0.1, 2.3, P.TS_POS.z + 0.15, () => onPick({ view: 'ts' })),
  ];

  // Luces
  const lamps = {};
  const bocaTags = [];
  for (const l of P.LIGHTS) {
    const y = l.y ?? P.WALL_H - 0.12;
    const m = mat('#6d7480', { emissive: '#ffd36b', emissiveIntensity: 0 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), m);
    bulb.position.set(l.x, y, l.z);
    bulb.userData = { light: l.id };
    pickables.push(bulb);
    scene.add(bulb);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.85, 32), new THREE.MeshBasicMaterial({ color: '#ffd36b', transparent: true, opacity: 0.2, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(l.x, 0.012, l.z);
    scene.add(glow);
    lamps[l.id] = { m, glow };
    bocaTags.push(label(l.id, 'boca light', l.x, y + 0.2, l.z, () => onPick({ light: l.id })));
  }
  // Cajas: tapa con el mismo dibujo que la vista de conexión, apoyada en su pared.
  // Proporción real (85 × 118 mm), ampliada 2,4 veces para que se vea desde lejos.
  const PW = 0.085 * 2.4;
  const PH = 0.118 * 2.4;
  const loader = new THREE.TextureLoader();
  const sideMat = mat('#d5d7d6');
  for (const b of [...P.POINTS, ...SOCKETS]) {
    const m = wallMount(b);
    const tex = loader.load(plateDataUrl(boxSpec(b.id)));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const face = new THREE.MeshBasicMaterial({ map: tex });
    const y = boxHeight(b.id);
    const o = addBox(PW, PH, 0.016, [sideMat, sideMat, sideMat, sideMat, face, sideMat], m.x + m.n[0] * 0.054, y, m.z + m.n[1] * 0.054);
    o.rotation.y = Math.atan2(m.n[0], m.n[1]);
    const isPoint = P.POINTS.includes(b);
    const pick = isPoint ? { point: b.id } : { socket: b.id };
    o.userData = pick;
    pickables.push(o);
    const cls = isPoint ? 'point' : 'socket';
    bocaTags.push(label(b.id, `boca ${cls}`, m.x + m.n[0] * 0.1, y + PH / 2 + 0.09, m.z + m.n[1] * 0.1, () => onPick(pick)));
  }

  // Artefactos
  const applianceMeshes = {};
  for (const a of P.APPLIANCES) {
    const m = mat(a.color, { emissive: '#ff2d2d', emissiveIntensity: 0 });
    const o = addBox(...a.size, m, a.x, a.y, a.z);
    o.userData = { appliance: a.id };
    pickables.push(o);
    applianceMeshes[a.id] = m;
  }
  const outdoor = addBox(0.34, 0.6, 0.85, mat('#e8eef2', { emissive: '#ff2d2d', emissiveIntensity: 0 }), P.AC_OUTDOOR.x, P.AC_OUTDOOR.y, P.AC_OUTDOOR.z);
  const fan = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 32), mat('#59636e'));
  fan.position.set(P.AC_OUTDOOR.x + 0.18, P.AC_OUTDOOR.y, P.AC_OUTDOOR.z);
  fan.rotation.y = Math.PI / 2;
  scene.add(fan);

  // Cañerías
  const layers = {};
  const tubes = []; // caños de la vista normal, para poder tocarlos
  for (const [id, runs] of Object.entries(circuitRuns())) {
    const c = CIRCUITS.find((x) => x.id === id);
    const g = new THREE.Group();
    const m = mat(c.color, { emissive: c.color, emissiveIntensity: 0.35, transparent: true });
    const radius = id === 'aco' ? 0.028 : 0.017;
    for (const pts of runs)
      for (let i = 1; i < pts.length; i++) {
        const a = V(...pts[i - 1]);
        const b = V(...pts[i]);
        const len = a.distanceTo(b);
        if (len < 0.001) continue;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len + radius, 7), m);
        seg.position.copy(a).add(b).multiplyScalar(0.5);
        seg.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
        seg.userData = id === 'aco' ? { cables: ['aco-F', 'aco-N'] } : pts === EARTH_PTS ? { cable: 'earth' } : { layer: id };
        tubes.push(seg);
        g.add(seg);
      }
    scene.add(g);
    layers[id] = { g, m };
  }

  // cable de la jabalina, también a la vista por dentro de los caños
  const earthWire = new THREE.Group();
  tube(earthWire, EARTH_PTS, KINDS.PE.color, 0.012);
  for (const o of earthWire.children) {
    o.userData = { cable: 'earth' };
    tubes.push(o);
  }
  scene.add(earthWire);

  // tramo de cable seleccionado, por encima de todo
  const marked = new THREE.Group();
  scene.add(marked);
  const markMat = new THREE.MeshBasicMaterial({ color: '#ff2bd6', transparent: true, opacity: 0.8, depthTest: false });
  let markedId = null;
  // dentro de los caños se pinta el propio cable; el resto queda igual
  const hotMat = new THREE.MeshBasicMaterial({ color: '#ff2bd6' });
  const painted = [];
  const unpaint = () => {
    for (const [o, m] of painted.splice(0)) o.material = m;
  };
  const paint = (id, wireList) => {
    if (!id) return;
    scene.traverse((o) => {
      if (o.userData.cable !== id) return;
      painted.push([o, o.material]);
      o.material = hotMat;
    });
    for (const { o } of wireList) if (o.userData.cable === id) o.scale.x = o.scale.z = 0.012;
  };
  // línea por encima, para la vista normal y para lo que no va dentro de caños
  const mark = (id) => {
    if (id === markedId) return;
    markedId = id;
    for (const o of marked.children) o.geometry.dispose();
    marked.clear();
    for (const pts of CABLES.byId[id]?.parts ?? [])
      for (let i = 1; i < pts.length; i++) {
        const a = V(...pts[i - 1]);
        const b = V(...pts[i]);
        const len = a.distanceTo(b);
        if (len < 0.001) continue;
        const o = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len + 0.03, 10), markMat);
        o.position.copy(a).add(b).multiplyScalar(0.5);
        o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
        o.renderOrder = 10;
        marked.add(o);
      }
  };

  // ---- Por dentro de los caños ----
  const segments = conduitSegments();
  const inside = new THREE.Group();
  inside.visible = false;
  scene.add(inside);
  const unit = new THREE.CylinderGeometry(1, 1, 1, 10);
  const shell = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true);
  const wireMat = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, mat(v.color, { emissive: v.color, emissiveIntensity: 0.35 })]));
  const dimMat = mat('#6b7480', { transparent: true, opacity: 0.07, depthWrite: false });
  const deadMat = mat('#59616c');
  const shellMat = mat('#b9cbdd', { transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
  const shellSel = mat('#ffc21a', { transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  // cada tipo de cable va corrido siempre igual, así los codos quedan unidos
  const shift = SHIFT;
  const cylinder = (geo, m, a, b, r, extra = 0) => {
    const o = new THREE.Mesh(geo, m);
    const len = a.distanceTo(b);
    o.position.copy(a).add(b).multiplyScalar(0.5);
    o.scale.set(r, len + extra, r);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    return o;
  };
  const wireMeshes = [];
  const pipes = segments.map((seg, index) => {
    const a = V(...seg.a);
    const b = V(...seg.b);
    const pipe = cylinder(shell, shellMat, a, b, 0.046);
    pipe.userData = { segment: index };
    inside.add(pipe);
    const wires = seg.wires.map((w) => {
      const k = w.kind === 'R' && !w.second ? 1.2 : 1;
      const d = V(...(w.second ? [0, 1.6, 0] : shift[w.kind])).multiplyScalar(SPREAD * k * (w.key.includes(':') && w.kind !== 'R' && +w.key.split(':')[1] % 2 ? 1.7 : 1));
      const o = cylinder(unit, wireMat[w.kind], a.clone().add(d), b.clone().add(d), 0.0075, 0.008);
      o.userData = { cable: CABLES.bySegment[index][w.key] };
      inside.add(o);
      wireMeshes.push({ o, w, circuit: seg.circuit });
      return o;
    });
    return { pipe, wires, circuit: seg.circuit };
  });
  // Salidas de los tableros: un cable entero por conductor, del borne al caño.
  // Luces de Casa 1 no lleva fase: las teclas la toman del toma de su caja.
  const exits = [];
  for (const circuit of Object.keys(EXITS)) {
    const start = exitPoint(circuit);
    const first = segments.find((s) => s.circuit === circuit && s.a.every((v, i) => Math.abs(v - start[i]) < 1e-3));
    if (!first) continue;
    for (const kind of new Set(first.wires.map((w) => w.kind)))
      for (const isInside of [true, false]) {
        const g = new THREE.Group();
        tube(g, exitPath(circuit, kind, isInside), KINDS[kind].color, 0.0075, wireMat[kind]);
        const id = CABLES.atExit[`${circuit}|${kind}`];
        if (id)
          for (const o of g.children) {
            o.userData = { cable: id };
            pickables.push(o);
          }
        scene.add(g);
        exits.push({ g, circuit, kind, isInside });
      }
  }

  // cajas de derivación donde se abre un ramal
  const nodes = new Map();
  for (const s of segments)
    for (const p of [s.a, s.b]) {
      const key = s.circuit + p.map((v) => v.toFixed(2));
      const node = nodes.get(key) ?? { p, circuit: s.circuit, n: 0 };
      node.n++;
      nodes.set(key, node);
    }
  const junctions = [...nodes.values()].filter((j) => j.n >= 3 && !(j.circuit[0] === 'l' && P.LIGHTS.some((l) => lightBox(l.id).every((v, i) => Math.abs(v - j.p[i]) < 0.01)))).map((j) => {
    const o = addBox(0.11, 0.11, 0.11, shellSel, ...j.p, inside);
    o.userData = { ceiling: boxKeyAt(j.circuit, j.p) };
    pickables.push(o);
    return { o, circuit: j.circuit };
  });

  // cajas de paso sobre cada bajada de tomas y fuerza
  for (const t of teeBoxes()) {
    if ([...nodes.values()].some((j) => j.n >= 3 && j.circuit === t.circuit && j.p.every((v, i) => Math.abs(v - t.p[i]) < 0.01))) continue;
    const o = addBox(0.11, 0.11, 0.11, shellSel, ...t.p, inside);
    o.userData = { ceiling: boxKeyAt(t.circuit, t.p) };
    pickables.push(o);
    junctions.push({ o, circuit: t.circuit });
  }

  // cajas octogonales de techo: ahí se hacen las derivaciones de luces
  const octagon = new THREE.CylinderGeometry(0.16, 0.16, 0.09, 8);
  const octMat = mat('#ffc21a', { transparent: true, opacity: 0.45, depthWrite: false });
  const octagons = P.LIGHTS.map((l) => {
    const o = new THREE.Mesh(octagon, octMat);
    o.position.set(...lightBox(l.id));
    o.userData = { ceiling: `oct:${l.id}` };
    pickables.push(o);
    scene.add(o);
    // caño corto hasta el portalámparas
    const y = l.y ?? P.WALL_H - 0.12;
    const h = o.position.y - y;
    const stem = addBox(0.03, h, 0.03, mat('#b9cbdd'), l.x, y + h / 2, l.z);
    return { o, stem, circuit: `l${l.house}` };
  });

  // ---- Cámara ----
  const views = {
    lote: { t: [0.3, 0.3, 5.6], d: [-14, 19, 16] },
    planta: { t: [0.3, 0, 5.6], d: [0, 33, 0.05] },
    casa1: { t: [2.4, 0.5, 4.3], d: [-5, 9, 7] },
    casa2: { t: [-1, 0.5, 12.2], d: [-4.5, 8.5, 6.5] },
    tp: { t: [P.TP_POS.x, 1.5, P.TP_POS.z], d: [-1.9, 0.12, 0.001] },
    ts: { t: [P.TS_POS.x, 1.5, P.TS_POS.z], d: [-1.75, 0.12, 0.001] },
  };
  let goal = null;
  let current = 'lote';
  const setView = (name, instant) => {
    current = name;
    const v = views[name];
    const close = name === 'tp' || name === 'ts';
    const k = Math.max(1, (close ? 1.05 : 1.15) / camera.aspect);
    goal = { t: V(...v.t), p: V(...v.d).multiplyScalar(k).add(V(...v.t)) };
    if (instant) {
      camera.position.copy(goal.p);
      controls.target.copy(goal.t);
      goal = null;
    }
    for (const o of [...roomTags, ...bocaTags, ...dims]) o.visible = !close;
    for (const o of boardTags) o.visible = !close;
    if (name !== 'planta' && !close) for (const o of dims) o.visible = false;
    walls.visible = !close;
  };
  controls.addEventListener('start', () => (goal = null));
  // profundidad (sobre el eje de la cámara) de lo primero sólido bajo un punto de la pantalla
  const depthAt = (clientX, clientY) => {
    const r = renderer.domElement.getBoundingClientRect();
    const aim = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const probe = new THREE.Raycaster();
    probe.setFromCamera(aim, camera);
    const shown = (o) => !o || (o.visible && shown(o.parent));
    // las paredes transparentes no cuentan: se mira a través de ellas
    const first = probe
      .intersectObjects(scene.children, true)
      .find((h) => h.object.isMesh && shown(h.object) && !(h.object.material.transparent && h.object.material.opacity < 0.5));
    return first ? first.point.sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) : null;
  };
  const stopTouch = touchControls(mount, renderer.domElement, camera, controls, () => (goal = null), depthAt);
  const flyTo = (index) => {
    const s = segments[index];
    const t = V(...s.a).add(V(...s.b)).multiplyScalar(0.5);
    goal = { t, p: t.clone().add(V(-1.7, 1.5, 1.7)) };
  };

  // ---- Interacción ----
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hit = (ev) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const shown = (o) => !o || (o.visible && shown(o.parent));
    const targets = [...pickables, ...tubes, ...(inside.visible ? [...pipes.map((p) => p.pipe), ...wireMeshes.map((w) => w.o)] : [])];
    const found = ray.intersectObjects(targets, false).filter((h) => shown(h.object));
    if (!found.length) return null;
    const close = (test, margin) => found.find((h) => test(h.object.userData) && h.distance < found[0].distance + margin);
    // primero bocas, llaves y bornes; después un cable; por último el caño que lo rodea
    return (
      close((u) => u.segment === undefined && !u.cable && !u.cables && !u.layer, 0.15) ??
      close((u) => u.cable || u.cables || u.layer, 0.12) ??
      found[0]
    );
  };
  // tramo de caño del circuito más cercano al punto tocado
  const segmentNear = (layer, point) => {
    let best = null;
    segments.forEach((s, i) => {
      if (layer === 'pe' ? !s.wires.some((w) => w.kind === 'PE') : s.circuit !== layer) return;
      const d = new THREE.Line3(V(...s.a), V(...s.b)).closestPointToPoint(point, true, new THREE.Vector3()).distanceTo(point);
      if (!best || d < best.d) best = { i, d };
    });
    return best && best.d < 0.08 ? best.i : null;
  };
  let down = null;
  // con dos dedos (zoom) no se selecciona nada
  renderer.domElement.addEventListener('pointerdown', (e) => (down = e.isPrimary ? [e.clientX, e.clientY] : null));
  renderer.domElement.addEventListener('pointerup', (e) => {
    // el dedo se mueve más que el mouse al tocar
    const slack = e.pointerType === 'touch' ? 10 : 6;
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > slack) return;
    const found = hit(e);
    if (!found) return onPick({ none: true });
    const o = found.object;
    const isBoard = o.userData.toggle || o.userData.test || o.userData.terminal;
    // primero acercarse al tablero; recién de cerca se operan llaves y bornes
    if (isBoard && current !== 'tp' && current !== 'ts') {
      let p = o;
      while (p && !p.userData.code) p = p.parent;
      return onPick({ view: p.userData.code.toLowerCase() });
    }
    if (o.userData.layer) {
      const segment = segmentNear(o.userData.layer, found.point);
      if (segment !== null) onPick({ segment });
      return;
    }
    if (o.userData.segment !== undefined) flyTo(o.userData.segment);
    onPick(o.userData);
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return; // el cursor solo importa con mouse
    renderer.domElement.style.cursor = hit(e) ? 'pointer' : 'grab';
  });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = mount;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    labels.setSize(w, h);
    // solo se reencuadra la primera vez o si la pantalla pasa de vertical a apaisada (o al revés)
    const tall = w < h;
    if (tall !== wasTall) setView(current, true);
    wasTall = tall;
  };
  let wasTall = null;
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();

  let frame;
  let last = performance.now();
  const loop = () => {
    const now = performance.now();
    const ease = 1 - Math.exp(-(now - last) / 160);
    last = now;
    frame = requestAnimationFrame(loop);
    if (goal) {
      camera.position.lerp(goal.p, ease);
      controls.target.lerp(goal.t, ease);
      if (camera.position.distanceTo(goal.p) < 0.02) {
        camera.position.copy(goal.p);
        controls.target.copy(goal.t);
        goal = null;
      }
    }
    controls.update();
    // en el celular las etiquetas de bocas aparecen al acercarse
    const far = 15 * Math.max(1, 1.15 / camera.aspect);
    mount.classList.toggle('near', camera.position.distanceTo(controls.target) < far);
    renderer.render(scene, camera);
    labels.render(scene, camera);
  };
  loop();

  return {
    setView,
    segments,
    update({ state, visible, focus, grounded, fault, interior, kinds, trace, selected, cable }) {
      unpaint();
      mark(interior && CABLES.byId[cable]?.circuit ? null : cable);
      earthWire.visible = interior && grounded;
      const e = energized(state.on);
      for (const [key, pivot] of Object.entries(handles)) pivot.rotation.x = state.on[key] ? -0.42 : 0.62;
      for (const l of P.LIGHTS) {
        const lit = state.lights[l.id] && e[`c10${l.house === 1 ? 'a' : 'b'}`];
        lamps[l.id].m.emissiveIntensity = lit ? 2.2 : 0;
        lamps[l.id].glow.visible = lit;
      }
      for (const [id, { g, m }] of Object.entries(layers)) {
        const c = CIRCUITS.find((x) => x.id === id);
        g.visible = visible[id] && (id !== 'pe' || grounded) && (!interior || id === 'aco');
        const dead = c.breaker && c.breaker !== 'main' && !e[c.breaker];
        m.color.set(dead ? '#59616c' : c.color);
        m.emissive.set(dead ? '#000000' : c.color);
        m.opacity = focus && focus !== id ? 0.09 : 1;
      }
      earth.visible = grounded;
      inside.visible = interior;
      pipes.forEach((p, i) => {
        const onPath = !trace || segments[i].wires.some((w) => w.dests.some((d) => trace.includes(d)));
        p.pipe.visible = visible[p.circuit] && (!focus || focus === p.circuit) && onPath;
        p.pipe.scale.x = p.pipe.scale.z = trace ? 0.07 : 0.046;
        p.pipe.material = selected === i ? shellSel : shellMat;
      });
      for (const { o, w, circuit } of wireMeshes) {
        const breakerKey = CIRCUITS.find((x) => x.id === circuit).breaker;
        o.visible = visible[circuit] && (!focus || focus === circuit) && kinds[w.kind] && (w.kind !== 'PE' || grounded);
        const match = !trace || w.dests.some((d) => trace.includes(d));
        o.material = !match ? dimMat : e[breakerKey] || w.kind === 'PE' ? wireMat[w.kind] : deadMat;
        const r = trace && match ? 0.02 : 0.0075;
        o.scale.x = o.scale.z = r;
      }
      for (const x of exits) {
        const breaker = CIRCUITS.find((c) => c.id === x.circuit).breaker;
        const shown = interior ? visible[x.circuit] && (!focus || focus === x.circuit) && kinds[x.kind] : true;
        x.g.visible = x.isInside === interior && shown && (x.kind !== 'PE' || (grounded && (interior || visible.pe)));
        for (const o of x.g.children) o.material = e[breaker] || x.kind === 'PE' ? wireMat[x.kind] : deadMat;
      }
      for (const x of octagons) x.o.visible = x.stem.visible = visible[x.circuit] && (!focus || focus === x.circuit);
      for (const j of junctions) j.o.visible = !trace && visible[j.circuit] && (!focus || focus === j.circuit);
      for (const [id, m] of Object.entries(applianceMeshes)) m.emissiveIntensity = fault?.id === id && fault.live ? 1.1 : 0;
      outdoor.material.emissiveIntensity = fault?.id === 'aire' && fault.live ? 1.1 : 0;
      if (interior) paint(cable, wireMeshes);
    },
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      stopTouch();
      controls.dispose();
      renderer.dispose();
      mount.replaceChildren();
    },
  };
}
