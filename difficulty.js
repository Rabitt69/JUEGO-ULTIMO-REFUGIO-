// ===== BLOQUE: CONFIGURACIÓN · DIFICULTAD =====
// Las dos dificultades solo se diferencian en el daño que los infectados (cuerpo a cuerpo y ácido) hacen al jugador.
export const DIFFICULTIES = {
  normal: { name: 'NORMAL',  zombieDamage: 1 },
  hard:   { name: 'DIFÍCIL', zombieDamage: 1.6 },
};
export const DEFAULT_DIFFICULTY = 'normal';
