import React from 'react';
import { KINDS } from './wiring.js';
import { MARGIN, TIP, totals } from './cables.js';
import Help from './Help.jsx';

const fmt = (n) => n.toFixed(2).replace('.', ',');
const name = (c) => `${KINDS[c.kind].name} ${c.mm} mm²`;
const Dot = ({ kind }) => <i className="sw" style={{ background: KINDS[kind].color, marginLeft: 0 }} />;

export function CableCard({ cable: c, options, onCable, onClose }) {
  return (
    <div className="cable">
      <div className="float-head">
        <b><Dot kind={c.kind} />{name(c)}</b>
        <button aria-label="Cerrar" onClick={onClose}>✕</button>
      </div>
      {options?.length > 1 && (
        <div className="chips" role="group" aria-label="Cables de este caño">
          {options.map((o) => (
            <button key={o.id} aria-pressed={o.id === c.id} onClick={() => onCable(o.id)}>
              <Dot kind={o.kind} />{KINDS[o.kind].name}{o.kind === 'R' ? ` ${o.dests.join(', ')}` : ''}
            </button>
          ))}
        </div>
      )}
      <div className="big">{fmt(c.length)} m</div>
      <dl>
        <dt>Va de</dt><dd>{c.from}</dd>
        <dt>Hasta</dt><dd>{c.to}</dd>
        <dt>Alimenta</dt><dd>{c.feeds.join(' · ')}</dd>
      </dl>
      <p className="note">
        {c.group} · color {KINDS[c.kind].css}
        {c.total !== null && ` · ${fmt(c.total)} m ${c.fromStart.toLowerCase()}`}
      </p>
      {c.note && <p className="note">{c.note}</p>}
    </div>
  );
}

export function CableTotals() {
  const rows = totals();
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  return (
    <>
      <table className="buy">
        <thead><tr><th>Cable</th><th>Neto</th><th>A comprar</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td><Dot kind={r.kind} />{name(r)}<small>{KINDS[r.kind].css}</small></td>
              <td>{fmt(r.net)} m</td>
              <td><b>{r.buy} m</b></td>
            </tr>
          ))}
          <tr><td><b>Total</b></td><td>{fmt(sum('net'))} m</td><td><b>{sum('buy')} m</b></td></tr>
        </tbody>
      </table>
      <Help label="Cómo se calcula">
        «A comprar» suma {TIP * 100} cm de punta por cada corte o conexión y un {MARGIN * 100} % de margen, redondeado hacia arriba. Los puentes de los tableros y la unión TP–TS son estimados.
      </Help>
    </>
  );
}
