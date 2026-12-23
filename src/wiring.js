// Conductores: recorrido de cada uno, contenido de cada tramo de caño y conexión de cada boca.
import * as P from './plan.js';

export const KINDS = {
  F: { name: 'Fase', color: '#c97a3d', css: 'marrón' },
  N: { name: 'Neutro', color: '#45c4f5', css: 'celeste' },
  R: { name: 'Retorno', color: '#f4f4f4', css: 'blanco' },
  PE: { name: 'Tierra', color: '#38d46a', css: 'verde-amarillo' },
};
export const mm2 = (circuit, kind) => (kind === 'PE' || circuit[0] !== 'l' ? '2,5' : '1,5');

export const SOCKETS = P.SOCKETS.map((s, i) => ({ ...s, id: `T${i + 1}` }));
const offsets = { f1: -0.2, t1: 0, l1: 0.2, f2: -0.2, t2: 0, l2: 0.2 };
// altura de cada caño sobre la pared, para que dos circuitos nunca se toquen
const rise = { f1: -0.3, f2: -0.3, l1: 0.17, l2: 0.17, t1: 0.32, t2: 0.32 };
const trunkX = (c, house) => (house === 1 ? 2.5 : -0.6) + offsets[c];
const ceilY = (c) => P.WALL_H + rise[c];

// Salida de cada circuito en su tablero: posición horizontal dentro del gabinete (la usa boards.js).
export const EXITS = {
  f1: { board: 'TP', x: 0.1125 },
  f2: { board: 'TP', x: 0.3375 },
  t1: { board: 'TS', x: -0.17 },
  l1: { board: 'TS', x: -0.07 },
  t2: { board: 'TS', x: 0.07 },
  l2: { board: 'TS', x: 0.17 },
};
export const EXIT_DROP = 0.58; // cuánto bajan los cables desde el centro del tablero

// Desplazamiento de cada tipo de cable dentro del caño (x, y, z), para que no se pisen.
// Fase queda del mismo lado que en los bornes del tablero, así no se cruza con el neutro.
export const SHIFT = { F: [1, 1, -1], N: [-1, -1, 1], PE: [1, 0, 1], R: [-1, 0, -1] };
export const SPREAD = 0.017;

// Comienzo del caño de cada circuito
export function exitPoint(c) {
  const pos = EXITS[c].board === 'TP' ? P.TP_POS : P.TS_POS;
  return [P.BOARD_X - 0.07, pos.y - EXIT_DROP, pos.z + EXITS[c].x];
}

// Un solo cable continuo por conductor: desde el borne (o la barra de tierra) hasta el caño.
// inside = true termina en el cable dentro del caño; false, en el eje del caño.
export function exitPath(c, kind, inside) {
  const e = EXITS[c];
  const tp = e.board === 'TP';
  const pos = tp ? P.TP_POS : P.TS_POS;
  const end = exitPoint(c).map((v, i) => v + (inside ? SHIFT[kind][i] * SPREAD : 0));
  // coordenadas del gabinete (x horizontal, y vertical, z hacia afuera) a coordenadas del mundo
  const at = (x, y, z) => [P.BOARD_X - z, pos.y + y, pos.z + x];
  const x = e.x + (kind === 'F' ? -SPREAD : SPREAD);
  const front = kind === 'F' ? 0.095 : 0.075;
  let pts;
  if (kind === 'PE') {
    const lim = tp ? 0.148 : 0.13; // largo útil de la barra
    const bar = Math.max(-lim, Math.min(lim, e.x + SPREAD));
    const z = P.BOARD_X - end[0];
    pts = [at(bar, -0.43, 0.01), at(bar, -0.43, z), [end[0], end[1], pos.z + bar]];
  } else if (tp) {
    const t = e.x + (kind === 'F' ? -0.047 : 0.047); // borne inferior de la C15
    pts = [at(t, -0.19, 0.05), at(t, -0.24, front), at(t, -0.45, front), at(x, -0.45, front), [P.BOARD_X - front, end[1], pos.z + x]];
  } else {
    const breaker = (c[1] === '1' ? -0.12 : 0.12) + (kind === 'F' ? -0.047 : 0.047); // borne inferior de la C10
    const y = -0.25 - (kind === 'N' ? 0.025 : 0) - (c[0] === 'l' ? 0.05 : 0);
    pts = [at(breaker, -0.19, 0.05), at(breaker, y, front), at(x, y, front), [P.BOARD_X - front, end[1], pos.z + x]];
  }
  const last = pts[pts.length - 1];
  pts.push([last[0], end[1], end[2]], end);
  // sin puntos repetidos (un tramo de largo cero rompe el tubo)
  return pts.filter((p, i) => i === 0 || Math.hypot(...p.map((v, j) => v - pts[i - 1][j])) > 0.0015);
}

