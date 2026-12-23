import React from 'react';
import { HOUSES } from '../plan.js';
import { KINDS } from '../wiring.js';
import { SALIDAS, SALIDA_IDS } from './constants.js';

// Todo lo que cambia qué se ve en el plano, en un solo lugar
export default function Layers({ interior, onInterior, kinds, setKinds, visible, showSalidas, onCircuits, onClose }) {
  return (
    <div className="layers" role="dialog" aria-label="Capas">
      <div className="float-head">
        <b>Capas</b>
        <button aria-label="Cerrar capas" onClick={onClose}>✕</button>
      </div>
      <button className="wide-btn" aria-pressed={interior} onClick={onInterior}>Ver dentro de los caños</button>
      {interior && (
        <div className="chips" role="group" aria-label="Conductores visibles">
          {Object.entries(KINDS).map(([k, v]) => (
            <button key={k} className="kind" aria-pressed={kinds[k]} onClick={() => setKinds((s) => ({ ...s, [k]: !s[k] }))}>
              <i style={{ background: v.color }} />{v.name}
            </button>
          ))}
        </div>
      )}
      <table className="salidas">
        <thead>
          <tr><th>Salidas</th>{HOUSES.map((h) => <th key={h.id}>Casa {h.id}</th>)}</tr>
        </thead>
        <tbody>
          {SALIDAS.map(([k, name]) => (
            <tr key={k}>
              <th>{name}</th>
              {HOUSES.map((h) => {
                const id = `${k}${h.id}`;
                return (
                  <td key={id}>
                    <label><input type="checkbox" aria-label={`Ver ${name} Casa ${h.id}`} checked={visible[id]} onChange={() => showSalidas((v) => ({ [id]: !v[id] }))} /></label>
                    <button onClick={() => showSalidas(() => Object.fromEntries(SALIDA_IDS.map((x) => [x, x === id])))} aria-label={`Ver solo ${name} Casa ${h.id}`}>Solo</button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="chips">
        <button onClick={() => showSalidas(() => Object.fromEntries(SALIDA_IDS.map((k) => [k, true])))}>Ver todas</button>
        <button onClick={onCircuits}>Ver por circuito</button>
      </div>
    </div>
  );
}
