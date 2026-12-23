// Geometría del plano (metros). Origen: esquina superior izquierda de Casa 1.
// x = hacia la derecha del dibujo, z = hacia abajo del dibujo.
// Para mover una boca, cambiar solo sus coordenadas acá.

export const WALL_H = 2.2;
// Alturas de cajas: todas a media pared, salvo las tomas de HIGH_SOCKETS a 3/4.
export const BOX_H = WALL_H / 2;
export const HIGH_H = (WALL_H * 3) / 4;
export const HIGH_SOCKETS = ['T2', 'T5', 'T13'];

export const HOUSES = [
  { id: 1, name: 'Casa 1 (madera)', floor: '#5a3d25', wall: '#b4763f' },
  { id: 2, name: 'Casa 2', floor: '#35404c', wall: '#9aa6b2' },
];

export const ROOMS = [
  { house: 1, name: 'Dorm', x: 0, z: 0, w: 2.5, d: 2.5 },
  { house: 1, name: 'Taller', x: 0, z: 2.5, w: 2.5, d: 2.5 },
  { house: 1, name: 'Salón', x: 2.5, z: 0, w: 2.5, d: 5 },
  { house: 1, name: 'Cocina', x: 0, z: 5, w: 5, d: 2 },
  { house: 1, name: 'Baño', x: 3.5, z: 7, w: 1.5, d: 2 },
  { house: 2, name: 'Salón', x: -3.1, z: 8.7, w: 2.5, d: 5 },
  { house: 2, name: 'Dorm', x: -0.6, z: 8.7, w: 2.5, d: 2.5 },
  { house: 2, name: 'Dorm', x: -0.6, z: 11.2, w: 2.5, d: 2.5 },
  { house: 2, name: 'Galería', x: -2, z: 13.7, w: 3.9, d: 2, open: true },
  { house: 2, name: 'Baño', x: -4, z: 13.7, w: 2, d: 2 },
];

// Paredes: [casa, x1, z1, x2, z2, [aberturas [desde, hasta]]]
export const WALLS = [
  [1, 0, 0, 5, 0, [[2.55, 3.35]]],
  [1, 0, 0, 0, 7, []],
  [1, 5, 0, 5, 7, []],
  [1, 0, 7, 5, 7, [[2.5, 3.3], [4.3, 4.95]]],
  [1, 2.5, 0, 2.5, 5, [[1.75, 2.45], [2.7, 3.4]]],
  [1, 0, 2.5, 2.5, 2.5, []],
  [1, 0, 5, 5, 5, [[2.55, 3.3]]],
  [1, 3.5, 7, 3.5, 9, []],
  [1, 3.5, 9, 5, 9, []],
  [1, 5, 7, 5, 9, []],
  [2, -3.1, 8.7, 1.9, 8.7, [[-1.35, -0.65]]],
  [2, -3.1, 8.7, -3.1, 13.7, []],
  [2, 1.9, 8.7, 1.9, 13.7, []],
  [2, -0.6, 8.7, -0.6, 13.7, [[10.5, 11.1], [11.3, 11.9]]],
  [2, -0.6, 11.2, 1.9, 11.2, []],
  [2, -3.1, 13.7, 1.9, 13.7, [[-3.0, -2.35], [-1.35, -0.65]]],
  [2, -4, 13.7, -3.1, 13.7, []],
  [2, -4, 13.7, -4, 15.7, []],
  [2, -4, 15.7, -2, 15.7, []],
  [2, -2, 13.7, -2, 15.7, []],
];

export const POLE = { x: -3, z: -4, h: 5 };
export const BOARD_X = -0.3; // TP y TS, afuera de Casa 1, mirando al oeste
export const TP_POS = { x: BOARD_X, y: 1.5, z: 0.45 };
export const TS_POS = { x: BOARD_X, y: 1.5, z: 1.42 };
export const EARTH = { x: -0.9, z: 0.9 };

// Luces (bocas F)
export const LIGHTS = [
  { id: '1F', house: 1, x: 3.6, z: 2.5 },
  { id: '2F', house: 1, x: 2.4, z: -0.2, y: 1.9 },
  { id: '3F', house: 1, x: 1.2, z: 1.1 },
  { id: '4F', house: 1, x: 1.15, z: 3.9 },
  { id: '5F', house: 1, x: 2.3, z: 6.0 },
  { id: '6F', house: 1, x: 4.25, z: 7.95 },
  { id: '7F', house: 2, x: -1.55, z: 8.45, y: 1.9 },
  { id: '8F', house: 2, x: -1.95, z: 11.15 },
  { id: '9F', house: 2, x: 0.6, z: 9.8 },
  { id: '10F', house: 2, x: 0.6, z: 12.3 },
  { id: '11F', house: 2, x: -0.1, z: 14.6 },
  { id: '12F', house: 2, x: -3.1, z: 14.55 },
  { id: '13F', house: 2, x: 2.15, z: 11.2, y: 1.9 },
];

