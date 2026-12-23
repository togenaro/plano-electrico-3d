// Cada cable partido en tramos (de caja a caja o hasta una derivación): largo, conexión y totales de compra.
import * as P from './plan.js';
import { KINDS, mm2, SOCKETS, EXITS, EXIT_DROP, exitPath, exitPoint, boxHeight, lightBox, teeBoxes, conduitSegments, mount, ALL_BOCAS } from './wiring.js';

export const TIP = 0.15; // punta que queda en cada extremo de un tramo (m)
export const MARGIN = 0.15; // desperdicio
const BRIDGE = 0.3; // puente entre llaves dentro del TP (estimado)

export const ACO_PTS = [[P.POLE.x, P.POLE.h - 0.3, P.POLE.z], [P.BOARD_X - 0.1, 2.9, P.TP_POS.z - 0.4], [P.BOARD_X - 0.1, P.TP_POS.y + 0.55, P.TP_POS.z - 0.4]];
export const EARTH_PTS = [[P.EARTH.x, 0.05, P.EARTH.z], [P.EARTH.x, 0.3, P.EARTH.z], [P.BOARD_X, 0.3, P.EARTH.z], [P.BOARD_X, P.TP_POS.y - Math.min(0.45, EXIT_DROP), P.EARTH.z]];

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const length = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
const key = (p) => p.map((v) => v.toFixed(2)).join();
const near = (a, b, t = 0.015) => dist(a, b) < t;
const roomText = (id) => {
  const b = ALL_BOCAS.find((x) => x.id === id);
  return `${b.room}, Casa ${b.house}`;
};
const bocaText = (id) => (P.LIGHTS.some((l) => l.id === id) ? `luz ${id}` : P.POINTS.some((p) => p.id === id) ? `punto ${id}` : `toma ${id}`) + ` (${roomText(id)})`;
const circuitText = (c) => `${{ t: 'Tomas', l: 'Luces', f: 'Fuerza' }[c[0]]} Casa ${c[1]}`;
const boardText = (c, kind) => (kind === 'PE' ? `barra de tierra del ${EXITS[c].board}` : EXITS[c].board === 'TP' ? `TP · llave C15 Casa ${c[1]}` : `TS · llave C10 Casa ${c[1]}`);

