// Tableros TP y TS con las llaves modeladas según las fotos del inventario.
import * as THREE from 'three';
import { EXITS, EXIT_DROP } from './wiring.js';

export const BW = 0.19; // ancho de una llave bipolar (escala ampliada)
const BH = 0.42;
const PX = 0.047; // separación de polos respecto del centro
const L = '#9a5b32'; // fase: marrón
const N = '#45c4f5'; // neutro: celeste
const PE = '#38d46a';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...extra });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  return o;
};

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Frente de la parte saliente de cada llave
function faceTexture(type) {
  return canvasTex(384, 400, (g) => {
    const txt = (s, x, y, size, color = '#1d2430', weight = 'bold') => {
      g.fillStyle = color;
      g.font = `${weight} ${size}px Arial, sans-serif`;
      g.fillText(s, x, y);
    };
    const ring = (x, y, s) => {
      g.strokeStyle = '#222';
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(x, y, s === 'IRAM' ? 46 : 30, 28, 0, 0, Math.PI * 2);
      g.stroke();
      txt(s, x - (s === 'IRAM' ? 34 : 10), y + 10, s === 'IRAM' ? 28 : 30);
    };
    g.fillStyle = type === 'sica' ? '#e4e5e3' : '#eceae2';
    g.fillRect(0, 0, 384, 400);
    g.strokeStyle = 'rgba(0,0,0,.18)';
    g.strokeRect(192, 0, 1, 400);
    if (type === 'sica') {
      txt('sica', 24, 88, 84, '#1479c9', 'italic bold');
      g.fillStyle = '#1479c9';
      g.fillRect(20, 102, 344, 7);
      txt('Limit', 258, 140, 34, '#222', 'italic bold');
      txt('C15', 24, 190, 72);
      g.strokeStyle = '#222';
      g.strokeRect(170, 140, 90, 40);
      txt('3000', 180, 171, 30);
      txt('240V/415V~', 24, 228, 28);
      txt('782215', 24, 262, 28);
      txt('IEC 60898', 24, 296, 28);
      txt('1 ✱  3 ✱', 250, 240, 28);
      txt('2      4', 250, 296, 28);
    } else if (type === 'df') {
      g.fillStyle = '#c8243c';
      g.fillRect(228, 290, 130, 66);
      txt('BAW', 244, 338, 44, '#fff', 'italic bold');
      txt('Pruebe mensualmente', 20, 38, 24, '#c8243c');
      txt('DF225', 20, 96, 62, '#c8243c');
      txt('In: 25A', 20, 142, 36, '#b8324a');
      txt('Un: 230V', 20, 184, 36, '#b8324a');
      txt('IΔn: 30mA  ∿', 20, 226, 36, '#b8324a');
      txt('IEC 1008', 20, 268, 32, '#b8324a');
      ring(70, 326, 'IRAM');
      ring(160, 326, 'S');
    } else {
      const cal = type === 'c15' ? 'C15' : 'C10';
      g.fillStyle = '#9a6fb8';
      g.fillRect(0, 34, 384, 92);
      g.fillStyle = '#e8a53a';
      g.fillRect(0, 126, 384, 9);
      txt('BAW', 26, 106, 76, '#fff', 'italic bold');
      txt(cal, 22, 198, 64, '#6d3f8f');
      g.strokeStyle = '#6d3f8f';
      g.lineWidth = 3;
      g.strokeRect(22, 214, 108, 42);
      txt('3000', 38, 246, 32, '#6d3f8f');
      txt('230/400V~', 22, 296, 30, '#6d3f8f');
      ring(190, 210, 'IRAM');
      ring(288, 210, 'S');
      txt(`H32${cal}`, 22, 372, 32, '#6d3f8f');
      txt('IEC 898', 240, 372, 32, '#6d3f8f');
    }
  });
}

function labelPlate(text, w, h, bg = '#10161f', fg = '#f4f6f8') {
  const tex = canvasTex(512, Math.round((512 * h) / w), (g) => {
    const H = g.canvas.height;
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, H);
    g.fillStyle = fg;
    let size = H * 0.66;
    do g.font = `bold ${size--}px Arial, sans-serif`;
    while (g.measureText(text).width > 490);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 256, H / 2);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
}

