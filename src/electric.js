import { APPLIANCES, LIGHTS } from './plan.js';

export const LIGHT_AMPS = 0.041; // lámpara LED 9 W
export const VOLTS = 220;

export const CIRCUITS = [
  { id: 'aco', name: 'Acometida', color: '#ff8a3d', mm2: 6, breaker: 'main' },
  { id: 'f1', name: 'Fuerza Casa 1', color: '#ff5a4e', mm2: 2.5, breaker: 'c15a' },
  { id: 't1', name: 'Tomas Casa 1', color: '#ffb000', mm2: 2.5, breaker: 'c10a' },
  { id: 'l1', name: 'Luces Casa 1', color: '#ffe866', mm2: 1.5, breaker: 'c10a' },
  { id: 'f2', name: 'Fuerza Casa 2', color: '#d46bff', mm2: 2.5, breaker: 'c15b' },
  { id: 't2', name: 'Tomas Casa 2', color: '#2fbfff', mm2: 2.5, breaker: 'c10b' },
  { id: 'l2', name: 'Luces Casa 2', color: '#a6e9ff', mm2: 1.5, breaker: 'c10b' },
  { id: 'pe', name: 'Tierra (PE)', color: '#38d46a', mm2: 2.5, breaker: null },
];

export function breakerList(mainRating) {
  return {
    main: { name: `General ${mainRating === 15 ? 'Sica C15' : 'C25 bipolar (a comprar)'}`, In: mainRating },
    df: { name: 'Diferencial BAW DF225', In: 25 },
    c15a: { name: 'BAW C15 · Casa 1', In: 15 },
    c15b: { name: 'BAW C15 · Casa 2', In: 15 },
    c10a: { name: 'BAW C10 · Casa 1', In: 10 },
    c10b: { name: 'BAW C10 · Casa 2', In: 10 },
  };
}

export const initialState = () => ({
  on: { main: true, df: true, c15a: true, c15b: true, c10a: true, c10b: true },
  app: { aire: false, cal1: false, cal2: false, hel1: true, hel2: true, tv1: true },
  lights: Object.fromEntries(LIGHTS.map((l) => [l.id, false])),
  extra: { 1: 0, 2: 0 },
});

export function energized(on) {
  const root = on.main && on.df;
  const c15a = root && on.c15a;
  const c15b = root && on.c15b;
  return { main: on.main, df: root, c15a, c15b, c10a: c15a && on.c10a, c10b: c15b && on.c10b };
}

// Corriente que pasa por cada llave (suma aritmética: estimación del lado seguro).
export function currents(s) {
  const e = energized(s.on);
  const f = { 1: 0, 2: 0 };
  const g = { 1: 0, 2: 0 };
  for (const a of APPLIANCES) {
    if (!s.app[a.id]) continue;
    (a.kind === 'fuerza' ? f : g)[a.house] += a.amps;
  }
  for (const l of LIGHTS) if (s.lights[l.id]) g[l.house] += LIGHT_AMPS;
  g[1] += s.extra[1] / VOLTS;
  g[2] += s.extra[2] / VOLTS;
  const c10a = e.c10a ? g[1] : 0;
  const c10b = e.c10b ? g[2] : 0;
  const c15a = e.c15a ? f[1] + c10a : 0;
  const c15b = e.c15b ? f[2] + c10b : 0;
  const total = c15a + c15b;
  return { main: total, df: total, c15a, c15b, c10a, c10b };
}

// Curva C, IEC 60898 (orientativa, en frío): 1,13·In no dispara; 1,45·In dispara en menos de 1 h;
// 2,55·In entre 1 y 60 s; 5-10·In disparo magnético.
export function tripInfo(I, In) {
  const r = I / In;
  if (r <= 1) return { level: 'ok', r, text: 'dentro del nominal' };
  if (r <= 1.13) return { level: 'ok', r, text: 'apenas pasada: no dispara' };
  if (r < 1.45) return { level: 'warn', r, text: 'sobrecargada: puede tardar más de 1 h en saltar, o no saltar' };
  if (r < 2.55) return { level: 'trip', r, text: 'salta en menos de 1 h (antes cuanto más se pase)' };
  if (r < 5) return { level: 'trip', r, text: 'salta en menos de 1 minuto' };
  return { level: 'trip', r, text: 'salta al instante' };
}

export function overloads(s, mainRating) {
  const I = currents(s);
  const B = breakerList(mainRating);
  return Object.keys(B)
    .filter((k) => k !== 'df')
    .map((k) => ({ key: k, ...B[k], I: I[k], ...tripInfo(I[k], B[k].In) }))
    .filter((b) => b.level !== 'ok')
    .sort((a, b) => b.r - a.r);
}