// Recorrido ortogonal desde el tablero hasta arriba de (tx, tz)
export function route(c, house, tx, tz) {
  const o = offsets[c];
  const y = ceilY(c);
  const pos = EXITS[c].board === 'TP' ? P.TP_POS : P.TS_POS;
  const start = pos.z + EXITS[c].x;
  const low = pos.y - EXIT_DROP;
  const x0 = P.BOARD_X - 0.07;
  const bx = P.BOARD_X + (c === 'l2' ? 0.44 : 0.34 + o);
  const pts = [[x0, low, start], [bx, low, start], [bx, y, start]];
  const trunk = trunkX(c, house);
  if (house === 1) pts.push([trunk, y, start]);
  else pts.push([bx, y, 8.2 + o], [trunk, y, 8.2 + o]);
  pts.push([trunk, y, tz], [tx, y, tz]);
  return pts;
}

// Pared sobre la que va cada caja: punto de empotrado, hacia dónde mira y dirección de la pared.
export function mount(b) {
  let best = null;
  for (const [house, x1, z1, x2, z2] of P.WALLS) {
    if (house !== b.house) continue;
    const x = Math.min(Math.max(b.x, x1), x2);
    const z = Math.min(Math.max(b.z, z1), z2);
    const d = Math.hypot(b.x - x, b.z - z);
    if (!best || d < best.d) best = { d, x, z, horiz: z1 === z2 };
  }
  const n = best.horiz ? [0, Math.sign(b.z - best.z) || 1] : [Math.sign(b.x - best.x) || 1, 0];
  const along = best.horiz ? [1, 0] : [0, 1];
  return { x: best.x, z: best.z, n, along };
}

export const boxHeight = (id) => (P.HIGH_SOCKETS.includes(id) ? P.HIGH_H : P.BOX_H);
const findBox = (id) => P.POINTS.find((p) => p.id === id) ?? SOCKETS.find((s) => s.id === id);

// Posición de un caño dentro de la pared: k = -1 entrada de tomas, 0 luces, 1 salida de tomas
function port(id, k) {
  const m = mount(findBox(id));
  return [m.x + m.along[0] * 0.1 * k, boxHeight(id), m.z + m.along[1] * 0.1 * k];
}

const lightY = (l) => l.y ?? P.WALL_H - 0.12;

// ---- Tomas y Fuerza: troncal por arriba y una sola bajada por boca ----
// Guirnalda entre bastidores solo si las dos bocas son contiguas: misma habitación, pared, cara y altura,
// hasta CONTIGUOUS_MAX metros y sin aberturas en el medio.
export const CONTIGUOUS_MAX = 0.6;
export function contiguous(idA, idB) {
  const a = findBox(idA);
  const b = findBox(idB);
  if (a.house !== b.house || boxHeight(idA) !== boxHeight(idB)) return false;
  if (roomOf(a.house, a.x, a.z) !== roomOf(b.house, b.x, b.z)) return false;
  const ma = mount(a);
  const mb = mount(b);
  const i = ma.along[0] ? 'x' : 'z';
  const j = i === 'x' ? 'z' : 'x';
  if (ma.along[0] !== mb.along[0] || Math.abs(ma[j] - mb[j]) > 1e-6 || ma.n.join() !== mb.n.join()) return false;
  const lo = Math.min(ma[i], mb[i]);
  const hi = Math.max(ma[i], mb[i]);
  if (hi - lo > CONTIGUOUS_MAX + 1e-6) return false;
  return !P.WALLS.some(([house, x1, z1, x2, z2, gaps]) => {
    const sameLine = i === 'x' ? z1 === z2 && Math.abs(z1 - ma.z) < 1e-6 : x1 === x2 && Math.abs(x1 - ma.x) < 1e-6;
    return house === a.house && sameLine && gaps.some(([from, to]) => from < hi && to > lo);
  });
}
// true si la boca i se alimenta desde el bastidor de la anterior (de a pares, no en cadena)
const linked = (chain, i) => i > 0 && !linked(chain, i - 1) && contiguous(chain[i - 1], chain[i]);

