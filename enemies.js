// ===== BLOQUE: CONFIGURACIÓN · ENEMIGOS =====
// scale = tamaño del modelo · hp = vida · speed = m/s · damage = daño por golpe · cooldown = segundos entre ataques
// range = alcance del golpe · atkDur/hitAt = duración del ataque y momento (0-1) del impacto · reward = créditos
// name = nombre que se muestra · ranged = ataca a distancia (escupitajo de ácido)

export const ATTACK_RANGE = 1.65;

export const ENEMY_TYPES = {
  common:  { name: 'INFECTADO',  scale: 1.0, hp: 85,   speed: 1.65, damage: 10, cooldown: 1.2, range: 1.65, atkDur: 0.8, hitAt: 0.55, reward: 15 },
  runner:  { name: 'CORREDOR',   scale: 0.95, hp: 55,   speed: 4.4,  damage: 9,  cooldown: 0.9, range: 1.6,  atkDur: 0.5, hitAt: 0.55, reward: 20 },
  heavy:   { name: 'MUTANTE',      scale: 1.35, hp: 260,  speed: 1.05, damage: 22, cooldown: 1.5, range: 2.15, atkDur: 1.1, hitAt: 0.6,  reward: 40 },
  spitter: { name: 'ESCUPIDOR',  scale: 1.05, hp: 70,   speed: 1.3,  damage: 12, cooldown: 2.6, range: 1.7,  atkDur: 1.0, hitAt: 0.6,  reward: 30, ranged: true, keep: 11 },
  boss:    { name: 'INFECTADO ALFA', scale: 2.1, hp: 1500, speed: 1.5,  damage: 30, cooldown: 1.6, range: 3.2,  atkDur: 1.3, hitAt: 0.55, reward: 500, boss: true },
};
