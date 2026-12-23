import React, { useLayoutEffect, useRef, useState } from 'react';

// Ventanita sobre el gráfico. Con "at" aparece al lado del punto tocado; sin "at", abajo a la derecha.
export default function Floating({ at, label, children }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const stage = el.parentElement;
    const place = () => {
      if (!at) return setPos(null);
      const { clientWidth: W, clientHeight: H } = stage;
      const { offsetWidth: w, offsetHeight: h } = el;
      const gap = 28;
      let left = at[0] + gap;
      if (left + w > W - 8) left = at[0] - gap - w;
      const next = { left: Math.max(8, Math.min(left, W - w - 8)), top: Math.max(8, Math.min(at[1] - 40, H - h - 8)) };
      setPos((p) => (p && p.left === next.left && p.top === next.top ? p : next));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [at]);
  return (
    <div ref={ref} className={`float ${pos ? '' : 'docked'}`} style={pos ?? undefined} role="dialog" aria-label={label}>
      {children}
    </div>
  );
}