// bajada de tomas: en las cajas PT va al costado del caño de la tecla
const drop = (id) => port(id, P.POINTS.some((p) => p.id === id) ? -1 : 0);
// caja de paso registrable, sobre la bajada
const teeAt = (c, id) => {
  const [x, , z] = drop(id);
  return [x, ceilY(c), z];
};

// Tramos que recorre la corriente hasta la boca i: troncal por arriba, bajada y, si corresponde, puente
function feed(c, chain, i) {
  const out = [];
  let prev = null;
  const last = linked(chain, i) ? i - 1 : i;
  for (let j = 0; j <= last; j++) {
    if (linked(chain, j)) continue;
    const to = teeAt(c, chain[j]);
    const pts = prev ? [prev, [to[0], to[1], prev[2]], to] : route(c, +c[1], to[0], to[2]);
    out.push({ hop: `t${j}`, pts });
    prev = to;
  }
  out.push({ hop: `d${last}`, pts: [prev, drop(chain[last])] });
  if (last !== i) out.push({ hop: `p${i}`, pts: [drop(chain[last]), drop(chain[i])] });
  return out;
}

// Cajas de paso donde la troncal deriva o termina
export function teeBoxes() {
  const out = [];
  for (const [letter, chains] of [['t', P.CHAINS], ['f', P.FUERZA_CHAINS]])
    for (const [house, chain] of Object.entries(chains))
      chain.forEach((id, i) => {
        if (!linked(chain, i)) out.push({ circuit: `${letter}${house}`, id, p: teeAt(`${letter}${house}`, id) });
      });
  return out;
}

export const lightOf = (id) => P.LIGHTS.find((l) => l.id === id);
export const switchOf = (id) => P.POINTS.find((p) => p.lights.includes(id));
export const lightBox = (id) => {
  const l = lightOf(id);
  return [l.x, ceilY(`l${l.house}`), l.z];
};
// Recorrido horizontal de cada caño de luces: elegido para que no se monten ni se crucen.
// 'x' / 'z' = un codo, empezando por ese eje. ['x', d] / ['z', d] = corrido d metros de ese eje.
export const LANES = {"1F":["z",-0.4],"3F":["x",-0.6],"4F":"z","5F":["x",0.4],"6F":["z",-0.6],"1PT":["x",-2.25],"2PT":"z","3PT":"z","4PT":"x","5PT":["x",-0.4],"7F":["x",0.4],"8F":["z",-0.6],"9F":"x","10F":"z","11F":"z","12F":["z",0.4],"13F":["x",0.3],"6PT":["x",0.4],"7PT":["z",-0.4],"8PT":"z","9PT":["x",-0.4],"10PT":["x",0.4]};
function bend(a, b, key) {
  const [axis, d] = [].concat(LANES[key] ?? 'x');
  const i = axis === 'x' ? 0 : 2;
  const j = 2 - i;
  const at = (vi, vj) => {
    const p = [0, a[1], 0];
    p[i] = vi;
    p[j] = vj;
    return p;
  };
  if (d === undefined) return [at(b[i], a[j])];
  // primero se corre de costado, avanza y recién al final entra a la caja
  return [at(a[i], a[j] + d), at(b[i], a[j] + d)];
}

// Octogonales desde el TS hasta una luz, y las que cuelgan directo de ella
const lineTo = (id) => (lightOf(id) ? [...lineTo(P.LIGHT_PARENT[id]), id] : []);
// tecla desde cuya caja se alimenta una luz (si no cuelga de otra octogonal)
const viaPoint = (id) => P.POINTS.find((p) => p.id === P.LIGHT_PARENT[id]);
// caño directo de la caja de la tecla a la octogonal, por una boca propia
function farRun(p, id) {
  const [x, y, z] = port(p.id, -2);
  const box = lightBox(id);
  return [[x, y, z], [x, box[1], z], [box[0], box[1], z], box];
}
const childrenOf = (id) => Object.keys(P.LIGHT_PARENT).filter((k) => P.LIGHT_PARENT[k] === id);

