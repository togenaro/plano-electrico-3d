import React, { useState } from 'react';
import DetailShell from './DetailShell.jsx';
import ZoomView from '../ZoomView.jsx';
import { boxSVG } from '../drawings.js';
import { KINDS, describeEnd } from '../wiring.js';

// encuadre del dorso de una tapa, según las medidas de plateSheet en drawings.js
const BACK = [{ label: 'Bornes', box: [495, 230, 390, 560] }];

export default function BocaDetail({ spec, boxId, compact, mode, setMode, state, onFollow, onCeiling, toggleLight, toggleApp, onClose }) {
  const [wires, setWires] = useState(false); // tabla cable por cable
  const actions = [];
  if (spec.chain && (spec.chain.linkTo || spec.modules.filter((m) => m.type === 'socket').length > 1)) {
    actions.push({ label: 'Puente por bornes', pressed: mode === 'guirnalda', onClick: () => setMode('guirnalda') });
    actions.push({ label: 'Empalme y chicote', pressed: mode === 'empalme', onClick: () => setMode('empalme') });
  }
  actions.push({ label: 'Seguir recorrido en los caños', onClick: () => onFollow(boxId) });
  if (spec.kind === 'lamp') actions.push({ label: 'Empalmes cable por cable', onClick: () => onCeiling(`oct:${boxId}`) });
  if (spec.chain?.tee) actions.push({ label: 'Ver caja de paso de arriba', onClick: () => onCeiling(`paso:${spec.chain.fuerza ? 'f' : 't'}${spec.chain.house}:${boxId}`) });
  for (const l of spec.lights ?? []) actions.push({ label: `${state.lights[l] ? 'Apagar' : 'Prender'} ${l}`, onClick: () => toggleLight([l]) });
  if (spec.appliance) actions.push({ label: `${state.app[spec.appliance] ? 'Apagar' : 'Prender'} equipo`, onClick: () => toggleApp(spec.appliance) });
  if (!compact) actions.push({ label: 'Cable por cable', pressed: wires, onClick: () => setWires(!wires) });

  const tabs = compact && (
    <div className="subtabs detail-tabs" role="group" aria-label="Qué ver">
      <button aria-pressed={!wires} onClick={() => setWires(false)}>Dibujo</button>
      <button aria-pressed={wires} onClick={() => setWires(true)}>Cable por cable</button>
    </div>
  );

  return (
    <DetailShell title={spec.title} actions={actions} compact={compact} tabs={tabs} onClose={onClose}>
      <div className="detail-body">
        {!(compact && wires) && <ZoomView html={boxSVG(spec)} label={`Dibujo de ${boxId}`} areas={spec.kind === 'plate' ? BACK : undefined} />}
        {wires && (
          <div className="detail-side">
              <table>
                <tbody>
                  {spec.rows.map((r, i) => (
                    <tr key={i}>
                      <td><i className="sw" style={{ background: KINDS[r.kind].color }} />{KINDS[r.kind].name}<br /><small>{r.mm} mm² {KINDS[r.kind].css}</small></td>
                      <td>{describeEnd(spec, r.from)}<br />→ {describeEnd(spec, r.to)}{r.note ? ` (${r.note.toLowerCase()})` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {spec.chain && <p className="note">Caja {spec.chain.order} de {spec.chain.total} de {spec.chain.fuerza ? 'Fuerza' : 'Tomas'} de Casa {spec.chain.house}. {spec.chain.tee
                ? `Arriba, en su caja de paso: la troncal llega desde ${spec.chain.tee.from}${spec.chain.tee.to ? `, sigue a ${spec.chain.tee.to} y se deriva en T (F, N y PE)` : ' y termina ahí'}. Baja un solo ramal de F, N y PE.`
                : `Se alimenta por puente desde ${spec.chain.linkFrom}, que está al lado.`}</p>}
              {spec.modules.some((m) => m.type === 'switch') && <p className="note">La tecla trae 3 bornes. Antes de conectar, confirmá con un probador cuál es el común y cuál cierra con la tecla.</p>}
              {spec.modules.some((m) => m.type === 'socket') && <p className="note">Toma IRAM de frente con la tierra abajo: fase a la derecha. Desde atrás queda a la izquierda. Confirmá con las letras L y N del módulo.</p>}
              {spec.modules.some((m) => m.type === 'lamp') && <p className="note">El retorno va al contacto central y el neutro a la rosca, para que la rosca no quede con tensión.</p>}
          </div>
        )}
      </div>
    </DetailShell>
  );
}
