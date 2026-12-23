import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createScene, runLengths } from './scene.js';
import CeilingBox from './CeilingBox.jsx';
import { ceilingList, ceilingSpec } from './empalmes.js';
import { tableroSVG } from './drawings.js';
import { ALL_BOCAS, KINDS, boxSpec, phaseMetres, savings, traceSet } from './wiring.js';
import { CableCard, CableTotals } from './CableInfo.jsx';
import { CABLES } from './cables.js';
import Floating from './Floating.jsx';
import Help from './Help.jsx';
import ZoomView from './ZoomView.jsx';
import { APPLIANCES } from './plan.js';
import { CIRCUITS, VOLTS, breakerList, currents, energized, initialState, overloads } from './electric.js';
import { SALIDA_IDS, TABS, VIEWS, appName, fmt } from './ui/constants.js';
import useCompact from './ui/useCompact.js';
import Icon from './ui/Icon.jsx';
import Alerts from './ui/Alerts.jsx';
import Layers from './ui/Layers.jsx';
import DetailShell from './ui/DetailShell.jsx';
import BocaDetail from './ui/BocaDetail.jsx';
import SimPanel from './panels/SimPanel.jsx';
import CircuitsPanel from './panels/CircuitsPanel.jsx';
import BoxesPanel from './panels/BoxesPanel.jsx';
import BoardsPanel from './panels/BoardsPanel.jsx';
import SitePanel from './panels/SitePanel.jsx';

const SHEETS = ['peek', 'half', 'full']; // alturas del panel en el celular
// recortes del esquema de tableros, para leerlo en pantallas chicas
const SCHEME_AREAS = [
  { label: 'TP', box: [10, 30, 780, 580] },
  { label: 'TS', box: [820, 30, 370, 580] },
];
const readFlag = (k) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
const saveFlag = (k) => { try { localStorage.setItem(k, '1'); } catch { /* sin almacenamiento */ } };