// Caños de luces: TS → primera caja → ... → caja de la luz
function lightRun(id) {
  const via = viaPoint(id);
  if (via) return [...lightRun(via.lights[0]), ...switchDrop(via).slice(1), ...farRun(via, id)];
  const [first, ...rest] = lineTo(id);
  const { house } = lightOf(first);
  const box = lightBox(first);
  const feed = route(`l${house}`, house, box[0], box[2]).slice(0, 3);
  const pts = [...feed, ...bend(feed[2], box, first), box];
  for (const next of rest) {
    const to = lightBox(next);
    pts.push(...bend(pts[pts.length - 1], to, next), to);
  }
  return pts;
}

// Bajada desde la octogonal hasta la caja de la tecla
function switchDrop(p) {
  const from = lightBox(p.lights[0]);
  const [x, y, z] = port(p.id, 0);
  return [from, ...bend(from, [x, from[1], z], p.id), [x, from[1], z], [x, y, z]];
}

export function conductorPaths() {
  const out = [];
  // tomas y fuerza, cada una con su caño: troncal por arriba y una bajada por boca
  for (const [letter, chains] of [['t', P.CHAINS], ['f', P.FUERZA_CHAINS]])
    for (const [house, chain] of Object.entries(chains))
      chain.forEach((id, i) => {
        const circuit = `${letter}${house}`;
        for (const { hop, pts } of feed(circuit, chain, i))
          for (const kind of ['F', 'N', 'PE']) out.push({ circuit, kind, dest: id, hop, pts });
      });
  for (const l of P.LIGHTS) {
    const [x, , z] = lightBox(l.id);
    const pts = [...lightRun(l.id), [x, lightY(l), z]];
    for (const kind of ['N', 'PE']) out.push({ circuit: `l${l.house}`, kind, dest: l.id, pts });
  }
  // fase: llega por los caños de luces a la octogonal y baja a la tecla; el retorno vuelve a la lámpara
  for (const p of P.POINTS) {
    const circuit = `l${p.house}`;
    const main = lightRun(p.lights[0]);
    const down = switchDrop(p);
    out.push({ circuit, kind: 'F', dest: p.id, pts: [...main, ...down.slice(1)] });
    for (const id of p.lights) {
      const direct = viaPoint(id) === p;
      const other = direct ? main : lightRun(id);
      const pts = direct ? [down[down.length - 1], ...farRun(p, id)] : [...down].reverse();
      if (other.length > main.length) pts.push(...other.slice(main.length));
      if (other.length < main.length) pts.push(...main.slice(other.length - 1, -1).reverse());
      const end = lightBox(id);
      pts.push([end[0], lightY(lightOf(id)), end[2]]);
      // el segundo retorno de una tecla doble se dibuja aparte del primero
      out.push({ circuit, kind: 'R', dest: id, second: id !== p.lights[0], pts });
    }
  }
  return out;
}

// Parte los recorridos en tramos y junta qué conductores pasan por cada uno.
export function conduitSegments(paths = conductorPaths()) {
  const lines = new Map();
  for (const path of paths) {
    for (let i = 1; i < path.pts.length; i++) {
      const a = path.pts[i - 1];
      const b = path.pts[i];
      const k = [0, 1, 2].find((j) => Math.abs(a[j] - b[j]) > 1e-6);
      if (k === undefined) continue;
      const fixed = a.map((v, j) => (j === k ? '*' : v.toFixed(3)));
      const key = `${path.circuit}|${k}|${fixed}`;
      if (!lines.has(key)) lines.set(key, { circuit: path.circuit, axis: k, base: a, spans: [] });
      lines.get(key).spans.push({ lo: Math.min(a[k], b[k]), hi: Math.max(a[k], b[k]), path });
    }
  }
  const segments = [];
  for (const { circuit, axis, base, spans } of lines.values()) {
    const cuts = [...new Set(spans.flatMap((s) => [s.lo.toFixed(3), s.hi.toFixed(3)]))].map(Number).sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const mid = (cuts[i - 1] + cuts[i]) / 2;
      const here = spans.filter((s) => s.lo < mid && s.hi > mid);
      if (!here.length) continue;
      const wires = new Map();
      for (const { path } of here) {
        // cada retorno es un cable propio; fase, neutro y tierra se comparten
        const key = path.kind === 'R' ? `R:${path.dest}` : path.hop !== undefined ? `${path.kind}:${path.hop}` : path.kind;
        if (!wires.has(key)) wires.set(key, { key, kind: path.kind, second: path.second, dests: [] });
        const w = wires.get(key);
        if (!w.dests.includes(path.dest)) w.dests.push(path.dest);
      }
      const end = (v) => base.map((c, j) => (j === axis ? v : c));
      segments.push({ circuit, a: end(cuts[i - 1]), b: end(cuts[i]), length: cuts[i] - cuts[i - 1], wires: [...wires.values()] });
    }
  }
  return segments;
}

