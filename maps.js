// ===== CONFIGURACIÓN · MAPAS SELECCIONABLES =====
// El bosque conserva su escenario original. Fábrica y metro usan exclusivamente los GLB suministrados.
export const MAP_DEFS = [
  {
    id: 'forest',
    name: 'BOSQUE',
    title: 'Bosque',
    description: 'Pinar, campamento y senderos entre árboles.',
    kind: 'procedural',
    spawn: { x: 0, z: 12 },
    bounds: { minX: -5.8, maxX: 5.8, minZ: -112, maxZ: 13 },
    groundY: 0,
  },
  {
    id: 'factory',
    name: 'FÁBRICA ABANDONADA',
    title: 'Fábrica abandonada',
    description: 'Nave industrial, maquinaria y pasillos amplios.',
    kind: 'glb',
    file: 'assets/models/environments/old_factory_free.glb',
    scale: 1.35,
    rotationY: 0,
    position: { x: 0, y: 0, z: 0 },
    groundY: 0,
    spawn: { x: 0.05, z: 6.9 },
    bounds: { minX: -5.75, maxX: 5.75, minZ: -31.1, maxZ: 10.4 },
    backdrop: 0x181715,                  // color del exterior (paredes oscuras de la nave)
  },
  {
    id: 'metro',
    name: 'ESTACIÓN DE METRO',
    title: 'Estación de metro',
    description: 'Andenes subterráneos y túneles abandonados.',
    kind: 'glb',
    file: 'assets/models/environments/abandoned_metro_station_backrooms_subway.glb',
    scale: 1,
    rotationY: 0,
    position: { x: -1.94, y: 0, z: 0 },
    groundY: -1.2,
    backdrop: 0x0a0c0f,                  // color del exterior (hormigón oscuro del túnel)
    spawn: { x: 0.5, z: 6.5 },          // dentro del andén (el punto anterior quedaba pegado a la pared de entrada)
    bounds: { minX: -6.1, maxX: 6.1, minZ: -109, maxZ: 10 },
  },
];
