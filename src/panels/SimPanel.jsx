import React from 'react';
import Help from '../Help.jsx';
import { APPLIANCES, HOUSES, LIGHTS } from '../plan.js';
import { appName, fmt } from '../ui/constants.js';

const FAULTABLE = ['aire', 'cal1', 'cal2', 'hel1', 'hel2'];

function Gauge({ k, B, I, E, on, onToggle }) {
  const r = I[k] / B[k].In;
  const cls = r > 1.13 ? (r >= 1.45 ? 'bad' : 'warn') : '';
  const live = k === 'main' ? on.main : E[k];
  return (
    <button className={`gauge ${cls} ${live ? '' : 'off'}`} onClick={() => onToggle(k)}>
      <span className="g-name">{B[k].name}</span>
      <span className="g-val">{on[k] ? (live ? `${fmt(I[k])} / ${B[k].In} A` : 'sin tensión') : 'ABIERTA'}</span>
      <span className="g-bar"><i style={{ width: `${Math.min(100, (r / 1.45) * 100)}%` }} /></span>
    </button>
  );
}

export default function SimPanel({ simTab, setSimTab, B, I, E, state, setState, onBreaker, mainRating, setMainRating, toggleApp, toggleLight, loadAll, grounded, onGrounded, faultId, setFaultId, startFault, testDf }) {
  const gauge = (k) => <Gauge key={k} k={k} B={B} I={I} E={E} on={state.on} onToggle={onBreaker} />;
  return (
    <>
      <div className="subtabs" role="group" aria-label="Qué simular">
        {[['llaves', 'Llaves'], ['equipos', 'Equipos'], ['falla', 'Falla a tierra']].map(([k, n]) => (
          <button key={k} aria-pressed={simTab === k} onClick={() => setSimTab(k)}>{n}</button>
        ))}
      </div>
      {simTab === 'llaves' && (
      <>
      <div className="gauges">
        <div className="wide">{gauge('main')}</div>
        <b>Casa 1</b><b>Casa 2</b>
        {['c15a', 'c15b', 'c10a', 'c10b'].map(gauge)}
      </div>
      <Help>Tocá una llave para abrirla o cerrarla. Cada C15 alimenta a la C10 que tiene debajo.</Help>
      <label className="row">
        Llave general
        <select id="general" value={mainRating} onChange={(e) => setMainRating(+e.target.value)}>
          <option value={15}>Sica C15 (la que tenés)</option>
          <option value={25}>C25 bipolar (a comprar)</option>
        </select>
      </label>
      </>
      )}
      {simTab === 'equipos' && (
      <>
      {[1, 2].map((h) => (
        <div key={h}>
          <h2>{HOUSES[h - 1].name}</h2>
          <div className="chips">
            {APPLIANCES.filter((a) => a.house === h).map((a) => (
              <button key={a.id} aria-pressed={state.app[a.id]} onClick={() => toggleApp(a.id)}>
                {a.label.replace(' Hitachi HS-5000F', '')} <small>{fmt(a.amps, 2)} A</small>
              </button>
            ))}
            <button
              aria-pressed={LIGHTS.filter((l) => l.house === h).every((l) => state.lights[l.id])}
              onClick={() => toggleLight(LIGHTS.filter((l) => l.house === h).map((l) => l.id))}
            >
              Todas las luces
            </button>
          </div>
          <label className="row">
            Otra cosa enchufada
            <span>{state.extra[h]} W</span>
            <input
              id={`extra${h}`} type="range" min="0" max="3000" step="100" value={state.extra[h]}
              onChange={(e) => { const v = +e.target.value; setState((s) => ({ ...s, extra: { ...s.extra, [h]: v } })); }}
            />
          </label>
        </div>
      ))}
      <button className="act" onClick={loadAll}>Prender aire y los dos calefones</button>

      </>
      )}
      {simTab === 'falla' && (
      <>
      <label className="row">
        Puesta a tierra instalada
        <input id="tierra" type="checkbox" checked={grounded} onChange={(e) => onGrounded(e.target.checked)} />
      </label>
      <label className="row">
        Equipo que falla
        <select id="falla" value={faultId} onChange={(e) => setFaultId(e.target.value)}>
          {APPLIANCES.filter((a) => FAULTABLE.includes(a.id)).map((a) => <option key={a.id} value={a.id}>{appName(a)}</option>)}
        </select>
      </label>
      <div className="chips">
        <button onClick={startFault}>Simular fuga</button>
        <button onClick={testDf}>Botón T del diferencial</button>
      </div>
      </>
      )}
    </>
  );
}
