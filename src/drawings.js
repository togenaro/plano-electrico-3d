// Dibujos 2D en SVG. Sin dependencias: los usan la app, las tapas 3D y las láminas.
import { KINDS, TERMINALS } from './wiring.js';

const S = 4.2; // px por mm
const PW = 85 * S; // tapa 85 x 118 mm
const PH = 118 * S;
const MW = 46 * S; // módulo 46 x 25 mm
const MH = 25 * S;
const INK = '#1d2430';
const FONT = 'font-family="Arial, sans-serif"';

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
// las letras chicas se agrandan para que se lean con el dibujo entero en pantalla
const legible = (size) => (size <= 12 ? 15 : size <= 14 ? size + 2 : size);
const text = (x, y, s, size = 14, extra = '') => `<text x="${x}" y="${y}" font-size="${legible(size)}" fill="${INK}" ${FONT} ${extra}>${s}</text>`;
const mid = 'text-anchor="middle"';
const screw = (x, y, body = '#c3c8cc') =>
  circle(x, y, 11, body, 'stroke="#50565c" stroke-width="1.5"') + `<path d="M${x - 6} ${y}H${x + 6}M${x} ${y - 6}V${y + 6}" stroke="#3b4048" stroke-width="2.5"/>`;

// ---------- Frente de la tapa ----------
function front(spec, ox, oy) {
  const cx = ox + PW / 2;
  const cy = oy + PH / 2;
  let s = rect(ox, oy, PW, PH, '#f3f3f0', `rx="${spec.style === 'verde' ? 6 : 24}" stroke="${spec.style === 'negro' ? '#33363b' : '#b9bcba'}" stroke-width="${spec.style === 'negro' ? 6 : 2}"`);
  s += rect(cx - MW / 2 - 4, cy - 1.5 * MH - 4, MW + 8, 3 * MH + 8, '#4a4d50', 'rx="3"');
  spec.modules.forEach((m, i) => {
    const y = cy + (i - 1) * MH;
    s += rect(cx - MW / 2, y - MH / 2 + 1, MW, MH - 2, '#fbfbf9', 'stroke="#c9ccca"');
    if (m.type === 'socket') {
      // IRAM 2071: dos ranuras en V invertida y tierra abajo
      const slot = (x, yy, a) => `<rect x="${x - 5}" y="${yy - 16}" width="10" height="32" rx="1" fill="#15171a" transform="rotate(${a} ${x} ${yy})"/>`;
      s += slot(cx - 29, y - 18, 30) + slot(cx + 29, y - 18, -30) + slot(cx, y + 27, 0);
    } else if (m.type === 'switch') {
      if (spec.style === 'verde') s += rect(cx - 68, y - 31, 136, 62, '#4a4d50', 'rx="5"') + rect(cx - 66, y - 30, 132, 56, '#fdfdfc', 'rx="4" stroke="#c4c7c5"');
      else s += rect(cx - MW / 2 + 5, y - MH / 2 + 5, MW - 10, MH - 10, '#f4f4f2', 'stroke="#b4b7b5"') + rect(cx + 40, y + 24, 30, 5, '#222');
    }
  });
  return s;
}

export function plateDataUrl(spec) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PW + 8}" height="${PH + 8}" viewBox="-4 -4 ${PW + 8} ${PH + 8}">${front(spec, 0, 0)}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ---------- Dorso ----------
const SKIN = {
  verde: { plate: '#efeee9', frame: '#1c1d20', module: '#3fb873', body: '#8fe0b0' },
  negro: { plate: '#23262c', frame: '#2b2f36', module: '#d9dcdc', body: '#eef0ef' },
  blanco: { plate: '#eceeed', frame: '#dfe2e1', module: '#d4d8d7', body: '#eef0ef' },
};

const TERM = {
  switch: { C: [-45, 0], R: [0, 0], X: [45, 0] },
  socket: { L: [-44, -20], N: [44, -20], PE: [0, 32] },
};

