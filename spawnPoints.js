// ===== CONFIGURACIÓN · PUNTOS DE APARICIÓN =====
// Cada conjunto corresponde a un mapa independiente: bosque, fábrica y estación de metro.
// Los de fábrica y metro están ajustados a la cuadrícula de colisión (config/collisionData.js): todos en suelo transitable,
// a más de 1 m de cualquier pared y conectados con el punto de inicio. En el metro solo caben sobre el andén.
export const SPAWN_POINTS = [
  [
    { x: -4.4, z: -6, name: 'Zanja de entrada' }, { x: 4.6, z: -14, name: 'Arbustos' },
    { x: -1.5, z: -22, name: 'Tronco caído' }, { x: 4.2, z: -31, name: 'Piedras' },
    { x: -4.8, z: -40, name: 'Claro oeste' }, { x: 1.8, z: -48, name: 'Fogata' },
    { x: 4.9, z: -57, name: 'Maleza' }, { x: -3.6, z: -65, name: 'Campamento' },
    { x: 2.5, z: -73, name: 'Raíces' }, { x: -4.9, z: -81, name: 'Hondonada' },
    { x: 4.0, z: -89, name: 'Árboles quemados' }, { x: -1.0, z: -97, name: 'Final del sendero' },
  ],
  [
    { x: -2.55, z: 5.9, name: 'Sector 1' },
    { x: 2.65, z: 2.9, name: 'Sector 2' },
    { x: -2.55, z: -0.3, name: 'Sector 3' },
    { x: 2.65, z: -3.5, name: 'Sector 4' },
    { x: -2.55, z: -6.7, name: 'Sector 5' },
    { x: 3.45, z: -9.3, name: 'Sector 6' },
    { x: -2.55, z: -13.1, name: 'Sector 7' },
    { x: 2.65, z: -16.9, name: 'Sector 8' },
    { x: -2.55, z: -19.5, name: 'Sector 9' },
    { x: 2.65, z: -22.7, name: 'Sector 10' },
    { x: -2.55, z: -25.9, name: 'Sector 11' },
    { x: 1.05, z: -29.3, name: 'Sector 12' },
  ],
  [
    { x: -1.1, z: -8.2, name: 'Entrada del andén' }, { x: 2.3, z: -17.0, name: 'Escaleras' },
    { x: -1.1, z: -27.0, name: 'Andén oeste' }, { x: 2.3, z: -37.0, name: 'Andén este' },
    { x: -1.1, z: -47.4, name: 'Túnel norte' }, { x: 1.7, z: -55.6, name: 'Andén central' },
    { x: -1.1, z: -67.2, name: 'Acceso lateral' }, { x: 2.3, z: -77.0, name: 'Túnel sur' },
    { x: -1.1, z: -87.0, name: 'Pasillo de servicio' }, { x: 4.5, z: -97.0, name: 'Final del andén' },
  ],
];
