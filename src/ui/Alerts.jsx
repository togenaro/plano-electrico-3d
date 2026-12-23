import React from 'react';
import { fmt } from './constants.js';

// Avisos de sobrecarga y falla: dentro del panel o flotando sobre el plano si el panel está cerrado
export default function Alerts({ event, over, status, fault, anyOpen, onTouch, onReset, onDismiss }) {
  if (!event && !over.length) return null;
  return (
    <div className={`msg ${status}`} role="status">
      {onDismiss && <button className="msg-close" aria-label="Ocultar aviso" onClick={onDismiss}>✕</button>}
      {event && <p>{event}</p>}
      {over.map((o) => (
        <p key={o.key}><b>{o.name}</b>: {fmt(o.I)} A de {o.In} A, {o.text}.</p>
      ))}
      {over.filter((o) => o.level === 'trip').length > 1 && <p>Sin selectividad: en la realidad puede abrir cualquiera de ellas.</p>}
      {fault?.live && <button className="act danger" onClick={onTouch}>Alguien toca la carcasa</button>}
      {(anyOpen || fault) && <button className="act" onClick={onReset}>Reparar y rearmar todo</button>}
    </div>
  );
}
