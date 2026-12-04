// ===== BLOQUE: CONFIGURACIÓN · CRÉDITOS Y LICENCIAS (RNF-06) =====
// Lista de todo lo que no es código propio. Completa `author`, `source` y `license` de cada modelo con los datos de la página
// de donde lo descargaste (p. ej. Sketchfab: autor y licencia CC) y respeta las condiciones (atribución, uso comercial...).
// Se muestra en el menú (CRÉDITOS Y LICENCIAS) y se resume en assets/LICENCIAS.md.
const TBC = 'POR CONFIRMAR';

export const CREDITS = {
  own: [
    'Código del juego, mundo 3D (carreteras, casas, vehículos, árboles...) y zombis de respaldo: propios, generados por código.',
    'Todos los sonidos: sintetizados por código con Web Audio (no se usa ningún archivo de audio de terceros).',
  ],
  libraries: [
    { name: 'Three.js r160', license: 'MIT', source: 'https://threejs.org' },
  ],
  models: [
    { asset: 'Infectado normal (modelo GLB animado)', file: 'assets/models/zombie_normal.glb', author: TBC, source: TBC, license: TBC, note: 'Modelo con animaciones de caminar, carrera, reposo y ataque.' },
    { asset: 'Mutante Parasite Zombie (modelo GLB animado)', file: 'assets/models/parasite_zombie.glb', author: 'blam', source: 'https://sketchfab.com/3d-models/parasite-zombie-6fb74113857d4d47af9766eab4ab64a4', license: 'CC BY 4.0', note: 'Modelo Parasite Zombie; clips Mixamo integrados. Atribución al autor según CC BY 4.0.' },
    { asset: 'Corredor rápido (modelo GLB animado)', file: 'assets/models/zombie_fast.glb', author: TBC, source: TBC, license: TBC, note: 'Modelo con animaciones de carrera, reposo y ataque.' },
    { asset: 'Escupidor (traje NBQ)', file: 'assets/models/zombie_hazmat.glb', author: TBC, source: TBC, license: TBC, note: '' },
    { asset: 'Bruto (zombi del grito)', file: 'assets/models/zombie_scream.glb', author: TBC, source: TBC, license: TBC, note: '' },
    { asset: 'Tank (jefe final)', file: 'assets/models/tank_boss.glb',
      author: 'NO DONT EAT ME CASEOH (Ferris wheel)', source: 'https://sketchfab.com/3d-models/left-4-dead-tank-rig-8c3b5b7c669e47aaa7adfa1d597b350f', license: 'CC BY 4.0',
      note: 'Modelo «Left 4 Dead Tank Rig», adaptado para el juego (una sola malla, 4 animaciones, texturas reducidas a 1024 px). El personaje Tank pertenece a Valve; la licencia CC BY 4.0 es la del autor del modelo en Sketchfab, no cubre los derechos de Valve. Para un uso comercial conviene sustituirlo por uno original o CC0: basta con poner enabled: false en el jefe de config/models.js (se usa entonces el jefe propio).' },
    { asset: 'Pistola FPS', file: 'assets/models/weapons/fps_character_animation_pack_pistol.glb', author: TBC, source: TBC, license: TBC, note: 'Paquete FPS con manos, arma y clips de animación.' },
    { asset: 'AK-47 FPS', file: 'assets/models/weapons/fps_character_animation_pack_ak-47.glb', author: TBC, source: TBC, license: TBC, note: 'Paquete FPS con manos, arma y clips de animación.' },
    { asset: 'SAPS-12 FPS', file: 'assets/models/weapons/fps_character_animation_pack_saps-12.glb', author: TBC, source: TBC, license: TBC, note: 'Paquete FPS con manos, arma y clips de animación.' },
    { asset: '.50 CAL FPS', file: 'assets/models/weapons/fps_50cal.glb', author: TBC, source: TBC, license: TBC, note: 'Modelo FPS con brazos y animación incluida.' },
  ],
};
