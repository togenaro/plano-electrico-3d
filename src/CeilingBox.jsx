// Vista interna de una caja de techo: una ficha por conductor.
import React from 'react';
import { stepsSVG, wireSVG } from './empalmes.js';
import { KINDS } from './wiring.js';

const TYPES = {
  t: { name: 'Empalme en T', text: 'El principal no se corta: se pela una ventana y el derivado se enrolla encima.' },
  paso: { name: 'Paso entero', text: 'Cruza la caja sin pelar y sin empalme.' },
  fin: { name: 'Termina acá', text: 'Dobla y baja entero a los bornes. Solo se pela la punta.' },
};
const Draw = ({ html, className }) => <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;

export default function CeilingBox({ spec }) {
  const splices = spec.wires.filter((w) => w.cls === 't');
  const sizes = [...new Set(splices.map((w) => w.mm))].join(' y ');
  return (
    <div className="ceiling">
      <p className="summary">
        {Object.entries(TYPES).map(([k, t]) => {
          const n = spec.wires.filter((w) => w.cls === k).length;
          return n ? <span key={k} className={`badge ${k}`}>{t.name}: {n}</span> : null;
        })}
      </p>
      <div className="wires">
        {spec.wires.map((w, i) => (
          <section key={i} className={`wire ${w.cls}`}>
            <h3>
              <i style={{ background: KINDS[w.kind].color }} />{w.name} <small>{w.mm} mm² {KINDS[w.kind].css}</small>
              <span className={`badge ${w.cls}`}>{TYPES[w.cls].name}</span>
            </h3>
            <p>{TYPES[w.cls].text}</p>
            <Draw className="topology" html={wireSVG(w)} />
            {w.cls === 't' && (
              <>
                {w.derivs.length > 1 && <p>Son {w.derivs.length} derivados: una ventana separada para cada uno, repitiendo estos pasos.</p>}
                <Draw className="steps" html={stepsSVG(w.kind)} />
              </>
            )}
          </section>
        ))}
      </div>
      {splices.length > 0 && (
        <div className="alt">
          <b>Alternativa: conectores rápidos o borneras</b>
          <p>La pestaña Obra recomienda derivar en T con conectores aptos para {sizes} mm², sin cortar la tierra al sacar un módulo, y dejar la tapa accesible.</p>
          <p>Ojo: la mayoría de las borneras y conectores rápidos obligan a cortar el principal. Para no cortarlo hace falta un conector de derivación sin corte. Cortá la llave antes de tocar la caja.</p>
        </div>
      )}
    </div>
  );
}
