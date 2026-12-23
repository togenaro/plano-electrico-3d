export const VIEWS = [['lote', 'Lote'], ['planta', 'Planta'], ['casa1', 'Casa 1'], ['casa2', 'Casa 2'], ['tp', 'TP'], ['ts', 'TS']];

// [clave, título, ayuda, ícono, nombre corto para la barra del celular]
export const TABS = [
  ['sim', 'Simular', 'Prendé equipos y mirá cuánto consume cada llave.', 'M13 2 4 14h6l-1 8 9-12h-6z', 'Simular'],
  ['circ', 'Circuitos', 'Elegí qué cañerías se ven en el plano.', 'M4 6h10a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h11', 'Circuitos'],
  ['boca', 'Cajas y bocas', 'Elegí una para ver cómo se conecta.', 'M5 3h14v18H5zM9 8v3M15 8v3M12 15v3', 'Bocas'],
  ['tab', 'Tableros', 'Bornes, esquema y orden de conexión.', 'M4 3h16v18H4zM8 7v5M12 7v5M16 7v5M8 17h8', 'Tableros'],
  ['obra', 'Obra', 'Recaudos, cable, llaves y datos a confirmar.', 'M4 17h16M6 17a6 6 0 0 1 12 0M10 11V6h4v5', 'Obra'],
  ['cable', 'Cable a comprar', 'Total por tipo y sección.', 'M5 8a7 3 0 1 0 14 0a7 3 0 1 0-14 0M5 8v8c0 4 14 4 14 0V8', 'Cable'],
];

export const SALIDAS = [['t', 'Tomas'], ['l', 'Luces'], ['f', 'Fuerza']];
export const SALIDA_IDS = SALIDAS.flatMap(([k]) => [`${k}1`, `${k}2`]);

export const fmt = (n, d = 1) => n.toFixed(d).replace('.', ',');
export const appName = (a) => `${a.label} · Casa ${a.house}`;
