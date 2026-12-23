import React from 'react';
import Help from '../Help.jsx';

export default function BoardsPanel({ B, onView, onScheme }) {
  return (
    <>
          <>
            <Help label="Ver un borne">Acercate a un tablero y tocá un tornillo: sus datos aparecen en una ventanita.</Help>
            <div className="chips">
              <button onClick={() => onView('tp')}>Ver TP</button>
              <button onClick={() => onView('ts')}>Ver TS</button>
              <button onClick={onScheme}>Ver esquema de fase y neutro</button>
            </div>
            <h2>Orden de conexión</h2>
            <ol className="chain">
              <li>Poste, 6 mm²</li>
              <li>{B.main.name}</li>
              <li>BAW DF225, 25 A / 30 mA</li>
              <li>C15 de cada casa: de ahí sale Fuerza</li>
              <li>C10 de cada casa (TS): luces, tomas, heladera y TV</li>
            </ol>
            <p className="note"><i className="sw" style={{ background: '#9a5b32' }} /> fase <i className="sw" style={{ background: '#45c4f5' }} /> neutro <i className="sw" style={{ background: '#38d46a' }} /> tierra</p>
          </>
    </>
  );
}
