import React, { useState } from 'react';
import Help from '../Help.jsx';
import { HOUSES } from '../plan.js';
import { ALL_BOCAS } from '../wiring.js';

const GROUPS = [
  ['pt', 'Puntos', 'Caja con tecla y toma (PT)', (id) => /PT$/.test(id)],
  ['t', 'Tomas', 'Tomacorrientes solos (T)', (id) => /^T\d/.test(id)],
  ['l', 'Luces', 'Bocas de luz del techo o pared (F)', (id) => /F$/.test(id)],
  ['eq', 'Equipos', 'Artefactos con conexión propia', (id) => !/PT$|^T\d|F$/.test(id)],
  ['emp', 'Empalmes', 'Cajas de techo: octogonales y de paso', null],
];

export default function BoxesPanel({ house, setHouse, group, setGroup, boxId, ceilingKey, ceilings, onOpen, onCeiling }) {
  const has = (test) => ALL_BOCAS.some((b) => b.house === house && test(b.id));
  const groups = GROUPS.filter((g) => !g[3] || has(g[3]));
  const [key, , help, test] = groups.find((g) => g[0] === group) ?? groups[0];
  return (
    <>
      <div className="sticky">
        <div className="seg houses" role="group" aria-label="Casa">
          {HOUSES.map((h) => <button key={h.id} aria-pressed={house === h.id} onClick={() => setHouse(h.id)}>{h.name}</button>)}
        </div>
        <div className="subtabs" role="group" aria-label="Tipo de boca">
          {groups.map(([k, n]) => <button key={k} aria-pressed={key === k} onClick={() => setGroup(k)}>{n}</button>)}
        </div>
      </div>
      <p className="note">{help}</p>
      {test && (
        <div className="tiles">
          {ALL_BOCAS.filter((b) => b.house === house && test(b.id)).map((b) => (
            <button key={b.id} aria-pressed={boxId === b.id} onClick={() => onOpen(b.id)}>
              <b>{b.id.startsWith('cal') ? 'Calefón' : b.id === 'aire' ? 'Aire' : b.id}</b><small>{b.room}</small>
            </button>
          ))}
        </div>
      )}
      {!test && [['oct', 'Cajas octogonales'], ['paso', 'Cajas de paso']].map(([type, title]) => (
        <section key={type}>
          <h3>{title}</h3>
          <div className="tiles">
            {ceilings.filter((c) => c.house === house && c.key.startsWith(type)).map((c) => (
              <button key={c.key} aria-pressed={ceilingKey === c.key} onClick={() => onCeiling(c.key)}><b>{c.id}</b></button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