export function wire(group, pts, color, r = 0.0085, material = null) {
  const path = new THREE.CurvePath();
  const v = pts.map((p) => new THREE.Vector3(...p));
  // tramos rectos con codos redondeados
  let prev = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i].clone().lerp(prev, Math.min(0.5, 0.025 / v[i].distanceTo(prev)));
    const b = v[i].clone().lerp(v[i + 1], Math.min(0.5, 0.025 / v[i].distanceTo(v[i + 1])));
    path.add(new THREE.LineCurve3(prev, a));
    path.add(new THREE.QuadraticBezierCurve3(a, v[i], b));
    prev = b;
  }
  path.add(new THREE.LineCurve3(prev, v[v.length - 1]));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 24, r, 10, false), material ?? mat(color));
  group.add(mesh);
  return mesh;
}

function breaker(type, key, pickables, handles, terminals) {
  const g = new THREE.Group();
  const side = mat(type === 'sica' ? '#d9dbda' : '#e6e4dc');
  g.add(box(BW * 0.97, BH, 0.08, side, 0, 0, 0.04));
  const face = new THREE.MeshStandardMaterial({ map: faceTexture(type), roughness: 0.4 });
  g.add(box(BW * 0.97, 0.235, 0.06, [side, side, side, side, face, side], 0, 0, 0.11));

  // Palanca: pivota en el frente; hacia arriba = ON
  const pivot = new THREE.Group();
  pivot.position.set(0, -0.045, 0.142);
  const color = { sica: '#2f5fae', df: '#8f2f3b', c15: '#5b3a68', c10: '#5b3a68' }[type];
  const hm = mat(color, { roughness: 0.35 });
  const w = type === 'df' ? 0.06 : BW * 0.9;
  pivot.add(box(w, 0.028, 0.042, hm, 0, 0.012, 0.024));
  if (type !== 'df') {
    [-PX, PX].forEach((x) => pivot.add(box(0.05, 0.055, 0.016, mat(type === 'sica' ? '#2f5fae' : '#a3303a'), x, -0.022, 0.004)));
  }
  g.add(pivot);
  handles[key] = pivot;
  pivot.children.forEach((c) => {
    c.userData = { toggle: key };
    pickables.push(c);
  });

  if (type === 'df') {
    const t = box(0.035, 0.05, 0.022, mat('#a12b35'), 0.058, 0.075, 0.148);
    t.userData = { test: true };
    pickables.push(t);
    g.add(t);
  }
  if (type === 'c10') g.add(box(BW * 0.95, 0.035, 0.012, mat('#dfeaf2', { transparent: true, opacity: 0.55 }), 0, 0.01, 0.146));

  // Bornes
  const names = type === 'df' ? ['1', 'N (arriba)', '2', 'N (abajo)'] : ['1', '3', '2', '4'];
  [[-PX, 1], [PX, 1], [-PX, -1], [PX, -1]].forEach(([x, dir], i) => {
    const y = dir * 0.168;
    const ringM = mat(type === 'sica' ? '#2f6fbd' : '#bfbcb2');
    const ringMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.014, 24), ringM);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.set(x, y, 0.084);
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.02, 20), mat('#c9ced3', { metalness: 0.7, roughness: 0.3 }));
    screw.rotation.x = Math.PI / 2;
    screw.position.set(x, y, 0.089);
    const slot = mat('#3b4048');
    g.add(ringMesh, screw, box(0.024, 0.005, 0.004, slot, x, y, 0.101), box(0.005, 0.024, 0.004, slot, x, y, 0.101));
    const info = terminals[i];
    [ringMesh, screw].forEach((m) => {
      m.userData = { terminal: { name: `Borne ${names[i]}`, ...info } };
      pickables.push(m);
    });
  });
  return g;
}

function cabinet(width, title, code) {
  const g = new THREE.Group();
  const w = width + 0.14;
  g.add(box(w, 0.98, 0.03, mat('#26303c'), 0, 0, -0.035));
  const rim = mat('#d9dde0');
  g.add(box(w, 0.025, 0.14, rim, 0, 0.49, 0.02), box(w, 0.025, 0.14, rim, 0, -0.49, 0.02));
  g.add(box(0.025, 0.98, 0.14, rim, -w / 2, 0, 0.02), box(0.025, 0.98, 0.14, rim, w / 2, 0, 0.02));
  g.add(box(width + 0.06, 0.07, 0.015, mat('#aeb6bd', { metalness: 0.8, roughness: 0.3 }), 0, 0, -0.012));
  const plate = labelPlate(title, w, 0.085);
  plate.position.set(0, 0.55, 0.09);
  g.add(plate);
  g.userData.code = code;
  return g;
}