// Puntos (PT = punto y toma). "lights" es una ASIGNACIÓN SUPUESTA.
// Cada luz de la lista tiene su propia tecla (dos luces = "punto doble y toma").
export const POINTS = [
  { id: '1PT', house: 1, x: 3.5, z: 0.08, socket: true, lights: ['1F', '2F'] },
  { id: '2PT', house: 1, x: 2.42, z: 1.6, socket: true, lights: ['3F'] },
  { id: '3PT', house: 1, x: 2.42, z: 3.65, socket: true, lights: ['4F'] },
  { id: '4PT', house: 1, x: 3.5, z: 4.92, socket: true, lights: ['5F'] },
  { id: '5PT', house: 1, x: 4.1, z: 7.08, socket: true, lights: ['6F'] },
  { id: '6PT', house: 2, x: -1.7, z: 8.78, socket: true, lights: ['7F', '8F'] },
  { id: '7PT', house: 2, x: -0.52, z: 10.3, socket: true, lights: ['9F'] },
  { id: '8PT', house: 2, x: -0.52, z: 12.1, socket: true, lights: ['10F'] },
  { id: '9PT', house: 2, x: -1.6, z: 13.62, socket: true, lights: ['11F', '13F'] },
  { id: '10PT', house: 2, x: -3.2, z: 13.78, socket: true, lights: ['12F'] },
];

// Árbol de luces: de dónde se alimenta cada una (null = TS; un punto = directo desde la caja de esa tecla).
// Si una tecla prende dos luces, una tiene que colgar de la otra (la primera de su lista recibe la bajada).
export const LIGHT_PARENT = {
  '3F': null, '1F': '3F', '2F': '1PT', '4F': '1F', '5F': '4F', '6F': '5F',
  '7F': null, '8F': '7F', '11F': '8F', '12F': '11F', '9F': '7F', '13F': '11F', '10F': '9F',
};

export const SOCKETS = [
  { house: 1, x: 0.08, z: 1.65, n: 1 },
  { house: 1, x: 4.92, z: 3.1, n: 1 },
  { house: 1, x: 2.58, z: 3.65, n: 1 },
  { house: 1, x: 0.55, z: 5.08, n: 1 },
  { house: 1, x: 4.4, z: 8.92, n: 1 },
  { house: 1, x: 0.6, z: 2.58, n: 2 },
  { house: 1, x: 2.58, z: 2.6, n: 2 },
  { house: 1, x: 1.25, z: 5.08, n: 2 },
  { house: 2, x: 1.82, z: 10.35, n: 2 },
  { house: 2, x: 1.82, z: 12.1, n: 2 },
  { house: 2, x: -0.68, z: 11.2, n: 2 },
  { house: 2, x: -0.3, z: 13.78, n: 1 },
  { house: 2, x: -3.5, z: 15.6, n: 1 },
];

export const APPLIANCES = [
  { id: 'aire', label: 'Aire Hitachi HS-5000F', house: 1, kind: 'fuerza', amps: 8.42, x: 4.82, z: 2.5, y: 1.95, size: [0.22, 0.34, 1.0], color: '#e8eef2' },
  { id: 'cal1', label: 'Calefón baño', house: 1, kind: 'fuerza', amps: 5, x: 4.78, z: 8.8, y: 1.75, size: [0.34, 0.6, 0.34], color: '#c884e8' },
  { id: 'cal2', label: 'Calefón baño', house: 2, kind: 'fuerza', amps: 5, x: -3.8, z: 15.5, y: 1.75, size: [0.34, 0.6, 0.34], color: '#c884e8' },
  { id: 'hel1', label: 'Heladera', house: 1, kind: 'tomas', amps: 1.2, x: 0.32, z: 5.34, y: 0.75, size: [0.55, 1.5, 0.55], color: '#4cc38a' },
  { id: 'hel2', label: 'Heladera', house: 2, kind: 'tomas', amps: 1.2, x: -0.93, z: 11.2, y: 0.75, size: [0.55, 1.5, 0.55], color: '#4cc38a' },
  { id: 'tv1', label: 'TV', house: 1, kind: 'tomas', amps: 0.45, x: 2.64, z: 2.6, y: 1.55, size: [0.07, 0.48, 0.75], color: '#3b82d6' },
];
export const AC_OUTDOOR = { x: 5.28, y: 1.9, z: 2.5 };

// Orden de las bocas en la troncal de tomas de cada casa: corre por arriba desde el TS y deriva en cada caja de paso.
// T1..T13 = posición en SOCKETS. Para cambiar el recorrido, solo reordenar.
export const CHAINS = {
  1: ['T1', '2PT', '1PT', 'T7', 'T3', '3PT', 'T6', 'T4', '4PT', '5PT'],
  2: ['6PT', '7PT', 'T9', 'T10', '8PT', 'T11', '9PT', 'T12', '10PT'],
};
// Tomas de fuerza (C15 del TP), con troncal y caño propios. El aire y los calefones se enchufan acá.
export const FUERZA_CHAINS = {
  1: ['T2', 'T8', 'T5'],
  2: ['T13'],
};