export default function App() {
  const mount = useRef(null);
  const scene = useRef(null);
  const compact = useCompact();
  const [view, setView] = useState('lote');
  const [tab, setTab] = useState('sim');
  const [menu, setMenu] = useState(false); // barra lateral desplegada (escritorio)
  const [drawer, setDrawer] = useState(() => !compact); // panel visible
  const [sheet, setSheet] = useState('half');
  const [house, setHouse] = useState(1);
  const [group, setGroup] = useState('pt'); // tipo de boca en la lista
  const [layers, setLayers] = useState(false);
  const [state, setState] = useState(initialState);
  const [mainRating, setMainRating] = useState(15);
  const [grounded, setGrounded] = useState(true);
  const [fault, setFault] = useState(null); // {id, live}
  const [faultId, setFaultId] = useState('cal1');
  const [visible, setVisible] = useState(() => Object.fromEntries(CIRCUITS.map((c) => [c.id, c.id !== 'pe'])));
  const [focus, setFocus] = useState(null);
  const [terminal, setTerminal] = useState(null);
  const [event, setEvent] = useState('');
  const lengths = useMemo(runLengths, []);
  const phase = useMemo(phaseMetres, []);
  const saved = useMemo(savings, []);
  const pick = useRef(() => {});
  const [interior, setInterior] = useState(false);
  const [kinds, setKinds] = useState({ F: true, N: true, R: true, PE: true });
  const [trace, setTrace] = useState(null); // id de boca cuyo recorrido se resalta
  const [segment, setSegment] = useState(null);
  const [cable, setCable] = useState(null); // tramo de cable seleccionado
  const [choices, setChoices] = useState(null);
  const [at, setAt] = useState(null); // dónde se tocó, para ubicar la ventanita
  const point = useRef(null);
  const [boxId, setBoxId] = useState(null);
  const [ceilingKey, setCeilingKey] = useState(null); // caja de techo abierta
  const [mode, setMode] = useState('guirnalda');
  const [scheme, setScheme] = useState(false);
  const [simTab, setSimTab] = useState('llaves');
  const [guided, setGuided] = useState(() => readFlag('tablero-guia-2'));
  const [width, setWidth] = useState(360); // ancho del panel en escritorio
  const panel = useRef(null);
  const ceiling = useMemo(() => (ceilingKey ? ceilingSpec(ceilingKey) : null), [ceilingKey]);
  const ceilings = useMemo(ceilingList, []);
  const spec = useMemo(() => (boxId ? boxSpec(boxId, mode) : null), [boxId, mode]);
  const detail = Boolean(spec || ceiling || scheme);

  const clearCable = () => {
    setCable(null);
    setChoices(null);
    setSegment(null);
  };
  const closeDetail = () => {
    setBoxId(null);
    setCeilingKey(null);
    setScheme(false);
  };
  // en el celular, deja el plano a la vista
  const showPlan = () => {
    setLayers(false);
    if (compact) setDrawer(false);
  };

  useEffect(() => {
    const esc = (e) => {
      if (e.key !== 'Escape') return;
      clearCable();
      closeDetail();
      setLayers(false);
      setTerminal(null);
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  const B = breakerList(mainRating);
  const I = currents(state);
  const E = energized(state.on);
  const over = overloads(state, mainRating);
  const tripping = over.find((o) => o.level === 'trip');

  const pickTab = (k) => {
    setLayers(false);
    closeDetail();
    clearCable();
    setTerminal(null);
    setDrawer(!(drawer && tab === k));
    setTab(k);
    setSheet('half');
  };
  const openCeiling = (key) => {
    clearCable();
    setTerminal(null);
    setLayers(false);
    setScheme(false);
    setBoxId(null);
    setCeilingKey(key);
  };
  const open = (id) => {
    clearCable();
    setTerminal(null);
    setLayers(false);
    setScheme(false);
    setCeilingKey(null);
    setBoxId(id);
  };
  const openScheme = () => {
    closeDetail();
    setScheme(true);
  };
  const go = (v) => {
    clearCable();
    closeDetail();
    setView(v);
    setTerminal(null);
    scene.current?.setView(v);
  };
  const follow = (id) => {
    closeDetail();
    showPlan();
    setInterior(true);
    setTrace(id);
    setSegment(null);
    setFocus(null);
    setVisible((v) => Object.fromEntries(Object.keys(v).map((k) => [k, k !== 'pe'])));
    go(`casa${ALL_BOCAS.find((b) => b.id === id).house}`);
  };
  // mostrar u ocultar salidas: mismo estado que las casillas de la pestaña Circuitos
  const showSalidas = (change) => {
    setFocus(null);
    setTrace(null);
    setSegment(null);
    setVisible((v) => ({ ...v, ...change(v) }));
  };
  const hidden = SALIDA_IDS.filter((id) => !visible[id]).length;
  const toggleInterior = () => {
    clearCable();
    setInterior(!interior);
    setTrace(null);
    setSegment(null);
    closeDetail();
  };

  const setOn = (key, on) => setState((s) => ({ ...s, on: { ...s.on, [key]: on } }));
  const toggleLight = (ids) =>
    setState((s) => {
      const next = !ids.every((id) => s.lights[id]);
      return { ...s, lights: { ...s.lights, ...Object.fromEntries(ids.map((id) => [id, next])) } };
    });
  const toggleApp = (id) => setState((s) => ({ ...s, app: { ...s.app, [id]: !s.app[id] } }));
  const testDf = () => {
    if (!E.df) return setEvent('El botón T solo actúa con el diferencial armado y con tensión.');
    setOn('df', false);
    setEvent('Botón T: el diferencial abrió. En el real, probarlo una vez por mes.');
  };

  const showCable = (id, options = null, seg = null) => {
    closeDetail();
    showPlan();
    setTerminal(null);
    setSegment(seg);
    setChoices(options);
    setCable(id);
    setAt(point.current);
  };
  // tocar un caño elige su primer cable y ofrece los demás
  const showPipe = (index) => {
    const order = Object.keys(KINDS);
    const list = [...new Set(Object.values(CABLES.bySegment[index]))]
      .map((id) => CABLES.byId[id])
      .filter((c) => grounded || c.kind !== 'PE')
      .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    if (list.length) showCable(list[0].id, list.map((c) => c.id), index);
  };

  pick.current = (d) => {
    setLayers(false);
    if (d.view) go(d.view);
    else if (d.toggle) {
      setOn(d.toggle, !state.on[d.toggle]);
      setEvent('');
    } else if (d.test) testDf();
    else if (d.terminal) {
      clearCable();
      showPlan();
      setTerminal(d.terminal);
      setAt(point.current);
    } else if (d.ceiling) openCeiling(d.ceiling);
    else if (d.light) open(d.light);
    else if (d.point) open(d.point);
    else if (d.socket) open(d.socket);
    else if (d.cable) showCable(d.cable);
    else if (d.cables) showCable(d.cables[0], d.cables);
    else if (d.segment !== undefined) showPipe(d.segment);
    else if (d.none) {
      clearCable();
      setTerminal(null);
    }
    else if (d.appliance) {
      if (boxSpec(d.appliance)) open(d.appliance);
      else toggleApp(d.appliance);
    }
  };

  useEffect(() => {
    scene.current = createScene(mount.current, { onPick: (d) => pick.current(d) });
    return () => scene.current.dispose();
  }, []);

  useEffect(() => {
    scene.current?.update({ state, visible, focus, grounded, fault, interior, kinds, trace: trace && traceSet(trace), selected: segment, cable });
  }, [state, visible, focus, grounded, fault, interior, kinds, trace, segment, cable]);

  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [tab, segment, cable]);

  // Disparo por sobrecarga, con el tiempo acelerado a 4 segundos
  const tripKey = tripping?.key;
  useEffect(() => {
    if (!tripKey) return undefined;
    const id = setTimeout(() => {
      setOn(tripKey, false);
      setEvent(`Saltó ${breakerList(mainRating)[tripKey].name} por sobrecarga. Apagá algo y rearmá.`);
    }, 4000);
    return () => clearTimeout(id);
  }, [tripKey, mainRating]);

  const startFault = () => {
    const a = APPLIANCES.find((x) => x.id === faultId);
    const c = a.kind === 'fuerza' ? (a.house === 1 ? 'c15a' : 'c15b') : a.house === 1 ? 'c10a' : 'c10b';
    if (!E[c]) return setEvent('Ese circuito está sin tensión. Rearmá las llaves primero.');
    if (grounded) {
      setOn('df', false);
      setFault({ id: faultId, live: false });
      setEvent(`Fuga en ${appName(a)}: la corriente se fue por el cable de tierra y el diferencial abrió solo.`);
    } else {
      setFault({ id: faultId, live: true });
      setEvent(`PELIGRO: la carcasa de ${appName(a)} quedó con ${VOLTS} V y nada dispara.`);
    }
  };
  const touch = () => {
    setOn('df', false);
    setFault({ ...fault, live: false });
    setEvent('El diferencial abrió recién cuando alguien tocó la carcasa: esa persona recibió la descarga.');
  };
  const reset = () => {
    setFault(null);
    setEvent('');
    setState((s) => ({ ...s, on: initialState().on }));
  };
  const loadAll = () =>
    setState((s) => ({ ...s, app: { ...s.app, aire: true, cal1: true, cal2: true } }));

  const anyOpen = Object.values(state.on).some((v) => !v);
  const status = fault?.live ? 'bad' : anyOpen || tripping ? 'bad' : over.length ? 'warn' : 'ok';
  const alerts = { event, over, status, fault, anyOpen, onTouch: touch, onReset: reset };

  const resizeTo = (w) => setWidth(Math.max(300, Math.min(w, 640, window.innerWidth * 0.55)));
  const drag = (e) => {
    if (e.buttons !== 1) return;
    resizeTo(e.clientX - e.currentTarget.parentElement.getBoundingClientRect().left);
  };

  // Manija del panel en el celular: arrastrar sube o baja, tocar alterna
  const grab = useRef(null);
  const step = (d) => setSheet((s) => SHEETS[Math.max(0, Math.min(SHEETS.length - 1, SHEETS.indexOf(s) + d))]);
  const release = (e) => {
    if (grab.current === null) return;
    const dy = e.clientY - grab.current;
    grab.current = null;
    if (Math.abs(dy) > 30) step(dy < 0 ? 1 : -1);
    else setSheet((s) => (s === 'half' ? 'full' : 'half'));
  };

  const help = view === 'tp' || view === 'ts'
    ? 'Tocá un borne para ver qué cable va. Tocá una palanca para abrirla.'
    : interior
      ? 'Tocá un cable para ver tipo, largo y conexión. Tocá una boca para ver su conexión o una caja amarilla para ver sus empalmes.'
      : compact
        ? 'Un dedo desplaza. Con dos: pellizcá para acercar, girá para rotar, subí o bajá para inclinar.'
        : 'Arrastrá para girar, rueda o pellizco para acercar. Tocá un cable para ver sus datos. Tocá un toma, punto o luz para ver su conexión, o una caja octogonal para ver sus empalmes.';
  const current = TABS.find((t) => t[0] === tab);

  return (
    <div className="app">
      <header>
        <button className="burger" aria-label="Menú" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <Icon d="M4 6h16M4 12h16M4 18h16" />
        </button>
        <h1>Tablero del lote</h1>
        <div className={`readout ${status}`}>
          <b>{fmt(I.main)} A</b>
          <span>{fmt((I.main * VOLTS) / 1000)} kW<br />general {mainRating} A</span>
        </div>
      </header>
      <main style={{ '--aside': `${width}px` }} className={drawer ? `sheet-${sheet}` : ''}>
        <nav className={`side ${menu ? 'open' : ''}`} aria-label="Secciones">
          {TABS.map(([k, n, , d, short]) => (
            <button key={k} title={n} aria-label={n} aria-current={drawer && tab === k} onClick={() => pickTab(k)}>
              <Icon d={d} /><span>{compact ? short : n}</span>
            </button>
          ))}
        </nav>
        <div className="work">
          <div className="toolbar">
            {compact ? (
              <select aria-label="Vista" value={view} onChange={(e) => go(e.target.value)}>
                {VIEWS.map(([k, n]) => <option key={k} value={k}>Vista: {n}</option>)}
              </select>
            ) : (
              <div className="seg" role="group" aria-label="Cámara">
                {VIEWS.map(([k, n]) => (
                  <button key={k} aria-pressed={view === k} onClick={() => go(k)}>{n}</button>
                ))}
              </div>
            )}
            <button aria-expanded={layers} onClick={() => setLayers(!layers)}>
              Capas{hidden ? ` (${hidden} ocultas)` : ''}
            </button>
            {trace && <button onClick={() => setTrace(null)}>Dejar de seguir {trace}</button>}
          </div>
          <section
            className="stage"
            onPointerUpCapture={(e) => {
              if (e.target.closest('.float, .layers, .toast, .guide')) return;
              const r = e.currentTarget.getBoundingClientRect();
              point.current = [e.clientX - r.left, e.clientY - r.top];
            }}
          >
            <div className="canvas" ref={mount} />
            {layers && (
              <Layers
                interior={interior} onInterior={toggleInterior} kinds={kinds} setKinds={setKinds}
                visible={visible} showSalidas={showSalidas} onClose={() => setLayers(false)}
                onCircuits={() => { setLayers(false); setTab('circ'); setDrawer(true); setSheet('half'); }}
              />
            )}
            {cable && !detail && (
              <Floating at={at} label="Datos del cable">
                <CableCard cable={CABLES.byId[cable]} options={choices?.map((id) => CABLES.byId[id])} onCable={setCable} onClose={clearCable} />
              </Floating>
            )}
            {terminal && !detail && (
              <Floating at={at} label="Datos del borne">
                <div className="float-head">
                  <b>{terminal.name}</b>
                  <button aria-label="Cerrar" onClick={() => setTerminal(null)}>✕</button>
                </div>
                <p>{terminal.wire}</p>
                <p>{terminal.from}</p>
                {terminal.note && <p className="warnline">{terminal.note}</p>}
              </Floating>
            )}
            {(!drawer || (compact && sheet === 'peek')) && !layers && (
              <div className="toast"><Alerts {...alerts} onDismiss={event && !over.length ? () => setEvent('') : undefined} /></div>
            )}
            {!compact && <p className="hint">{help}</p>}
            {compact && !guided && !drawer && !cable && !terminal && (
              <div className="guide">
                <p>{help}</p>
                <button onClick={() => { saveFlag('tablero-guia-2'); setGuided(true); }}>Entendido</button>
              </div>
            )}
          </section>
          {spec && (
            <BocaDetail
              key={boxId} {...{ spec, boxId, compact, mode, setMode, state, toggleLight, toggleApp }}
              onFollow={follow} onCeiling={openCeiling} onClose={() => setBoxId(null)}
            />
          )}
          {ceiling && (
            <DetailShell
              title={ceiling.title} compact={compact} onClose={() => setCeilingKey(null)}
              actions={[
                ...(ceiling.boca ? [{ label: 'Seguir recorrido en los caños', onClick: () => follow(ceiling.boca) }] : []),
                ...(ceiling.lamp ? [{ label: 'Ver conexión a bornes', onClick: () => open(ceiling.lamp) }] : []),
              ]}
            >
              <CeilingBox key={ceiling.key} spec={ceiling} />
            </DetailShell>
          )}
          {scheme && !spec && (
            <DetailShell title="Tableros: de dónde sale cada fase y neutro" compact={compact} onClose={() => setScheme(false)}>
              <ZoomView html={tableroSVG(mainRating)} label="Esquema de tableros" areas={SCHEME_AREAS} />
            </DetailShell>
          )}
        </div>

        <aside hidden={!drawer}>
          <div
            className="resizer" role="separator" aria-orientation="vertical" aria-label="Ancho del panel" aria-valuenow={Math.round(width)} tabIndex={0}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag}
            onKeyDown={(e) => { if (e.key === 'ArrowRight') resizeTo(width + 24); if (e.key === 'ArrowLeft') resizeTo(width - 24); }}
          />
          <button
            className="handle" aria-label="Cambiar altura del panel"
            onPointerDown={(e) => { grab.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerUp={release}
            onPointerCancel={() => (grab.current = null)}
            onKeyDown={(e) => { if (e.key === 'ArrowUp') step(1); if (e.key === 'ArrowDown') step(-1); if (e.key === 'Enter') setSheet(sheet === 'half' ? 'full' : 'half'); }}
          />
          <div className="aside-head">
            <h2>{current[1]}</h2>
            <Help key={tab}>{current[2]}</Help>
            <button aria-label="Cerrar panel" onClick={() => setDrawer(false)}>✕</button>
          </div>
          <div className="panel" ref={panel}>
            <Alerts {...alerts} />
            {tab === 'sim' && (
              <SimPanel
                {...{ simTab, setSimTab, B, I, E, state, setState, mainRating, setMainRating, toggleApp, toggleLight, loadAll, grounded, faultId, setFaultId, startFault, testDf }}
                onBreaker={(k) => { setOn(k, !state.on[k]); setEvent(''); }}
                onGrounded={(v) => { setGrounded(v); setFault(null); setEvent(''); }}
              />
            )}
            {tab === 'circ' && <CircuitsPanel {...{ B, lengths, phase, visible, setVisible, focus, setFocus }} />}
            {tab === 'boca' && <BoxesPanel {...{ house, setHouse, group, setGroup, boxId, ceilingKey, ceilings }} onOpen={open} onCeiling={openCeiling} />}
            {tab === 'tab' && <BoardsPanel B={B} onView={(v) => { showPlan(); go(v); }} onScheme={openScheme} />}
            {tab === 'obra' && <SitePanel saved={saved} />}
            {tab === 'cable' && <CableTotals />}
          </div>
        </aside>
      </main>

    </div>
  );
}
