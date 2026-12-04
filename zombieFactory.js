// ===== MODELO · FÁBRICA DE ZOMBIS =====
// Punto único para crear y animar enemigos: usa el modelo .glb del tipo si está cargado
// y, si no, el zombi procedural de zombie.js. systems/enemies.js solo conoce este archivo.
import { createZombie } from './zombie.js';
import { animateZombie } from './zombieAnim.js';
import { createZombieGLB } from './zombieGLB.js';
import { animateZombieGLB } from './zombieGLBAnim.js';

export const buildZombie = (type) => createZombieGLB(type) ?? createZombie(type);
export const animateAny = (e, dt) => (e.rig.kind === 'glb' ? animateZombieGLB(e, dt) : animateZombie(e, dt));