// Rótulos de salida: letra F/N sobre cada cable y destino debajo
function exitTag(g, letter, x, y, color) {
  const tag = labelPlate(letter, 0.032, 0.032, color, '#10161f');
  tag.position.set(x, y, 0.115);
  g.add(tag);
}
function exitPlate(g, text, x, y, w) {
  const tag = labelPlate(text, w, 0.036, '#f2e9c9', '#1a1a1a');
  tag.position.set(x, y, 0.11);
  g.add(tag);
}

function earthBar(g, y, pickables) {
  const bar = box(0.3, 0.035, 0.03, mat('#c59a3c', { metalness: 0.8, roughness: 0.35 }), 0, y, 0.01);
  bar.userData = { terminal: { name: 'Barra de tierra (PE)', wire: 'Verde-amarillo, 2,5 mm² mínimo', from: 'Jabalina', note: 'La tierra no pasa por ninguna llave.' } };
  pickables.push(bar);
  g.add(bar);
  for (let i = -2; i <= 2; i++) g.add(box(0.016, 0.016, 0.012, mat('#e4e7ea', { metalness: 0.6 }), i * 0.055, y, 0.03));
}

const t = (wireDesc, from, note) => ({ wire: wireDesc, from, note });
const PH = (mm) => `Fase, marrón, ${mm} mm²`;
const NE = (mm) => `Neutro, celeste, ${mm} mm²`;

// deja un cable del tablero seleccionable
const pickCable = (mesh, id, pickables) => {
  mesh.userData = { cable: id };
  pickables.push(mesh);
};

export function buildTP(pickables, handles) {
  const xs = [-1.5, -0.5, 0.5, 1.5].map((i) => i * (BW + 0.035));
  const g = cabinet(4 * (BW + 0.035), 'TP · Tablero principal', 'TP');
  const defs = [
    ['sica', 'main', [t(PH(6), 'Entrada desde el poste'), t(NE(6), 'Entrada desde el poste'), t(PH(6), 'Salida al borne 1 del diferencial'), t(NE(6), 'Salida al borne N del diferencial')]],
    ['df', 'df', [t(PH(6), 'Viene del general'), t(NE(6), 'Viene del general', 'Respetar el borne marcado N.'), t(PH(4), 'Alimenta las dos C15'), t(NE(4), 'Alimenta las dos C15', 'Ningún neutro puede esquivar el diferencial.')]],
    ['c15', 'c15a', [t(PH(4), 'Del diferencial, puente a la otra C15'), t(NE(4), 'Del diferencial, puente a la otra C15'), t(PH(2.5), 'Fuerza Casa 1 + alimentación C10 Casa 1'), t(NE(2.5), 'Fuerza Casa 1 + alimentación C10 Casa 1', 'Dos cables en un borne: usar puntera doble o bornera.')]],
    ['c15', 'c15b', [t(PH(4), 'Puente desde la C15 de Casa 1'), t(NE(4), 'Puente desde la C15 de Casa 1'), t(PH(2.5), 'Fuerza Casa 2 + alimentación C10 Casa 2'), t(NE(2.5), 'Fuerza Casa 2 + alimentación C10 Casa 2', 'Dos cables en un borne: usar puntera doble o bornera.')]],
  ];
  defs.forEach(([type, key, terms], i) => {
    const b = breaker(type, key, pickables, handles, terms);
    b.position.x = xs[i];
    g.add(b);
    const tag = labelPlate(['GENERAL', 'DIFERENCIAL', 'CASA 1', 'CASA 2'][i], BW, 0.042, '#f2e9c9', '#1a1a1a');
    tag.position.set(xs[i], -0.29, 0.09);
    g.add(tag);
  });

  const top = BH / 2 - 0.02;
  const [s, d, a, b] = xs;
  // acometida
  pickCable(wire(g, [[s - 0.16, 0.6, 0.06], [s - PX, 0.38, 0.06], [s - PX, top, 0.05]], L, 0.012), 'aco-F', pickables);
  pickCable(wire(g, [[s - 0.11, 0.62, 0.05], [s + PX, 0.36, 0.05], [s + PX, top, 0.045]], N, 0.012), 'aco-N', pickables);
  // general -> diferencial (bajan y suben por el hueco entre llaves)
  [[L, -PX, 0.095, 0], [N, PX, 0.07, 0.008]].forEach(([c, p, z, o]) => {
    const gap = (s + d) / 2 + o - 0.004;
    pickCable(wire(g, [[s + p, -top, 0.05], [s + p, -0.24 - o * 3, z], [gap, -0.24 - o * 3, z], [gap, 0.25 + o * 3, z], [d + p, 0.25 + o * 3, z], [d + p, top, 0.05]], c, 0.0095), `tp-gen-${o ? 'N' : 'F'}`, pickables);
  });
  // diferencial -> C15 Casa 1 y puente a C15 Casa 2
  [[L, -PX, 0.095, 0], [N, PX, 0.07, 0.008]].forEach(([c, p, z, o]) => {
    const gap = (d + a) / 2 + o - 0.004;
    pickCable(wire(g, [[d + p, -top, 0.05], [d + p, -0.24 - o * 3, z], [gap, -0.24 - o * 3, z], [gap, 0.25 + o * 3, z], [a + p, 0.25 + o * 3, z], [a + p, top, 0.05]], c), `tp-df-${o ? 'N' : 'F'}`, pickables);
    pickCable(wire(g, [[a + p, top, 0.05], [a + p, 0.31 + o * 3, z], [b + p, 0.31 + o * 3, z], [b + p, top, 0.05]], c), `tp-br-${o ? 'N' : 'F'}`, pickables);
  });
  // Salidas de las C15. De cada borne inferior salen DOS cables:
  // hacia abajo la fuerza de la casa, hacia la derecha la alimentación de su C10 en el TS.
  ['f1', 'f2'].forEach((c, i) => {
    const x = EXITS[c].x;
    [[L, 'F', -PX, 0.095], [N, 'N', PX, 0.07]].forEach(([color, letter, p, z], k) => {
      const yLink = -0.3 - (i * 2 + k) * 0.03;
      pickCable(wire(g, [[x + p, -top, 0.05], [x + p, yLink, z + 0.02], [0.53, yLink, z + 0.02]], color), `link-${i + 1}-${letter}`, pickables);
      exitTag(g, letter, x + p, -0.47, color);
    });
    exitPlate(g, `FUERZA C${i + 1}`, x, -EXIT_DROP - 0.04, 0.2);
  });
  earthBar(g, -0.43, pickables);
  return g;
}

