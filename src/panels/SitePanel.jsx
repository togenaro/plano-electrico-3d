import React, { useState } from 'react';
import Help from '../Help.jsx';
import { POINTS } from '../plan.js';
import { fmt } from '../ui/constants.js';

const PARTS = [['antes', 'Antes de energizar'], ['mat', 'Materiales'], ['conf', 'Por confirmar']];

export default function SitePanel({ saved }) {
  const [part, setPart] = useState('antes');
  return (
    <>
      <div className="sticky subtabs" role="group" aria-label="Apartado de obra">
        {PARTS.map(([k, n]) => <button key={k} aria-pressed={part === k} onClick={() => setPart(k)}>{n}</button>)}
      </div>
      {part === 'antes' && (

      <ul className="list">
        <li>Los empalmes y derivaciones van dentro de cajas, nunca dentro del caño.</li>
        <li>En cada caja de paso, derivar en T con conectores aptos para 2,5 mm², sin cortar la tierra al sacar un módulo. Las tapas quedan accesibles.</li>
        <li>Jabalina y cable de tierra a todos los tomas, calefones, heladeras y aire desde el primer día.</li>
        <li>En la casa de madera, todo el cable dentro de cañería y cajas autoextinguibles o metálicas.</li>
        <li>Las llaves son usadas: revisar bornes y probar el botón T ya conectado.</li>
        <li>Revisar en baños la distancia del toma respecto de la ducha.</li>
        <li>Que un electricista matriculado revise y mida la tierra.</li>
      </ul>
      )}
      {part === 'mat' && (
        <>
          <h3>Inventario de llaves</h3>

      <table>
        <tbody>
          <tr><td>Sica Limit C15 2P</td><td>General</td></tr>
          <tr><td>BAW DF225</td><td>Diferencial</td></tr>
          <tr><td>BAW C15 2P ×2</td><td>Fuerza (confirmar que son dos)</td></tr>
          <tr><td>BAW C10 2P ×2</td><td>TS (confirmar que son dos)</td></tr>
          <tr><td>Sica C32 2P</td><td>No usar: excede los 25 A del diferencial</td></tr>
          <tr><td>Sica C25, C20 ×3 (1P)</td><td>Reserva</td></tr>
          <tr><td>Interelec C25 1P en caja</td><td>Reserva</td></tr>
        </tbody>
      </table>
          <h3>Cable de Tomas y Fuerza</h3>

      <table>
        <tbody>
          <tr><td>Circuito</td><td>Antes</td><td>Ahora</td><td>Ahorro</td></tr>
          {saved.map((r) => (
            <tr key={r.circuit}><td>{r.name}</td><td>{fmt(r.before)} m</td><td>{fmt(r.now)} m</td><td>{fmt(r.before - r.now)} m</td></tr>
          ))}
          <tr>
            <td><b>Total por conductor</b></td>
            {[(r) => r.before, (r) => r.now, (r) => r.before - r.now].map((f, i) => (
              <td key={i}><b>{fmt(saved.reduce((sum, r) => sum + f(r), 0))} m</b></td>
            ))}
          </tr>
        </tbody>
      </table>
      <Help label="Sobre estos metros">
        Metros de cada conductor (fase, neutro y tierra llevan lo mismo): ahorro total de {fmt(3 * saved.reduce((sum, r) => sum + r.before - r.now, 0))} m. Sin margen ni puntas: sumá 15 % y las puntas dentro de cada caja, incluidas las de paso.
      </Help>
        </>
      )}
      {part === 'conf' && (

      <ul className="list">
        <li>Qué punto prende cada luz: {POINTS.map((p) => `${p.id} → ${p.lights.join(', ')}`).join(' · ')}.</li>
        <li>LUCES sale del TS con su fase y neutro, aparte de TOMAS (ambos en la misma C10). Recorrido entre octogonales supuesto: confirmarlo en obra.</li>
        <li>Un caño por circuito, y luces separadas de tomas. Las derivaciones de luces se hacen en la octogonal; en tomas y fuerza, los cubos amarillos son cajas de paso con tapa.</li>
        <li>Alturas: pared 2,20 m, tomas y llaves 1,10 m, salvo T2, T5 y T13 a 1,65 m.</li>
        <li>El aire se enchufa en T2 y los calefones en T5 y T13; T8 también es de fuerza. En una C15 corresponden tomas de 20 A.</li>
        <li>Unidad exterior del aire sobre la pared derecha de Casa 1.</li>
        <li>El cable a Casa 2 va por arriba desde los tableros. Si va enterrado necesita cable subterráneo.</li>
        <li>Calefones de 5 A: verificar la chapa del equipo.</li>
        <li>Los tiempos de disparo son orientativos (curva C).</li>
      </ul>
      )}
    </>
  );
}