// Metros de cable de fase por circuito (el neutro es igual en fuerza y tomas).
// Cuenta doble donde la troncal va y vuelve por el mismo caño.
export function phaseMetres() {
  const out = {};
  for (const s of conduitSegments())
    out[s.circuit] = (out[s.circuit] ?? 0) + s.length * s.wires.filter((w) => w.kind === 'F').length;
  return out;
}

// Metros por conductor de Tomas y Fuerza, comparados con la guirnalda que bajaba y volvía a subir en cada caja
export function savings() {
  const now = phaseMetres();
  const length = (pts) => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, k) => v - pts[i][k])), 0);
  const out = [];
  for (const [letter, name, chains] of [['t', 'Tomas', P.CHAINS], ['f', 'Fuerza', P.FUERZA_CHAINS]])
    for (const [house, chain] of Object.entries(chains)) {
      const c = `${letter}${house}`;
      let before = 0;
      chain.forEach((id, i) => {
        const to = port(id, -1);
        const y = ceilY(c);
        const from = i ? port(chain[i - 1], 1) : null;
        before += length(from ? [from, [from[0], y, from[2]], [to[0], y, from[2]], [to[0], y, to[2]], to] : [...route(c, +house, to[0], to[2]), to]);
      });
      out.push({ circuit: c, name: `${name} Casa ${house}`, before, now: now[c] });
    }
  return out;
}

// Primero la habitación que contiene la boca; el margen solo sirve para las que están sobre el borde.
const roomOf = (house, x, z) =>
  [0, 0.12]
    .map((t) => P.ROOMS.find((r) => r.house === house && x >= r.x - t && x <= r.x + r.w + t && z >= r.z - t && z <= r.z + r.d + t))
    .find(Boolean)?.name ?? 'Exterior';

export const ALL_BOCAS = [
  ...P.POINTS.map((p) => ({ id: p.id, house: p.house, room: roomOf(p.house, p.x, p.z) })),
  ...SOCKETS.map((s) => ({ id: s.id, house: s.house, room: roomOf(s.house, s.x, s.z) })),
  ...P.LIGHTS.map((l) => ({ id: l.id, house: l.house, room: roomOf(l.house, l.x, l.z) })),
];

// Qué conductores hay que resaltar para seguir el recorrido de una boca
export function traceSet(id) {
  const p = P.POINTS.find((x) => x.id === id);
  if (p) return [id, ...p.lights];
  const sw = P.POINTS.find((x) => x.lights.includes(id));
  return sw ? [id, sw.id] : [id];
}

export const isFuerza = (id) => Object.values(P.FUERZA_CHAINS).some((c) => c.includes(id));
export function neighbours(id) {
  const fuerza = isFuerza(id);
  for (const [house, chain] of Object.entries(fuerza ? P.FUERZA_CHAINS : P.CHAINS)) {
    const i = chain.indexOf(id);
    const from = fuerza ? `TP · C15 Casa ${house}` : `TS · C10 Casa ${house}`;
    if (i >= 0) {
      const out = { house: +house, fuerza, order: i + 1, total: chain.length, prev: chain[i - 1] ?? from, next: chain[i + 1] ?? null };
      // puentes entre bastidores contiguos
      out.linkFrom = linked(chain, i) ? chain[i - 1] : null;
      out.linkTo = i + 1 < chain.length && linked(chain, i + 1) ? chain[i + 1] : null;
      // troncal que pasa por la caja de paso de arriba
      const tees = chain.filter((_, j) => !linked(chain, j));
      const k = tees.indexOf(id);
      out.tee = k < 0 ? null : { from: tees[k - 1] ? `la caja de paso de ${tees[k - 1]}` : from, to: tees[k + 1] ?? null };
      return out;
    }
  }
  return null;
}

