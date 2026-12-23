// Cajas de techo (octogonales y amarillas): qué hace cada conductor adentro, según los recorridos del plano.
// cls: 't' = derivación en T sin cortar el principal · 'paso' = cruza entero · 'fin' = muere en esta boca.
import * as P from './plan.js';
import { EARTH_END, KINDS, TERMINALS, boxSpec, conductorPaths, lightBox, mm2, teeBoxes } from './wiring.js';

const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.01);
// el punto p está sobre el recorrido (en un vértice o en medio de un tramo)
const crosses = (pts, p) =>
  pts.slice(1).some((b, i) => {
    const a = pts[i];
    return [0, 1, 2].every((k) => p[k] >= Math.min(a[k], b[k]) - 0.01 && p[k] <= Math.max(a[k], b[k]) + 0.01);
  });

// Clave de la caja que hay en un punto de un circuito (para los cubos de la escena)
export function boxKeyAt(circuit, p) {
  const tee = teeBoxes().find((t) => t.circuit === circuit && same(t.p, p));
  if (tee) return `paso:${circuit}:${tee.id}`;
  const light = circuit[0] === 'l' && P.LIGHTS.find((l) => same(lightBox(l.id), p));
  return light ? `oct:${light.id}` : `giro:${circuit}:${p.map((v) => v.toFixed(2)).join(',')}`;
}

export const ceilingList = () => [
  ...P.LIGHTS.map((l) => ({ key: `oct:${l.id}`, id: l.id, house: l.house })),
  ...teeBoxes().map((t) => ({ key: `paso:${t.circuit}:${t.id}`, id: t.id, house: +t.circuit[1] })),
];

const circuitName = (c) => `${{ t: 'Tomas', f: 'Fuerza', l: 'Luces' }[c[0]]} Casa ${c[1]}`;
const source = (c) => (c[0] === 'f' ? `TP · C15 Casa ${c[1]}` : `TS · C10 Casa ${c[1]}`);

function octagon(id) {
  const spec = boxSpec(id);
  const circuit = `l${P.LIGHTS.find((l) => l.id === id).house}`;
  const port = (e) => spec.ports[e.entry];
  const end = (e) =>
    e.earth ? EARTH_END : e.entry !== undefined ? port(e).label : `Portalámparas, ${TERMINALS.lamp[e.t]}`;
  const wires = [];
  const add = (kind, w) => wires.push({ kind, mm: mm2(circuit, kind), name: KINDS[kind].name, derivs: [], ...w });

  for (const kind of ['F', 'N', 'PE']) {
    const rows = spec.rows.filter((r) => r.kind === kind);
    const input = rows.find((r) => r.to.splice);
    if (input) {
      const outs = rows.filter((r) => r.from.splice).map((r) => r.to);
      // el principal es el que sigue a otra caja; si no hay, el que sigue a una tecla
      const main = outs.find((e) => e.entry !== undefined && port(e).key === 'out') ?? outs.find((e) => e.entry !== undefined);
      add(kind, { cls: 't', from: end(input.from), to: end(main), derivs: outs.filter((e) => e !== main).map(end) });
    } else
      for (const r of rows) {
        const passes = r.to.entry !== undefined && port(r.to).key !== 'sw';
        add(kind, { cls: passes ? 'paso' : 'fin', from: end(r.from), to: end(r.to) });
      }
  }
  const returns = spec.rows.filter((r) => r.kind === 'R');
  returns.forEach((r, i) => {
    const passes = r.to.entry !== undefined;
    add('R', {
      cls: passes ? 'paso' : 'fin',
      name: returns.length > 1 ? `Retorno ${i + 1}` : 'Retorno',
      from: passes || !r.from.from || end(r.from).includes(r.from.from) ? end(r.from) : `${end(r.from)} (tecla ${r.from.from})`,
      to: passes && !end(r.to).includes(r.to.goes) ? `${end(r.to)}, hacia ${r.to.goes}` : end(r.to),
    });
  });
  return { key: `oct:${id}`, octagon: true, circuit, lamp: id, boca: id, title: spec.title, wires };
}

function yellow(type, circuit, ref) {
  const chains = circuit[0] === 'f' ? P.FUERZA_CHAINS : P.CHAINS;
  const chain = chains[circuit[1]] ?? [];
  // bocas de la troncal que tienen caja de paso propia, en orden
  const tees = teeBoxes().filter((t) => t.circuit === circuit);
  const index = (id) => chain.indexOf(id);
  const boxOf = (t) => `caja de paso de ${t.id}`;
  const here = type === 'paso' ? tees.find((t) => t.id === ref) : null;
  const p = here ? here.p : ref.split(',').map(Number);
  const found = new Map();
  for (const path of conductorPaths()) {
    if (path.circuit !== circuit || !crosses(path.pts, p)) continue;
    const key = path.kind === 'R' ? `R:${path.dest}` : `${path.kind}:${path.hop ?? ''}`;
    if (!found.has(key)) found.set(key, { kind: path.kind, hop: path.hop, dests: [] });
    const w = found.get(key);
    if (!w.dests.includes(path.dest)) w.dests.push(path.dest);
  }
  const k = here ? tees.findIndex((t) => t.id === ref) : -1;
  const next = here ? tees[k + 1] : null;
  const own = here ? [`t${index(ref)}`, `d${index(ref)}`, next && `t${index(next.id)}`] : [];
  const wires = [];
  for (const kind of ['F', 'N', 'PE', 'R']) {
    const base = { kind, mm: mm2(circuit, kind), name: KINDS[kind].name, derivs: [] };
    const mine = [...found.values()].filter((w) => w.kind === kind);
    if (here && mine.some((w) => w.hop === own[0])) {
      const from = k ? `Viene de la ${boxOf(tees[k - 1])}` : `Viene de ${source(circuit)}`;
      const down = `Baja a ${ref}`;
      wires.push(next ? { ...base, cls: 't', from, to: `Sigue a la ${boxOf(next)}`, derivs: [down] } : { ...base, cls: 'fin', from, to: down });
    }
    // lo que cruza la caja sin ser su derivación
    for (const w of mine.filter((x) => !own.includes(x.hop))) {
      const m = w.hop?.[0] === 't' ? tees.findIndex((t) => index(t.id) === +w.hop.slice(1)) : -1;
      wires.push({
        ...base,
        cls: 'paso',
        from: m > 0 ? `De la ${boxOf(tees[m - 1])}` : m === 0 ? `De ${source(circuit)}` : `Caño de ${circuitName(circuit)}`,
        to: m >= 0 ? `A la ${boxOf(tees[m])}` : `Sigue hacia ${w.dests.join(', ')}`,
      });
    }
  }
  const title = here
    ? `Caja de paso de ${ref} · ${circuitName(circuit)}`
    : `Cubo amarillo sin empalme · ${circuitName(circuit)}`;
  return { key: `${type}:${circuit}:${ref}`, circuit, boca: here ? ref : null, title, wires };
}

