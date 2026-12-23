// Gestos táctiles sobre la vista 3D, como en un mapa:
//   un dedo: desplaza · pellizco: zoom · dos dedos girando: rota · dos dedos arriba/abajo: inclina
// El mouse lo sigue manejando OrbitControls.

const SLOP = 10; // px antes de que un toque pase a ser arrastre
const TWIST = 0.1; // rad de giro antes de rotar, para que el pellizco no mueva el plano
const TILT = 0.006; // rad de inclinación por px
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
// El desplazamiento sigue a lo que hay bajo el dedo, con un mínimo para no trabarse con mucho zoom
const NEAR = 1.5; // m, algo muy cercano
const EMPTY = 3; // m, si se toca el vacío
const distance = (camera, t) => Math.hypot(camera.position.x - t.x, camera.position.y - t.y, camera.position.z - t.z);
// cuánto más lejos (o cerca) que el punto de mira está lo tocado; null si no hay nada
const offsetAt = (camera, t, depth) => (depth == null ? null : depth - distance(camera, t));
export const panDepth = (r, offset) => (offset === null ? Math.max(r, EMPTY) : Math.max(r + offset, NEAR));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function touchControls(mount, el, camera, controls, onStart, depthAt) {
  const fingers = new Map(); // id -> { x, y, sx, sy }
  let dragging = false; // un dedo ya superó el margen
  let mode = null; // con dos dedos: 'tilt' o 'zoom', fijo hasta levantar uno
  let turned = 0;
  let offset = null; // profundidad de lo tocado, respecto del punto de mira

  // cambia la cámara en coordenadas esféricas alrededor del punto que mira
  const move = ({ dx = 0, dy = 0, scale = 1, turn = 0, tilt = 0 }) => {
    const p = camera.position;
    const t = controls.target;
    const ox = p.x - t.x;
    const oy = p.y - t.y;
    const oz = p.z - t.z;
    let r = Math.hypot(ox, oy, oz);
    let phi = Math.acos(clamp(oy / r, -1, 1)); // 0 = desde arriba
    let theta = Math.atan2(ox, oz);

    // desplazamiento: el plano acompaña al dedo
    const k = (2 * panDepth(r, offset) * Math.tan((camera.fov * Math.PI) / 360)) / el.clientHeight;
    const sin = Math.sin(theta);
    const cos = Math.cos(theta);
    let x = t.x - cos * dx * k;
    let y = t.y;
    let z = t.z + sin * dx * k;
    if (phi < 1.3) {
      // vista desde arriba: se mueve sobre el piso
      const f = (dy * k) / Math.max(Math.cos(phi), 0.35);
      x -= sin * f;
      z -= cos * f;
    } else {
      // vista de frente (tableros): se mueve en el plano de la pantalla
      x -= sin * Math.cos(phi) * dy * k;
      y += Math.sin(phi) * dy * k;
      z -= cos * Math.cos(phi) * dy * k;
    }

    r = clamp(r / scale, controls.minDistance, controls.maxDistance);
    theta += turn;
    phi = clamp(phi + tilt, 0.01, controls.maxPolarAngle);
    t.set(x, y, z);
    p.set(x + r * Math.sin(phi) * Math.sin(theta), y + r * Math.cos(phi), z + r * Math.sin(phi) * Math.cos(theta));
    camera.lookAt(t);
  };

  const restart = () => {
    dragging = false;
    mode = null;
    turned = 0;
    for (const f of fingers.values()) {
      f.sx = f.x;
      f.sy = f.y;
    }
    const list = [...fingers.values()].slice(0, 2);
    if (!list.length) return;
    const mid = (k) => list.reduce((s, f) => s + f[k], 0) / list.length;
    offset = offsetAt(camera, controls.target, depthAt(mid('x'), mid('y')));
  };

  const down = (e) => {
    // se decide antes de que OrbitControls reciba el evento
    controls.enabled = e.pointerType !== 'touch';
    if (e.pointerType !== 'touch') {
      // mouse: misma regla, ajustando la velocidad de desplazamiento de OrbitControls
      const r = distance(camera, controls.target);
      controls.panSpeed = panDepth(r, offsetAt(camera, controls.target, depthAt(e.clientX, e.clientY))) / r;
      return;
    }
    if (e.isPrimary) fingers.clear(); // por si quedó alguno sin soltar
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
    restart();
    onStart();
  };

  const drag = (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const prev = { x: f.x, y: f.y };
    f.x = e.clientX;
    f.y = e.clientY;

    if (fingers.size === 1) {
      if (dragging) move({ dx: f.x - prev.x, dy: f.y - prev.y });
      else if (Math.hypot(f.x - f.sx, f.y - f.sy) > SLOP) dragging = true;
      return;
    }
    const [a, b] = [...fingers.values()];
    if (f !== a && f !== b) return; // un tercer dedo no hace nada

    if (!mode) {
      const d = [a, b].map((p) => ({ x: p.x - p.sx, y: p.y - p.sy }));
      const len = d.map((v) => Math.hypot(v.x, v.y));
      if (Math.min(...len) < 8 && Math.max(...len) < 24) return;
      const together = d[0].y * d[1].y > 0 && d.every((v) => Math.abs(v.y) >= 6 && Math.abs(v.y) > 1.5 * Math.abs(v.x));
      mode = together ? 'tilt' : 'zoom';
      return;
    }
    if (mode === 'tilt') return move({ tilt: -((f.y - prev.y) / 2) * TILT });

    const o = f === a ? b : a;
    const before = Math.hypot(prev.x - o.x, prev.y - o.y);
    const after = Math.hypot(f.x - o.x, f.y - o.y);
    const turn = wrap(Math.atan2(f.y - o.y, f.x - o.x) - Math.atan2(prev.y - o.y, prev.x - o.x));
    const rotating = Math.abs(turned) > TWIST;
    turned += turn;
    move({
      dx: (f.x - prev.x) / 2,
      dy: (f.y - prev.y) / 2,
      scale: before && after ? after / before : 1,
      turn: rotating ? turn : 0,
    });
  };

  const up = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    restart();
    if (!fingers.size) controls.enabled = true; // para la rueda del mouse
  };

  mount.addEventListener('pointerdown', down, true);
  el.addEventListener('pointermove', drag);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  return () => {
    mount.removeEventListener('pointerdown', down, true);
    el.removeEventListener('pointermove', drag);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
  };
}