function back(spec, ox, oy) {
  const k = SKIN[spec.style];
  const cx = ox + PW / 2;
  const cy = oy + PH / 2;
  let s = rect(ox, oy, PW, PH, k.plate, 'rx="16" stroke="#9a9e9c" stroke-width="2"');
  s += rect(ox + 28, oy + 28, PW - 56, PH - 56, k.frame, 'rx="14"');
  if (spec.style === 'verde')
    for (const x of [ox + 48, ox + PW - 48]) s += rect(x - 5, cy - 55, 10, 110, '#aeb4b9', 'rx="3"') + circle(x, cy + 55, 9, '#9aa1a7');
  else
    for (const y of [cy - 1.5 * MH - 22, cy + 1.5 * MH + 22]) s += rect(cx - 6, y - 17, 12, 34, '#c9a24b', 'rx="4"');
  spec.modules.forEach((m, i) => {
    const y = cy + (i - 1) * MH;
    s += rect(cx - MW / 2, y - MH / 2 + 2, MW, MH - 4, k.module, 'rx="5" stroke="#6d7376"');
    if (m.type === 'socket') {
      s += `<path d="M${cx - 68} ${y - 40}H${cx - 24}L${cx} ${y - 16}L${cx + 24} ${y - 40}H${cx + 68}L${cx + 22} ${y + 20}V${y + 46}H${cx - 22}V${y + 20}Z" fill="${k.body}" stroke="#6d7376"/>`;
      for (const t of ['L', 'N', 'PE']) s += screw(cx + TERM.socket[t][0], y + TERM.socket[t][1], spec.style === 'verde' ? '#d6ae4a' : '#c3c8cc');
    } else if (m.type === 'switch') {
      s += rect(cx - 72, y - 22, 144, 44, k.body, 'rx="4" stroke="#6d7376"');
      s += screw(cx - 45, y, '#d6ae4a') + screw(cx, y) + screw(cx + 45, y);
    }
  });
  return s;
}

const cable = (d, kind) =>
  `<path d="${d}" fill="none" stroke="${kind === 'R' ? '#555b63' : '#ffffff'}" stroke-width="${kind === 'R' ? 7 : 8}" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${KINDS[kind].color}" stroke-width="5" stroke-linejoin="round"/>` +
  (kind === 'PE' ? `<path d="${d}" fill="none" stroke="#f2d500" stroke-width="5" stroke-dasharray="7 11" stroke-linejoin="round"/>` : '');