const blank = () => ({ type: 'blank', name: 'Tapón ciego' });

// Descripción de la caja: módulos, caños que entran, cables y a qué borne va cada uno.
// mode: 'guirnalda' (fase y neutro pasan por los bornes) o 'empalme' (empalme y chicote a cada módulo).
export function boxSpec(id, mode = 'guirnalda') {
  const rows = [];
  const wire = (kind, from, to, mm, note) => rows.push({ kind, from, to, mm, note });
  const pt = P.POINTS.find((x) => x.id === id);
  const socket = SOCKETS.find((x) => x.id === id);
  const light = P.LIGHTS.find((x) => x.id === id);

  if (pt || socket) {
    const box = pt ?? socket;
    const h = box.house;
    const two = pt ? pt.lights.length === 2 : false;
    let modules;
    let type;
    let style = 'blanco';
    if (pt) {
      const sw = pt.lights.map((l) => ({ type: 'switch', name: `Tecla ${l}`, light: l }));
      const so = { type: 'socket', name: 'Toma' };
      if (!pt.socket) modules = two ? [sw[0], blank(), sw[1]] : [blank(), sw[0], blank()];
      else if (two) modules = [sw[0], sw[1], so];
      else modules = [sw[0], blank(), so];
      type = !pt.socket ? (two ? 'punto doble' : 'punto') : two ? 'punto doble y toma' : 'punto simple y toma';
      if (two) style = 'verde';
    } else if (socket.n === 2) {
      modules = [{ type: 'socket', name: 'Toma 1' }, blank(), { type: 'socket', name: 'Toma 2' }];
      type = 'toma doble';
      style = 'negro';
    } else {
      modules = [blank(), { type: 'socket', name: 'Toma' }, blank()];
      type = 'toma simple';
    }

    const ports = [];
    const addPort = (key, label) => ports.push({ key, label }) - 1;
    const chain = neighbours(id);
    const sockets = modules.map((m, i) => (m.type === 'socket' ? i : -1)).filter((i) => i >= 0);
    const switches = modules.map((m, i) => (m.type === 'switch' ? i : -1)).filter((i) => i >= 0);

    if (chain) {
      const inP = addPort('in', chain.linkFrom ? `Puente desde ${chain.linkFrom}` : 'Baja de la caja de paso');
      const outP = chain.linkTo ? addPort('out', `Puente a ${chain.linkTo}`) : null;
      for (const [kind, t] of [['F', 'L'], ['N', 'N'], ['PE', 'PE']]) {
        const splice = kind === 'PE' || mode === 'empalme';
        // un empalme solo hace falta si hay que derivar a algo más
        if (splice && (outP !== null || sockets.length > 1)) {
          const s = { splice: kind };
          wire(kind, { entry: inP }, s, '2,5');
          for (const m of sockets) wire(kind, s, { m, t }, '2,5', 'Chicote');
          if (outP !== null) wire(kind, s, { entry: outP }, '2,5');
        } else {
          wire(kind, { entry: inP }, { m: sockets[0], t }, '2,5');
          for (let i = 1; i < sockets.length; i++) wire(kind, { m: sockets[i - 1], t }, { m: sockets[i], t }, '2,5', 'Puente');
          if (outP !== null) wire(kind, { m: sockets[sockets.length - 1], t }, { entry: outP }, '2,5');
        }
      }
    }
    if (pt) {
      const lp = addPort('light', `Octogonal ${pt.lights[0]}`);
      wire('F', { entry: lp }, { m: switches[0], t: 'C' }, '1,5');
      for (let i = 1; i < switches.length; i++) wire('F', { m: switches[i - 1], t: 'C' }, { m: switches[i], t: 'C' }, '1,5', 'Puente');
      const far = pt.lights.find((l) => P.LIGHT_PARENT[l] === id);
      const fp = far ? addPort('far', `Directo a ${far}`) : null;
      // el neutro y la tierra de luces pasan por la caja sin tocar los del toma
      if (far) for (const [kind, mm] of [['N', '1,5'], ['PE', '2,5']]) wire(kind, { entry: lp }, { entry: fp }, mm, 'Pasa de largo');
      for (const m of switches) wire('R', { m, t: 'R' }, { entry: modules[m].light === far ? fp : lp, goes: modules[m].light }, '1,5');
    }
    const room = roomOf(h, box.x, box.z);
    return { id, kind: 'plate', title: `${id} · ${type}${chain?.fuerza ? ' de fuerza (C15)' : ''} · ${room}, Casa ${h}`, type, style, mode, modules, ports, rows, lights: pt?.lights, chain };
  }
  if (light) {
    const h = light.house;
    const parent = P.LIGHT_PARENT[id];
    const children = childrenOf(id);
    const sw = switchOf(id);
    const own = P.POINTS.filter((p) => p.lights[0] === id);
    const ports = [];
    const addPort = (key, label) => ports.push({ key, label }) - 1;
    const inP = addPort('in', parent ? `Viene de ${parent}` : `TS · C10 Casa ${h}`);
    const outs = Object.fromEntries(children.map((c) => [c, addPort('out', `Va a ${c}`)]));
    const drop = Object.fromEntries(own.map((p) => [p.id, addPort('sw', `Baja a tecla ${p.id}`)]));
    // fase: a las teclas de esta caja y a los ramales que tengan alguna tecla más adelante
    const feeds = (c) => P.POINTS.some((p) => lineTo(p.lights[0]).includes(c));
    const targets = [...own.map((p) => drop[p.id]), ...children.filter(feeds).map((c) => outs[c])];
    const from = targets.length > 1 ? { splice: 'F' } : { entry: inP };
    if (targets.length > 1) wire('F', { entry: inP }, from, '1,5');
    for (const t of targets) wire('F', from, { entry: t }, '1,5');
    // ramales que salen desde una tecla de esta caja: su neutro y tierra bajan con ella
    const downs = own.filter((p) => p.lights.some((l) => P.LIGHT_PARENT[l] === p.id)).map((p) => drop[p.id]);
    const onward = [...children.map((c) => outs[c]), ...downs];
    // el portalámparas tiene dos bornes: la tierra va a la carcasa de la luminaria, no a él
    for (const [kind, end] of [['N', { m: 0, t: 'N' }], ['PE', { earth: true }]]) {
      const mm = kind === 'PE' ? '2,5' : '1,5';
      if (!onward.length) wire(kind, { entry: inP }, end, mm);
      else {
        wire(kind, { entry: inP }, { splice: kind }, mm);
        wire(kind, { splice: kind }, end, mm);
        for (const o of onward) wire(kind, { splice: kind }, { entry: o }, mm);
      }
    }
    // retorno propio: sube de la tecla, o llega desde la caja vecina que tiene la bajada
    const main = sw.lights[0];
    const origin = main === id ? drop[sw.id] : main === parent || parent === sw.id ? inP : outs[main];
    wire('R', { entry: origin, from: sw.id }, { m: 0, t: 'C' }, '1,5');
    // retornos que solo pasan hacia la otra luz de la misma tecla
    for (const p of own)
      for (const other of p.lights.slice(1).filter((l) => P.LIGHT_PARENT[l] !== p.id)) wire('R', { entry: drop[p.id] }, { entry: outs[other] ?? inP, goes: other }, '1,5');
    return { id, kind: 'lamp', title: `${id} · caja octogonal · ${roomOf(h, light.x, light.z)}, Casa ${h}`, modules: [{ type: 'lamp', name: 'Portalámparas' }], ports, rows, lights: [id] };
  }
  return null;
}

export const TERMINALS = {
  switch: { C: 'común', R: 'retorno' },
  socket: { L: 'L', N: 'N', PE: '⏚' },
  lamp: { C: 'contacto central', N: 'rosca (N)' },
  block: { L: 'L', N: 'N', PE: '⏚' },
};

export const EARTH_END = 'Carcasa metálica de la luminaria (si no tiene, punta aislada en la caja)';

export function describeEnd(spec, end) {
  if (end.earth) return EARTH_END;
  if (end.splice) return `empalme de ${KINDS[end.splice].name.toLowerCase()}`;
  if (end.entry !== undefined) {
    if (end.goes) return spec.kind === 'plate' ? `sube a ${end.goes}` : `retorno que sigue a ${end.goes}`;
    if (end.from) return `retorno de la tecla ${end.from} (llega por: ${spec.ports[end.entry].label})`;
    return spec.ports[end.entry].label;
  }
  return `${spec.modules[end.m].name}: ${TERMINALS[spec.modules[end.m].type][end.t]}`;
}
