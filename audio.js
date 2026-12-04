// ===== BLOQUE: CONFIGURACIÓN · AUDIO =====
// Todos los sonidos se sintetizan con Web Audio (no hay archivos de sonido).
// Aquí se ajusta el carácter de cada arma y de cada tipo de infectado.

export const AUDIO = {
  master: 0.85,        // volumen general (tecla M: silenciar)
  maxVoices: 5,        // gruñidos simultáneos como máximo
  hearRange: 60,       // los zombis más lejos de esto no gruñen
  footstep: { walk: 0.46, run: 0.31, gain: 0.16 },
};

// crack = chasquido agudo · body = cuerpo del disparo · boom = golpe grave · vol = volumen · rev = reverberación
// puff = soplido del silenciador · echo = eco lejano (s) · pump/bolt = corredera / cerrojo tras el disparo (s)
// reload: 'mag' cargador · 'shells' cartuchos de uno en uno · 'bolt' cerrojo
export const GUN_SOUNDS = [
  // 1 · PISTOLA
  { crack: { f: 2800, dur: 0.05, g: 0.9 }, body: { f: 1100, dur: 0.10, g: 0.7 }, boom: { f0: 190, f1: 60, dur: 0.14, g: 0.8 },
    vol: 0.9, rev: 0.30, reload: 'mag' },
  // 2 · AK-47
  { crack: { f: 3300, dur: 0.035, g: 0.8 }, body: { f: 1500, dur: 0.06, g: 0.55 }, boom: { f0: 240, f1: 95, dur: 0.08, g: 0.5 },
    vol: 0.8, rev: 0.22, reload: 'mag' },
  // 3 · SAPS-12
  { crack: { f: 1800, dur: 0.09, g: 1.0 }, body: { f: 700, dur: 0.28, g: 1.0 }, boom: { f0: 135, f1: 38, dur: 0.32, g: 1.1 },
    vol: 1.0, rev: 0.55, pump: 0.38, reload: 'shells' },
  // 4 · .50 CAL
  { crack: { f: 2400, dur: 0.14, g: 1.1 }, body: { f: 600, dur: 0.45, g: 1.1 }, boom: { f0: 95, f1: 26, dur: 0.60, g: 1.3 },
    vol: 1.0, rev: 0.90, echo: 0.28, bolt: 0.55, reload: 'bolt' },
];

// f = tono (Hz) al empezar y al acabar · dur = duración (s) · form = formantes (da el timbre) · noise = aliento · g = volumen
export const VOICES = {
  common:  { f: [95, 68],  dur: [1.1, 1.7], form: [550, 1100], noise: 0.25, g: 0.50 },
  runner:  { f: [210, 150], dur: [0.5, 0.85], form: [900, 1900], noise: 0.45, g: 0.45 },
  heavy:   { f: [62, 44],  dur: [1.5, 2.2], form: [380, 800],  noise: 0.30, g: 0.70 },
  spitter: { f: [130, 90], dur: [0.9, 1.3], form: [650, 1400], noise: 0.55, g: 0.45, gurgle: true },
  boss:    { f: [48, 30],  dur: [2.2, 3.0], form: [300, 700],  noise: 0.40, g: 1.00, dist: true },
};