export function ceilingSpec(key) {
  const [type, a, b] = key.split(':');
  return type === 'oct' ? octagon(a) : yellow(type, a, b);
}

// ---------- Dibujos ----------
const COLOR = { F: '#9a5b32', N: '#45c4f5', R: '#ffffff', PE: '#2fbf5c' };
const INK = '#1d2430';
const COPPER = '#f0a94a';
const line = (d, color, w, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
const wire = (d, kind) =>
  line(d, '#3b4048', 14) + line(d, COLOR[kind], 11) + (kind === 'PE' ? line(d, '#f2d500', 11, 'stroke-dasharray="8 12"') : '');
const copper = (d, w = 7) => line(d, '#7a4a12', w + 2) + line(d, COPPER, w) + line(d, '#b9761f', 1, 'stroke-dasharray="3 3"');
const text = (x, y, s, size = 13, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${INK}" font-family="Arial, sans-serif" ${extra}>${s}</text>`;
const mid = 'text-anchor="middle"';
const svg = (w, h, body, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;

// espiral del derivado sobre el troncal
const coil = (x, y) => Array.from({ length: 6 }, (_, i) => copper(`M${x + i * 7} ${y - 11}L${x + i * 7 + 5} ${y + 11}`, 4)).join('');

// Vista de cómo queda el conductor dentro de la caja
export function wireSVG(w) {
  const k = w.kind;
  const label = `${w.name}: ${w.from}; ${w.to}`;
  if (w.cls === 'paso')
    return svg(420, 96, wire('M10 52H410', k) + text(10, 28, w.from) + text(410, 84, w.to, 13, 'text-anchor="end"'), label);
  if (w.cls === 'fin')
    return svg(420, 170, wire('M10 42H190Q232 42 232 84V126', k) + copper('M232 126V142') +
      `<rect x="202" y="140" width="60" height="18" rx="4" fill="#c3c8cc" stroke="#50565c"/>` +
      text(10, 22, w.from) + text(248, 102, 'Dobla y baja entero') + text(272, 154, 'borne') + text(10, 154, w.to), label);
  // T: un punto de empalme por cada derivado
  const n = w.derivs.length;
  let s = wire('M10 46H410', k);
  w.derivs.forEach((d, i) => {
    const x = n === 1 ? 190 : 100 + i * (200 / (n - 1));
    s += copper(`M${x - 8} 46H${x + 50}`) + wire(`M${x + 21} 64V118`, k) + copper(`M${x + 21} 48V66`) + coil(x + 2, 46);
    s += text(x + 21, 140 + (n > 2 ? i % 2 : 0) * 16, d, 12, mid);
  });
  return svg(420, 164, s + text(10, 22, w.from) + text(410, 22, w.to, 13, 'text-anchor="end"'), label);
}

// Los cuatro pasos del empalme en T, en el color del conductor
export function stepsSVG(kind) {
  const frame = (i, title, body) =>
    `<g transform="translate(${(i % 2) * 180} ${Math.floor(i / 2) * 130})"><rect x="2" y="2" width="176" height="126" rx="6" fill="#ffffff" stroke="#c9ccca"/>${body}${text(90, 119, title, 12, mid)}</g>`;
  const trunk = wire('M12 45H168', kind);
  const window3 = copper('M55 45H125');
  const dim = line('M55 24H125M55 19V29M125 19V29', INK, 1.5) + text(90, 17, '3 cm', 12, mid);
  const eye = copper('M55 45H76Q90 31 104 45H125', 4) + copper('M76 45Q90 59 104 45', 4);
  const branch = wire('M90 64V98', kind) + copper('M90 45V66', 4);
  const tape = line('M38 45H142', '#111418', 20) + line('M90 45V82', '#111418', 20) +
    line('M52 36l10 18M76 36l10 18M100 36l10 18M124 36l10 18M81 66l18 7', '#4a515c', 2);
  return svg(360, 260,
    frame(0, '1. Pelar ventana, sin cortar', trunk + window3 + dim) +
    frame(1, '2. Abrir un ojal', trunk + eye) +
    frame(2, '3. Enrollar en espiral', trunk + window3 + coil(70, 45) + branch) +
    frame(3, '4. Cinta negra en T', trunk + wire('M90 45V98', kind) + tape),
    'Pasos del empalme en T: pelar 3 cm sin cortar, abrir un ojal, enrollar el derivado en espiral y aislar en T');
}