export function buildCables() {
  const segments = conduitSegments();
  const tees = teeBoxes();
  const bySegment = segments.map(() => ({}));
  const cables = [];

  // nodos donde se abre el caño (3 o más salidas)
  const degree = {};
  for (const s of segments) for (const p of [s.a, s.b]) degree[s.circuit + key(p)] = (degree[s.circuit + key(p)] ?? 0) + 1;

  const bocaAt = (p, house) =>
    [...P.POINTS, ...SOCKETS].find((b) => {
      if (b.house !== house || Math.abs(boxHeight(b.id) - p[1]) > 0.01) return false;
      const m = mount(b);
      return Math.hypot(p[0] - m.x, p[2] - m.z) < 0.25;
    });
  // nombre de la caja que hay en un punto, o null si no hay ninguna
  const boxAt = (p, circuit) => {
    if (near(p, exitPoint(circuit))) return 'board';
    for (const l of P.LIGHTS) {
      if (near(p, lightBox(l.id))) return `caja octogonal ${l.id}`;
      const b = lightBox(l.id);
      if (near(p, [b[0], l.y ?? P.WALL_H - 0.12, b[2]])) return `luminaria ${l.id}`;
    }
    const tee = tees.find((t) => t.circuit === circuit && near(p, t.p));
    if (tee) return `caja de paso sobre ${tee.id}`;
    const b = bocaAt(p, +circuit[1]);
    return b ? `caja ${b.id} (${roomText(b.id)})` : null;
  };

  const groups = new Map();
  segments.forEach((s, i) => {
    for (const w of s.wires) {
      const k = `${s.circuit}|${w.key}`;
      if (!groups.has(k)) groups.set(k, { circuit: s.circuit, wkey: w.key, kind: w.kind, edges: [] });
      groups.get(k).edges.push({ i, a: s.a, b: s.b, dests: w.dests, used: false });
    }
  });

  for (const g of groups.values()) {
    const adj = new Map();
    for (const e of g.edges)
      for (const p of [e.a, e.b]) {
        if (!adj.has(key(p))) adj.set(key(p), { p, edges: [] });
        adj.get(key(p)).edges.push(e);
      }
    const isEnd = (n) => n.edges.length !== 2 || boxAt(n.p, g.circuit) !== null || degree[g.circuit + key(n.p)] > 2;
    const walk = (start, first) => {
      const pts = [start.p];
      const used = [];
      let node = start;
      let e = first;
      while (e && !e.used) {
        e.used = true;
        used.push(e);
        const next = adj.get(key(key(e.a) === key(node.p) ? e.b : e.a));
        pts.push(next.p);
        node = next;
        e = isEnd(node) ? null : node.edges.find((x) => !x.used);
      }
      const id = `c${cables.length}`;
      for (const u of used) bySegment[u.i][g.wkey] = id;
      cables.push({
        id, circuit: g.circuit, kind: g.kind, mm: mm2(g.circuit, g.kind), pts, parts: [pts],
        length: used.reduce((s, u) => s + dist(u.a, u.b), 0),
        dests: [...new Set(used.flatMap((u) => u.dests))],
        ends: [pts[0], pts[pts.length - 1]],
        // puntas solo donde el cable se corta o se conecta, no donde pasa de largo
        tips: [start, node].filter((n) => n.edges.length !== 2 || boxAt(n.p, g.circuit) === 'board').length,
      });
    };
    for (const n of adj.values()) if (isEnd(n)) for (const e of n.edges) if (!e.used) walk(n, e);
    for (const e of g.edges) if (!e.used) walk(adj.get(key(e.a)), e);
  }

  // orientar cada tramo: distancia desde el tablero (o desde la tecla, para los retornos)
  const atExit = {};
  for (const circuit of new Set(cables.map((c) => c.circuit))) {
    for (const kind of Object.keys(KINDS)) {
      const list = cables.filter((c) => c.circuit === circuit && c.kind === kind);
      if (!list.length) continue;
      const far = new Map();
      if (kind === 'R') {
        for (const c of list)
          for (const p of c.ends) if (bocaAt(p, +circuit[1]) && P.POINTS.includes(bocaAt(p, +circuit[1]))) far.set(key(p), 0);
      } else far.set(key(exitPoint(circuit)), 0);
      for (let pass = 0; pass < list.length; pass++)
        for (const c of list)
          for (const [from, to] of [[0, 1], [1, 0]]) {
            const d = far.get(key(c.ends[from]));
            if (d !== undefined && d + c.length < (far.get(key(c.ends[to])) ?? Infinity) - 1e-6) far.set(key(c.ends[to]), d + c.length);
          }
      for (const c of list) {
        const [a, b] = c.ends.map((p) => far.get(key(p)) ?? Infinity);
        if (b < a) c.ends.reverse();
        c.total = Number.isFinite(Math.max(a, b)) ? Math.max(a, b) : null;
      }
      // el cable que sale del borne del tablero se suma al primer tramo
      if (kind === 'R') continue;
      const exit = exitPath(circuit, kind, false);
      const extra = length(exit);
      const first = list.filter((c) => near(c.ends[0], exitPoint(circuit)));
      if (!first.length) continue;
      first.forEach((c, i) => {
        if (i) return;
        c.parts.push(exit);
        c.length += extra;
      });
      for (const c of list) if (c.total !== null) c.total += extra;
      atExit[`${circuit}|${kind}`] = first[0].id;
    }
  }

  for (const c of cables) {
    const nameAt = (p) => {
      const n = boxAt(p, c.circuit);
      return n === 'board' ? boardText(c.circuit, c.kind) : n ?? 'caja de derivación';
    };
    c.from = nameAt(c.ends[0]);
    c.to = nameAt(c.ends[1]);
    c.group = circuitText(c.circuit);
    c.feeds = c.dests.map(bocaText);
    if (c.kind === 'R') c.note = `Retorno de la tecla a la luz ${c.dests.join(', ')}.`;
    if (c.circuit[0] === 'f') c.note = `Circuito de fuerza: aire y calefón se enchufan en estas tomas${c.circuit[1] === '2' ? ' (en Casa 2, solo calefón)' : ''}.`;
    c.fromStart = c.kind === 'R' ? 'Desde la tecla' : 'Desde el tablero';
  }

  // cables que no van dentro de los caños: acometida, jabalina y tableros
  const add = (id, kind, mm, len, group, from, to, feeds, parts = [], note) =>
    cables.push({ id, kind, mm, length: len, total: null, tips: 2, group, from, to, feeds: [feeds], parts, note });
  const estimated = 'Largo estimado: el tablero dibujado está ampliado.';
  for (const kind of ['F', 'N']) {
    add(`aco-${kind}`, kind, '6', length(ACO_PTS), 'Acometida', 'poste', 'TP · llave general', 'todo el lote', [ACO_PTS]);
    add(`tp-gen-${kind}`, kind, '6', BRIDGE, 'Tablero TP', 'llave general', 'diferencial', 'todo el lote', [], estimated);
    add(`tp-df-${kind}`, kind, '4', BRIDGE, 'Tablero TP', 'diferencial', 'C15 Casa 1', 'las dos casas', [], estimated);
    add(`tp-br-${kind}`, kind, '4', BRIDGE, 'Tablero TP', 'C15 Casa 1', 'C15 Casa 2', 'Casa 2', [], estimated);
    for (const h of [1, 2])
      add(`link-${h}-${kind}`, kind, '2,5', P.TS_POS.z - P.TP_POS.z + BRIDGE, 'Alimentación TP → TS', `TP · C15 Casa ${h}`, `TS · C10 Casa ${h}`, `luces y tomas de Casa ${h}`);
  }
  add('link-PE', 'PE', '2,5', P.TS_POS.z - P.TP_POS.z + BRIDGE, 'Alimentación TP → TS', 'barra de tierra del TP', 'barra de tierra del TS', 'la tierra de luces y tomas');
  add('earth', 'PE', '2,5', length(EARTH_PTS), 'Jabalina', 'jabalina', 'barra de tierra del TP', 'toda la puesta a tierra', [EARTH_PTS]);

  return { cables, byId: Object.fromEntries(cables.map((c) => [c.id, c])), bySegment, atExit };
}

export const CABLES = buildCables();

// Metros a comprar por tipo y sección
export function totals(cables = CABLES.cables) {
  const rows = {};
  for (const c of cables) {
    const k = `${c.kind}|${c.mm}`;
    const r = (rows[k] ||= { key: k, kind: c.kind, mm: c.mm, net: 0, tips: 0 });
    r.net += c.length;
    r.tips += c.tips * TIP;
  }
  const order = Object.keys(KINDS);
  return Object.values(rows)
    .map((r) => ({ ...r, buy: Math.ceil((r.net + r.tips) * (1 + MARGIN)) }))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || parseFloat(b.mm) - parseFloat(a.mm));
}
