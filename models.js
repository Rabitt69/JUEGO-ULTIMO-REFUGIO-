// ===== BLOQUE: CONFIGURACIÓN · MODELOS 3D DE ZOMBIS (.glb) =====
// Infectado normal, corredor y mutante usan los nuevos modelos GLB proporcionados.
// Sus clips de locomoción se sincronizan con la velocidad real del enemigo.
// El escupidor y el jefe final conservan sus modelos actuales.

export const MODEL_DIR = 'assets/models/';

export const ZOMBIE_MODELS = {
  common: {
    file: 'zombie_normal.glb', height: 1.80, hitScale: 0.84,
    clips: {
      walk:   { name: 'walk01', stripRoot: true },
      idle:   { name: 'idle01' },
      attack: { name: 'attack01' },
    },
    walkRate: 1.0, idleRate: 0.22, lunge: 0.32, bob: 0.015, rock: 0.018,
    tints: [[1, 1, 1], [0.96, 1, 0.96]],
  },

  runner: {
    file: 'zombie_normal.glb', height: 1.58, hitScale: 0.84,
    clips: {
      walk:   { name: 'run', stripRoot: true },
      idle:   { name: 'idle01' },
      attack: { name: 'attack01' },
    },
    // El clip run dura 0.792 s; se reproduce a ritmo constante y acompasado con el avance.
    walkRate: 1.3, idleRate: 0.26, lunge: 0.38, bob: 0.02, rock: 0.03,
    tints: [[1, 1, 1], [0.95, 1, 0.95]],
  },

  spitter: {
    file: 'zombie_hazmat.glb', height: 1.78,
    clips: {
      walk:   { name: 'Zombie_Walk_Root', stripRoot: true },
      idle:   { name: 'Zombie_Idle' },
      attack: { name: 'Zombie_Skill', from: 0.45, to: 3.05 },
    },
    walkRate: 2.4, lunge: 0.12, bob: 0, rock: 0.02, glow: 1,
  },

  heavy: {
    // Parasite Zombie: conserva la altura y la escala del mutante anterior.
    // Corrección de orientación: giro local de 180° para alinear el frente del GLB con el +Z del juego.
    // Los nombres de los clips del GLB son genéricos; se asignan reposo, ataque y carrera.
    file: 'parasite_zombie.glb', height: 1.82, hitScale: 0.84, centerXZ: true, rotationY: Math.PI,
    clips: {
      // Asignación corregida: el clip _1 es la carrera y el _2 es el golpe.
      walk:   { name: 'mixamo.com_1', stripRoot: true },
      idle:   { name: 'mixamo.com' },
      attack: { name: 'mixamo.com_2' },
    },
    walkRate: 0.72, idleRate: 0.18, lunge: 0.2, bob: 0.01, rock: 0.015,
  },

  // Jefe final: Tank (Left 4 Dead). El GLB está podado: una sola malla (sin LODs), 3 animaciones y texturas de 1024 px.
  //   tank_walk  caminar (el avance del pelvis ya viene eliminado en el propio archivo)
  //   tank_idle  reposo
  //   tank_melee puñetazo; se usa el tramo 0.45-1.75 s, con el golpe en ~58 % (cfg.hitAt = 0.55)
  //   tank_stumble caída al cambiar de fase (o al morir) y levantarse al volver a la pelea (sin avance del pelvis)
  // sourceBox: altura real del modelo animado en unidades del archivo (pies en y = -1.7), porque la pose de reposo
  // del esqueleto no coincide con la animada y no sirve para medirlo. hitScale agranda las cápsulas de impacto.
  boss: {
    enabled: true,
    file: 'tank_boss.glb', height: 1.6,
    sourceBox: { minY: -1.7, height: 72 },
    hitScale: 1.3,
    clips: {
      walk:   { name: 'tank_walk' },
      idle:   { name: 'tank_idle' },
      attack: { name: 'tank_melee', from: 0.45, to: 1.75 },
      down:   { name: 'tank_stumble' },
    },
    downHold: 1.3, downRiseFrom: 1.75, downRiseAt: 0.6,
    walkRate: 0.4, lunge: 0.06, bob: 0.03, rock: 0.02, stepK: 2.4,
  },
};
