import React, { useState } from 'react';

// Marco de las pantallas de detalle. En el celular ocupa toda la pantalla y las acciones van en un menú.
export default function DetailShell({ title, actions = [], onClose, compact, tabs, children }) {
  const [menu, setMenu] = useState(false);
  const buttons = actions.map((a) => (
    <button key={a.label} aria-pressed={a.pressed} onClick={() => { a.onClick(); setMenu(false); }}>{a.label}</button>
  ));
  return (
    <div className="detail" role="dialog" aria-label={title}>
      <div className="detail-bar">
        <b>{title}</b>
        {!compact && buttons}
        {compact && actions.length > 0 && <button aria-expanded={menu} onClick={() => setMenu(!menu)}>Acciones</button>}
        <button className="close" aria-label="Cerrar" onClick={onClose}>✕</button>
      </div>
      {compact && menu && <div className="detail-menu">{buttons}</div>}
      {tabs}
      {children}
    </div>
  );
}