export function buildTS(pickables, handles) {
  const xs = [-0.5, 0.5].map((i) => i * (BW + 0.05));
  const g = cabinet(2 * (BW + 0.05), 'TS · Secundario', 'TS');
  xs.forEach((x, i) => {
    const n = i + 1;
    const b = breaker('c10', i ? 'c10b' : 'c10a', pickables, handles, [
      t(PH(2.5), `Desde la C15 de Casa ${n} (TP)`), t(NE(2.5), `Desde la C15 de Casa ${n} (TP)`),
      t(PH(2.5), `Luces y tomas de Casa ${n}`), t(NE(2.5), `Luces y tomas de Casa ${n}`),
    ]);
    b.position.x = x;
    g.add(b);
    const tag = labelPlate(`CASA ${n}`, BW, 0.042, '#f2e9c9', '#1a1a1a');
    tag.position.set(x, -0.29, 0.09);
    g.add(tag);
    const top = BH / 2 - 0.02;
    [[L, 'F', -PX, 0.095], [N, 'N', PX, 0.07]].forEach(([color, letter, p, z], k) => {
      // entrada desde el TP (izquierda) hasta el borne superior
      const yLink = -0.3 - (i * 2 + k) * 0.03;
      const lane = -0.29 + (i * 2 + k) * 0.012;
      const yTop = 0.27 + (i * 2 + k) * 0.035;
      pickCable(wire(g, [[-0.31, yLink, z + 0.02], [lane, yLink, z + 0.02], [lane, yTop, z], [x + p, yTop, z], [x + p, top, 0.05]], color), `link-${n}-${letter}`, pickables);
      // rótulos de salida: un par para tomas y otro para luces (los cables van en scene.js)
      for (const c of [`t${n}`, `l${n}`])
        exitTag(g, letter, EXITS[c].x + (letter === 'F' ? -0.018 : 0.018), -0.47, color);
    });
    exitPlate(g, `TOMAS ${n}`, EXITS[`t${n}`].x, -EXIT_DROP - 0.04, 0.095);
    exitPlate(g, `LUCES ${n}`, EXITS[`l${n}`].x, -EXIT_DROP - 0.04, 0.095);
  });
  earthBar(g, -0.43, pickables);
  return g;
}

export const WIRE_COLORS = { L, N, PE };