function plateSheet(spec) {
  const W = 1040;
  const H = 830;
  const oy = 250;
  const fx = 20;
  const bx = 510;
  const cx = bx + PW / 2;
  const cy = oy + PH / 2;
  let s = rect(0, 0, W, H, '#f4f5f3');
  s += text(fx + PW / 2, oy - 14, 'FRENTE', 16, `${mid} font-weight="bold"`) + front(spec, fx, oy);
  s += text(cx, oy + PH + 26, 'DORSO (como se ve al conectar)', 16, `${mid} font-weight="bold"`) + back(spec, bx, oy);

  // Caños: cada cable tiene su propio lugar en la boca del caño
  const order = { far: -1, in: 0, light: 1, out: 2 };
  const ports = spec.ports.map((p, i) => ({ ...p, i })).sort((a, b) => order[a.key] - order[b.key]);
  const px = { far: cx - 450, in: cx - 225, light: cx, out: cx + 225 };
  const count = {};
  const slot = {};
  for (const r of spec.rows) for (const e of [r.from, r.to]) if (e.entry !== undefined) count[e.entry] = (count[e.entry] ?? 0) + 1;
  for (const p of ports) {
    const x = px[p.key];
    s += rect(x - 56, 44, 112, 36, '#aebdcc', 'rx="6" stroke="#6b7d8f"');
    s += text(x, 30, p.label, 14, `${mid} font-weight="bold"`);
  }
  // Empalmes en la caja, por encima de la tapa
  const spl = {};
  const kinds = [...new Set(spec.rows.flatMap((r) => [r.from, r.to]).filter((e) => e.splice).map((e) => e.splice))];
  kinds.forEach((k, i) => (spl[k] = [cx + (i - (kinds.length - 1) / 2) * 96, 176]));

  const used = {};
  const lane = { L: 0, R: 0 };
  const laneX = (side) => (side === 'L' ? bx - 14 - 13 * lane.L++ : bx + PW + 14 + 13 * lane.R++);
  let chan = 0;
  const wires = [];
  const labels = [];
  const termPos = (e) => {
    const t = TERM[spec.modules[e.m].type][e.t];
    return [cx + t[0], cy + (e.m - 1) * MH + t[1]];
  };
  const portPos = (e) => {
    const p = spec.ports[e.entry];
    const k = (slot[e.entry] = (slot[e.entry] ?? -1) + 1);
    return [px[p.key] + (k - (count[e.entry] - 1) / 2) * 15, 78];
  };
  // desde un punto de arriba (caño o empalme) hasta un borne
  const down = ([x0, y0], e) => {
    const [tx, ty] = termPos(e);
    const key = `${e.m}${e.t}`;
    const n = (used[key] = (used[key] ?? -1) + 1);
    const off = n * 9 - 4;
    const yc = y0 + 14 + chan++ * 6;
    if (e.t === 'PE') {
      const lx = laneX('R');
      const ya = ty + 24 + n * 7;
      return `M${x0} ${y0}V${yc}H${lx}V${ya}H${tx + off}V${ty}`;
    }
    if (e.t === 'R') {
      const lx = laneX('R');
      return `M${x0} ${y0}V${yc}H${lx}V${ty - 32}H${tx}V${ty}`;
    }
    const lx = laneX(e.t === 'N' ? 'R' : 'L');
    return `M${x0} ${y0}V${yc}H${lx}V${ty + off}H${tx}`;
  };

  for (const r of spec.rows) {
    const { from: a, to: b, kind } = r;
    if (a.entry !== undefined && b.entry !== undefined) {
      // conductor que pasa de un caño a otro
      const p = portPos(a);
      const q = portPos(b);
      const y = 92 + chan++ * 5;
      wires.push(cable(`M${p[0]} ${p[1]}V${y}H${q[0]}V${q[1]}`, kind));
    } else if (a.entry !== undefined && b.splice) {
      const p = portPos(a);
      const [sx, sy] = spl[b.splice];
      const y = 92 + chan++ * 5;
      wires.push(cable(`M${p[0]} ${p[1]}V${y}H${sx - 18}V${sy}`, kind));
    } else if (a.splice && b.entry !== undefined) {
      const p = portPos(b);
      const [sx, sy] = spl[a.splice];
      const y = 92 + chan++ * 5;
      wires.push(cable(`M${sx + 18} ${sy}V${y}H${p[0]}V${p[1]}`, kind));
    } else if (a.splice) {
      const [sx, sy] = spl[a.splice];
      wires.push(cable(down([sx, sy], b), kind));
    } else if (a.entry !== undefined) {
      wires.push(cable(down(portPos(a), b), kind));
    } else if (b.entry !== undefined) {
      // del borne al caño (salida de la guirnalda o retorno a la luz)
      const p = portPos(b);
      wires.push(cable(down(p, a), kind));
      if (b.goes && spec.ports[b.entry].key === 'light') labels.push(text(px.light + 64, 58 + labels.length * 19, `retorno a ${b.goes}`, 12));
    } else {
      // puente entre dos módulos
      const [ax, ay] = termPos(a);
      const [zx, zy] = termPos(b);
      if (a.t === 'C') wires.push(cable(`M${ax - 7} ${ay}V${zy}`, kind));
      else if (a.t === 'PE') {
        const x = cx + MW / 2 + 6;
        wires.push(cable(`M${ax} ${ay}H${x}V${zy}H${zx}`, kind));
      } else {
        const x = cx + (a.t === 'L' ? -1 : 1) * (MW / 2 - 8);
        wires.push(cable(`M${ax} ${ay + 8}H${x}V${zy - 8}H${zx}`, kind));
      }
    }
  }
  s += wires.join('') + labels.join('');
  for (const [k, [x, y]] of Object.entries(spl)) {
    s += rect(x - 48, y - 13, 96, 26, '#f08c28', 'rx="5" stroke="#8a4f12"');
    s += text(x, y + 5, `empalme ${k}`, 11, mid);
  }
  // letras de borne, encima de los cables
  spec.modules.forEach((m, i) => {
    if (m.type === 'blank') return;
    const y = cy + (i - 1) * MH;
    const tag = (x, yy, t) => rect(x - 22, yy - 12, 44, 18, '#ffffff', 'rx="3" opacity="0.92"') + text(x, yy + 1, t, 11, `${mid} font-weight="bold"`);
    if (m.type === 'socket') s += tag(cx - 44, y - 34, 'L') + tag(cx + 44, y - 34, 'N') + tag(cx - 30, y + 33, '⏚');
    else s += tag(cx - 45, y + 27, 'común') + tag(cx, y + 27, 'ret.') + tag(cx + 45, y + 27, 'libre');
  });
  // referencias
  const ry = 802;
  Object.entries(KINDS).forEach(([key, v], i) => {
    const x = 20 + i * 122;
    s += cable(`M${x} ${ry}h30`, key) + text(x + 38, ry + 5, v.name, 13);
  });
  s += text(20, 778, spec.chain ? `${spec.chain.linkFrom ? 'Puente desde la caja contigua' : 'Una bajada desde la caja de paso'}${spec.chain.fuerza ? ' · Fuerza' : ''} · caja ${spec.chain.order} de ${spec.chain.total}, Casa ${spec.chain.house}` : 'Circuito de luces', 14, 'font-weight="bold"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Conexión de ${spec.id}">${s}</svg>`;
}

// Caja octogonal de techo: caños que llegan arriba, empalmes en la caja y portalámparas abajo
function octagonSheet(spec) {
  const W = 900;
  const n = spec.ports.length;
  const px = spec.ports.map((_, i) => (W / (n + 1)) * (i + 1));
  const term = { N: 360, C: 540 };
  const kinds = ['F', 'N', 'PE'].filter((k) => spec.rows.some((r) => r.to.splice === k));
  const spl = Object.fromEntries(kinds.map((k) => [k, [{ F: 220, N: 380, PE: 700 }[k], 250]]));
  let s = rect(0, 0, W, 520, '#f4f5f3');
  s += `<path d="M180 100H720L840 190V330L720 420H180L60 330V190Z" fill="#e4e6e5" stroke="#6d7376" stroke-width="4"/>`;
  spec.ports.forEach((p, i) => {
    s += rect(px[i] - 55, 56, 110, 44, '#aebdcc', 'rx="6" stroke="#6b7d8f"') + text(px[i], 40, p.label, 15, `${mid} font-weight="bold"`);
  });
  const count = {};
  const slot = {};
  for (const r of spec.rows) for (const e of [r.from, r.to]) if (e.entry !== undefined) count[e.entry] = (count[e.entry] ?? 0) + 1;
  const port = (e) => {
    const k = (slot[e.entry] = (slot[e.entry] ?? -1) + 1);
    return [px[e.entry] + (k - (count[e.entry] - 1) / 2) * 15, 100];
  };
  s += rect(270, 400, 380, 60, '#d8dbda', 'rx="14" stroke="#6d7376"') + text(450, 488, spec.modules[0].name, 16, mid);
  spec.rows.forEach((r, i) => {
    const y = 130 + i * 9;
    const a = r.from.splice ? spl[r.from.splice] : port(r.from);
    if (r.to.splice) s += cable(`M${a[0]} ${a[1]}V${y}H${spl[r.to.splice][0]}V${spl[r.to.splice][1]}`, r.kind);
    else if (r.to.entry !== undefined) {
      const b = port(r.to);
      s += cable(`M${a[0]} ${a[1]}V${y}H${b[0]}V${b[1]}`, r.kind);
    } else if (r.to.earth) {
      s += cable(`M${a[0]} ${a[1]}V${r.from.splice ? 290 + i * 6 : y}H750V370`, r.kind);
    } else {
      const x = term[r.to.t];
      s += cable(`M${a[0]} ${a[1]}V${r.from.splice ? 290 + i * 6 : y}H${x}V420`, r.kind);
    }
  });
  for (const [k, [x, y]] of Object.entries(spl)) s += rect(x - 50, y - 13, 100, 26, '#f08c28', 'rx="5"') + text(x, y + 4, `empalme ${k}`, 12, mid);
  // punta de tierra: queda en la caja o va a la carcasa
  s += rect(739, 364, 22, 22, '#f08c28', 'rx="5"') + text(750, 402, 'a la carcasa', 13, mid) + text(750, 418, 'si es metálica', 13, mid);
  for (const [t, x] of Object.entries(term)) s += screw(x, 424, '#d6ae4a') + text(x, 452, TERMINALS.lamp[t], 13, mid);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 520" role="img" aria-label="Conexión de ${spec.id}">${s}</svg>`;
}

// Borneras de equipos: esquema simple
function simpleSheet(spec) {
  let s = rect(0, 0, 720, 400, '#f4f5f3');
  s += rect(250, 40, 220, 34, '#aebdcc', 'rx="6"') + text(360, 28, spec.ports[0].label, 15, `${mid} font-weight="bold"`);
  s += rect(160, 240, 400, 80, '#d8dbda', 'rx="14" stroke="#6d7376"') + text(360, 345, spec.modules[0].name, 16, mid);
  spec.rows.forEach((r, i) => {
    const x0 = 360 + (i - 1) * 50;
    const x1 = 360 + (i - 1) * 130;
    s += cable(`M${x0} 74V${120 + i * 30}H${x1}V270`, r.kind) + screw(x1, 275, '#d6ae4a');
    s += text(x1, 307, TERMINALS[spec.modules[0].type][r.to.t], 14, `${mid} font-weight="bold"`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400" role="img" aria-label="Conexión de ${spec.id}">${s}</svg>`;
}

export const boxSVG = (spec) => (spec.kind === 'plate' ? plateSheet(spec) : spec.kind === 'lamp' ? octagonSheet(spec) : simpleSheet(spec));

// ---------- Esquema de tableros ----------
export function tableroSVG(mainRating = 15) {
  const F = 'F';
  const N = 'N';
  let s = rect(0, 0, 1200, 780, '#f4f5f3');
  s += rect(20, 40, 760, 560, 'none', 'stroke="#26303c" stroke-width="3" rx="10"') + text(36, 66, 'TP · Tablero principal', 18, 'font-weight="bold"');
  s += rect(830, 40, 350, 560, 'none', 'stroke="#26303c" stroke-width="3" rx="10"') + text(846, 66, 'TS · Secundario', 18, 'font-weight="bold"');
  const W = 110;
  const Y = 230;
  const H = 130;
  const X = { main: 60, df: 240, a: 440, b: 620, c: 870, d: 1040 };
  const term = (x) => ({ fi: [x + 30, Y], ni: [x + 80, Y], fo: [x + 30, Y + H], no: [x + 80, Y + H] });
  const T = Object.fromEntries(Object.entries(X).map(([k, x]) => [k, term(x)]));
  let w = '';
  const path = (d, k) => (w += cable(d, k));
  const dot = (x, y, k) => (w += circle(x, y, 6, KINDS[k].color));

  // Acometida → general → diferencial
  path(`M${T.main.fi[0]} 110V${Y}`, F);
  path(`M${T.main.ni[0]} 110V${Y}`, N);
  w += text(X.main + 55, 100, 'Desde el poste · 6 mm²', 14, mid);
  const link = (from, to, k, yLow, lane, yHigh) => path(`M${from[0]} ${from[1]}V${yLow}H${lane}V${yHigh}H${to[0]}V${to[1]}`, k);
  link(T.main.fo, T.df.fi, F, 390, 188, 180);
  link(T.main.no, T.df.ni, N, 405, 205, 195);
  // diferencial → las dos C15
  link(T.df.fo, T.a.fi, F, 390, 388, 180);
  link(T.df.no, T.a.ni, N, 405, 405, 195);
  path(`M${T.a.fi[0]} 180H${T.b.fi[0]}V${Y}`, F);
  path(`M${T.a.ni[0]} 195H${T.b.ni[0]}V${Y}`, N);
  dot(T.a.fi[0], 180, F);
  dot(T.a.ni[0], 195, N);

  // Salidas: de cada borne inferior de las C15 salen fuerza y alimentación del TS
  const out = (t, x, k, label) => {
    path(`M${x} ${t[1]}V640`, k);
    w += rect(x - 11, 642, 22, 22, KINDS[k].color, 'rx="4"') + text(x, 658, label, 14, `${mid} font-weight="bold"`);
  };
  out(T.a.fo, T.a.fo[0], F, 'F');
  out(T.a.no, T.a.no[0], N, 'N');
  out(T.b.fo, T.b.fo[0], F, 'F');
  out(T.b.no, T.b.no[0], N, 'N');
  [[T.a.fo, T.c.fi, F, 440, 800, 110], [T.a.no, T.c.ni, N, 465, 815, 130], [T.b.fo, T.d.fi, F, 490, 845, 160], [T.b.no, T.d.ni, N, 515, 860, 180]].forEach(([from, to, k, yLow, lane, yHigh]) => {
    dot(from[0], yLow, k);
    path(`M${from[0]} ${yLow}H${lane}V${yHigh}H${to[0]}V${to[1]}`, k);
  });
  // Salidas del TS: un par para tomas y otro para luces
  for (const [t, c] of [[T.c, 'c'], [T.d, 'd']]) {
    for (const [p, k, dx] of [[t.fo, F, 0], [t.no, N, 0]]) {
      const x0 = X[c];
      const isF = k === F;
      const xs = [x0 + (isF ? 8 : 38), x0 + (isF ? 78 : 108)];
      const y = isF ? 420 : 445;
      path(`M${p[0] + dx} ${p[1]}V${y}`, k);
      // En este esquema, LUCES 1 se dibuja sin fase
      if (isF && c === 'c') {
        out([xs[0], y], xs[0], k, k);
        path(`M${xs[0]} ${y}H${p[0]}`, k);
        continue;
      }
      xs.forEach((x) => out([x, y], x, k, k));
      path(`M${xs[0]} ${y}H${xs[1]}`, k);
      dot(p[0], y, k);
    }
  }
  s += w;

  // Aparatos (tapan el tramo de cable que queda detrás)
  const dev = (x, title, sub, ids) => {
    s += rect(x, Y, W, H, '#ffffff', 'stroke="#26303c" stroke-width="2" rx="6"');
    s += text(x + 55, Y + 60, title, 16, `${mid} font-weight="bold"`) + text(x + 55, Y + 82, sub, 13, mid);
    [[30, 0, ids[0]], [80, 0, ids[1]], [30, H, ids[2]], [80, H, ids[3]]].forEach(([dx, dy, id]) => {
      s += screw(x + dx, Y + dy) + text(x + dx, Y + dy + (dy ? -18 : 28), id, 13, `${mid} font-weight="bold"`);
    });
  };
  dev(X.main, 'GENERAL', mainRating === 15 ? 'Sica C15' : 'C25 bipolar', ['1', '3', '2', '4']);
  dev(X.df, 'DIFERENCIAL', 'DF225 · 30 mA', ['1', 'N', '2', 'N']);
  dev(X.a, 'CASA 1', 'BAW C15', ['1', '3', '2', '4']);
  dev(X.b, 'CASA 2', 'BAW C15', ['1', '3', '2', '4']);
  dev(X.c, 'CASA 1', 'BAW C10', ['1', '3', '2', '4']);
  dev(X.d, 'CASA 2', 'BAW C10', ['1', '3', '2', '4']);

  const name = (x, a, b) => text(x, 692, a, 15, `${mid} font-weight="bold"`) + text(x, 710, b, 13, mid);
  s += name(X.a + 55, 'FUERZA CASA 1', '2,5 mm²') + name(X.b + 55, 'FUERZA CASA 2', '2,5 mm²');
  for (const [k, n] of [['c', 1], ['d', 2]]) s += name(X[k] + 23, `TOMAS ${n}`, '2,5 mm²') + name(X[k] + 93, `LUCES ${n}`, '1,5 mm²');
  s += text(20, 730, 'En Casa 1, la fase de las teclas sale del toma de cada caja PT: LUCES 1 lleva solo neutro y tierra; las teclas de Casa 2 toman la fase de LUCES 2.', 13);
  s += text(20, 750, 'Dos cables en un mismo borne: usar puntera doble o bornera. Un punto redondo marca dónde se deriva; donde los cables solo se cruzan no hay unión.', 13);
  s += text(20, 770, 'La tierra (verde-amarillo) va de la jabalina a la barra de cada tablero y no pasa por ninguna llave.', 13);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 780" role="img" aria-label="Esquema de tableros TP y TS">${s}</svg>`;
}
