import React from 'react';

// Explicación que se muestra solo cuando se pide
export default function Help({ label = 'Ayuda', children }) {
  return (
    <details className="help">
      <summary><span aria-hidden="true">?</span> {label}</summary>
      <p className="note">{children}</p>
    </details>
  );
}
