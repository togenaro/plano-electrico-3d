import React, { useLayoutEffect, useRef } from 'react';

const MAX = 8; // aumento máximo sobre la vista ajustada

// Dibujo SVG con zoom (rueda, pellizco, botones, teclas + − 0) y arrastre
export default function ZoomView({ html, label, areas }) {
  const host = useRef(null);
  const api = useRef({});
  useLayoutEffect(() => {
    const el = host.current;
    const svg = el.querySelector('svg');
    // encuadre sin márgenes: todo lo dibujado, salvo el rectángulo de fondo
    const boxes = [...svg.children].slice(1).map((n) => n.getBBox()).filter((b) => b.width || b.height);
    const x = Math.min(...boxes.map((b) => b.x)) - 16;
    const y = Math.min(...boxes.map((b) => b.y)) - 16;
    const base = { x, y, w: Math.max(...boxes.map((b) => b.x + b.width)) + 16 - x, h: Math.max(...boxes.map((b) => b.y + b.height)) + 16 - y };
    let v = { ...base };
    const apply = () => svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    const toSvg = (cx, cy) => new DOMPoint(cx, cy).matrixTransform(svg.getScreenCTM().inverse());
    const centre = () => {
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    };
    // agranda f veces dejando quieto el punto (cx, cy) de la pantalla
    const zoom = (f, [cx, cy] = centre()) => {
      const w = Math.max(base.w / MAX, Math.min(v.w / f, base.w));
      const k = w / v.w;
      const p = toSvg(cx, cy);
      v = w === base.w ? { ...base } : { x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k, w, h: v.h * k };
      apply();
    };
    const move = (dx, dy) => {
      const s = svg.getScreenCTM().a;
      // el centro de la vista no sale del dibujo
      const clamp = (val, size, from, len) => Math.max(from - size / 2, Math.min(val, from + len - size / 2));
      v = { ...v, x: clamp(v.x - dx / s, v.w, base.x, base.w), y: clamp(v.y - dy / s, v.h, base.y, base.h) };
      apply();
    };
    const frame = ([ax, ay, w, h]) => { v = { x: ax, y: ay, w, h }; apply(); };
    api.current = { zoom, frame, fit: () => { v = { ...base }; apply(); } };

    const fingers = new Map();
    const down = (e) => {
      el.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
    };
    const drag = (e) => {
      const prev = fingers.get(e.pointerId);
      if (!prev) return;
      const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      const dx = e.clientX - prev[0];
      const dy = e.clientY - prev[1];
      if (!other) return move(dx, dy);
      const before = Math.hypot(prev[0] - other[0], prev[1] - other[1]);
      const after = Math.hypot(e.clientX - other[0], e.clientY - other[1]);
      move(dx / 2, dy / 2);
      if (before) zoom(after / before, [(e.clientX + other[0]) / 2, (e.clientY + other[1]) / 2]);
    };
    const up = (e) => fingers.delete(e.pointerId);
    const wheel = (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015), [e.clientX, e.clientY]);
    };
    const keys = (e) => {
      if (e.key === '+' || e.key === '=') zoom(1.4);
      else if (e.key === '-') zoom(1 / 1.4);
      else if (e.key === '0') api.current.fit();
    };
    const events = { pointerdown: down, pointermove: drag, pointerup: up, pointercancel: up, keydown: keys };
    for (const [name, fn] of Object.entries(events)) el.addEventListener(name, fn);
    el.addEventListener('wheel', wheel, { passive: false });
    apply();
    return () => {
      for (const [name, fn] of Object.entries(events)) el.removeEventListener(name, fn);
      el.removeEventListener('wheel', wheel);
    };
  }, [html]);
  return (
    <div className="drawing">
      <div ref={host} className="zoom-area" tabIndex={0} aria-label={label} dangerouslySetInnerHTML={{ __html: html }} />
      <div className="zoom-buttons">
        {areas?.map((a) => <button key={a.label} onClick={() => api.current.frame(a.box)}>{a.label}</button>)}
        <button aria-label="Alejar" onClick={() => api.current.zoom(1 / 1.4)}>−</button>
        <button aria-label="Acercar" onClick={() => api.current.zoom(1.4)}>+</button>
        <button onClick={() => api.current.fit()}>Ajustar</button>
      </div>
    </div>
  );
}
