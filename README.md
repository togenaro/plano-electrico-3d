# Tablero del lote — visualizador eléctrico 3D (React + Vite + Three.js)

```bash
npm install
npm run dev     # desarrollo
npm run build   # genera dist/index.html (un solo archivo)
```

| Archivo | Qué editar ahí |
|---|---|
| `src/plan.js` | Medidas, paredes, bocas, tomas, qué punto prende cada luz |
| `src/electric.js` | Circuitos, secciones, consumos, curva de disparo |
| `src/boards.js` | Llaves 3D, bornes y cableado de TP / TS |
| `src/drawings.js` | Dibujos 2D: tapas, dorso de cada caja y esquema de tableros |
| `src/wiring.js` | Troncal y bajadas, conexiones por borne y salidas de tablero |
| `src/empalmes.js` | Qué hace cada cable en las cajas de techo (T, paso o final) y sus dibujos |
| `src/CeilingBox.jsx` | Vista interna de cada caja de techo |
| `src/cables.js` | Tramos de cada cable, conexiones y totales de compra (puntas y margen) |
| `src/Floating.jsx` | Ventanita sobre el gráfico |
| `src/ZoomView.jsx` | Zoom y arrastre en los dibujos 2D |
| `src/scene.js` | Escena y recorrido de cañerías |
| `src/touch.js` | Gestos táctiles de la vista 3D |
| `src/App.jsx` | Estado de la app y armado de la pantalla |
| `src/panels/` | Contenido de cada sección del panel |
| `src/ui/` | Pantallas de detalle, Capas, avisos y constantes |

Herramienta de planificación: no reemplaza la revisión de un electricista matriculado.
