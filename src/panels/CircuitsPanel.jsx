import React from 'react';
import Help from '../Help.jsx';
import { CIRCUITS } from '../electric.js';
import { fmt } from '../ui/constants.js';

export default function CircuitsPanel({ B, lengths, phase, visible, setVisible, focus, setFocus }) {
  return (
    <>
          <>
            <h2>Tendido por circuito</h2>
            <Help>Tocá un nombre para aislarlo. La casilla lo oculta.</Help>
            <ul className="circuits">
              {CIRCUITS.map((c) => (
                <li key={c.id} className={focus === c.id ? 'on' : ''}>
                  <input
                    id={`ver-${c.id}`} type="checkbox" aria-label={`Ver ${c.name}`} checked={visible[c.id]}
                    onChange={() => setVisible((v) => ({ ...v, [c.id]: !v[c.id] }))}
                  />
                  <button onClick={() => { setFocus(focus === c.id ? null : c.id); setVisible((v) => ({ ...v, [c.id]: true })); }}>
                    <i style={{ background: c.color }} />
                    <span>{c.name}<small>{String(c.mm2).replace('.', ',')} mm²{c.breaker ? ` · ${B[c.breaker].name}` : ' · sin llave'}</small></span>
                    <em>{fmt(lengths[c.id])} m{phase[c.id] ? <small>fase {fmt(phase[c.id])} m</small> : null}</em>
                  </button>
                </li>
              ))}
            </ul>
            <Help label="Sobre estos metros">
              Metros estimados, sin margen: el primero es de recorrido de caño y el de abajo es de cable de fase. En tomas y fuerza, comprá lo mismo de neutro. Sumá 15 % y las puntas dentro de cada caja. Los retornos de luces van aparte.
            </Help>
          </>
    </>
  );
}
