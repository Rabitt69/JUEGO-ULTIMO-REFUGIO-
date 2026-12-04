// ===== ANIMACIÓN PROCEDURAL DE ZOMBIS =====
// Calcula cada fotograma la pose completa a partir del estado del enemigo (sin acumular errores):
//   e.gait      fase del paso            e.moveBlend  0 = quieto, 1 = andando
//   e.atkT      progreso del ataque 0..1 (-1 si no ataca)
//   e.hitT      retroceso por impacto 1..0
//   e.rise      1 = tumbado en el suelo … 0 = en pie       e.dieT  0..1 progreso de la caída
//   e.enrage    0..1 brillo de furia (jefe)
import * as THREE from 'three';

const lerp = THREE.MathUtils.lerp;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function animateZombie(e, dt) {
  const r = e.rig, st = r.style, t = e.time, seed = e.seed;
  const [armL, armR] = r.arms;
  const [legL, legR] = r.legs;

  // ---------- Muerte: se desploma hacia atrás ----------
  if (e.dead) {
    const k = ss(0, 1, e.dieT);
    r.tilt.rotation.x = -k * (Math.PI / 2 - 0.06);
    r.tilt.position.y = 0.13 * k;
    r.body.position.y = lerp(r.hipY, r.hipY * 0.5, k);
    r.spine.rotation.set(0.3 * (1 - k), 0, 0);
    r.neck.rotation.set(-0.4 * k, 0, 0.3 * k);
    r.jaw.rotation.x = 0.7 * k;
    for (const [i, a] of [armL, armR].entries()) {
      const s = i ? 1 : -1;
      a.sh.rotation.set(lerp(-1.2, -0.3, k), 0, s * 0.9 * k);
      a.el.rotation.set(-0.4 * k, 0, 0);
    }
    legL.hip.rotation.set(0.1 * k, 0, 0.12 * k); legR.hip.rotation.set(-0.15 * k, 0, -0.1 * k);
    legL.knee.rotation.x = 0.7 * k; legR.knee.rotation.x = 0.3 * k;
    setFlash(r, 0, e);
    return;
  }

  const mv = e.moveBlend;
  const p = e.gait;
  const sp = Math.sin(p), cp = Math.cos(p);

  // ---------- Piernas ----------
  const A = st.stride * mv;
  legL.hip.rotation.set(-sp * A, 0, 0.04);
  legR.hip.rotation.set(sp * A, 0, -0.04);
  legL.knee.rotation.x = Math.max(0, cp) * st.kneeA * mv + 0.05;
  legR.knee.rotation.x = Math.max(0, -cp) * st.kneeA * mv + 0.05;

  // ---------- Tronco / cabeza ----------
  const breathe = Math.sin(t * 1.7 + seed) * 0.02;
  let lean = st.lean * mv + 0.1 + breathe;
  let twist = sp * 0.16 * mv;
  let headX = 0.12 + Math.sin(t * 0.9 + seed) * 0.05;
  let headZ = Math.sin(t * 1.3 + seed * 2) * 0.2 + sp * 0.08 * mv;
  let headY = Math.sin(t * 0.7 + seed) * 0.15;
  let bodyY = r.hipY - Math.abs(cp) * st.bob * mv;
  let jaw = r.jawRest + (Math.sin(t * 3 + seed) * 0.5 + 0.5) * 0.12 + (st.arm === 'pump' ? Math.abs(cp) * 0.2 : 0);

  // ---------- Brazos ----------
  let lx, rx, ex = -0.35, lz = 0.1, rz = 0.1;
  switch (st.arm) {
    case 'reach':                       // brazos estirados hacia delante
      lx = -1.2 + Math.sin(t * 2 + seed) * 0.08 + sp * 0.12 * mv;
      rx = -1.3 + Math.sin(t * 2.3 + seed) * 0.08 - sp * 0.12 * mv;
      ex = -0.3 - Math.sin(t * 2.6 + seed) * 0.1;
      lz = 0.12; rz = 0.12;
      break;
    case 'pump':                        // brazos que bombean al correr
      lx = -0.5 + sp * 1.0 * mv; rx = -0.5 - sp * 1.0 * mv;
      ex = -1.3; lz = 0.12; rz = 0.12;
      break;
    case 'swing':                       // brazos pesados que cuelgan y se balancean
      lx = -0.2 - sp * 0.45 * mv - 0.35 * (1 - mv) * 0; rx = -0.2 + sp * 0.45 * mv;
      ex = -0.45 - Math.max(0, sp) * 0.2 * mv; lz = 0.3; rz = 0.3;
      break;
    default:                            // 'limp': brazos flojos
      lx = -0.35 + sp * 0.25 * mv + Math.sin(t * 1.5 + seed) * 0.05; rx = -0.35 - sp * 0.25 * mv + Math.sin(t * 1.4 + seed) * 0.05;
      ex = -0.5; lz = 0.18; rz = 0.18;
  }
  let lex = ex, rex = ex;

  // ---------- Ataque ----------
  if (e.atkT >= 0) {
    const a = e.atkT;
    const raise = ss(0, 0.5, a) * (1 - ss(0.5, 0.62, a));
    const strike = ss(0.5, 0.62, a) * (1 - ss(0.72, 1, a));
    if (e.type === 'spitter') {                   // echa la cabeza atrás y escupe hacia delante
      headX = -0.6 * raise + 0.7 * strike;
      lean = -0.2 * raise + 0.6 * strike + lean * 0.4;
      jaw = 0.15 + 0.9 * (raise * 0.5 + strike);
      lx += -0.4 * raise; rx += -0.4 * raise;
    } else if (e.type === 'boss' || e.type === 'heavy') {   // golpe aplastante a dos manos
      lx = -2.9 * raise + 0.15 * strike + lx * (1 - raise - strike);
      rx = -3.0 * raise + 0.2 * strike + rx * (1 - raise - strike);
      lex = -0.5 * raise - 0.1 * strike; rex = lex;
      lean = -0.35 * raise + 0.75 * strike + lean * 0.3;
      headX = -0.3 * raise + 0.5 * strike;
      jaw = 0.6 * (raise + strike) + jaw * 0.3;
      bodyY -= 0.12 * strike;
      lz = rz = lerp(lz, 0.1, raise + strike);
    } else {                                      // zarpazo con un brazo y mordisco
      rx = -2.5 * raise + (-0.2) * strike + rx * (1 - raise - strike);
      lx = lx - 0.5 * raise + 0.4 * strike;
      lean = -0.25 * raise + 0.55 * strike + lean * 0.3;
      headX = -0.3 * raise + 0.55 * strike;
      jaw = 0.5 + 0.6 * strike;
    }
    twist += (raise - strike) * -0.2;
  }

  // ---------- Golpe recibido ----------
  if (e.hitT > 0) {
    const h = e.hitT;
    lean -= 0.32 * h;
    headX -= 0.5 * h;
    lx -= 0.3 * h; rx -= 0.3 * h;
    jaw += 0.4 * h;
  }
  // ---------- Aturdido (jefe tras la carga) ----------
  if (e.stun > 0) { lean += 0.35; headX += 0.4; lx += 0.7; rx += 0.7; }
  // ---------- Rugido (el jefe se enfurece / aparece) ----------
  if (e.roar > 0) {
    const k = Math.sin(clamp01(1 - e.roar) * Math.PI);
    lean -= 0.5 * k; headX -= 0.7 * k; jaw = 1.0 * k + jaw * (1 - k);
    lx = -2.4 * k + lx * (1 - k); rx = lx; lz = rz = 0.7 * k + 0.2 * (1 - k);
  }

  // ---------- Levantándose del suelo ----------
  if (e.rise > 0) {
    const k = e.rise;                              // 1 tumbado … 0 de pie
    const kk = ss(0, 1, k);
    r.tilt.rotation.x = -(Math.PI / 2 - 0.06) * kk;
    r.tilt.position.y = 0.13 * kk;
    lean = lerp(lean, 0.6, ss(0.25, 0.7, k) * (1 - ss(0.7, 1, k)));
    bodyY = lerp(bodyY, r.hipY * 0.55, ss(0.3, 0.9, k));
    lx = lerp(lx, -0.3, kk); rx = lerp(rx, 0.3, kk);
    legL.knee.rotation.x = lerp(legL.knee.rotation.x, 1.0, kk); legR.knee.rotation.x = lerp(legR.knee.rotation.x, 0.5, kk);
    legL.hip.rotation.x = lerp(legL.hip.rotation.x, -0.8, kk);
  } else {
    r.tilt.rotation.x = 0;
    r.tilt.position.y = 0;
  }

  r.body.position.y = bodyY;
  r.spine.rotation.set(lean, twist, 0);
  r.neck.rotation.set(headX, headY, headZ);
  r.jaw.rotation.x = jaw;
  armL.sh.rotation.set(lx, 0, -lz);
  armR.sh.rotation.set(rx, 0, rz);
  armL.el.rotation.x = lex;
  armR.el.rotation.x = rex;

  // El saco de ácido del escupidor late; se hincha al cargar el escupitajo
  if (r.sac) {
    const charge = e.atkT >= 0 ? ss(0, 0.5, e.atkT) * (1 - ss(0.55, 0.7, e.atkT)) : 0;
    const pulse = 1 + Math.sin(t * 4 + seed) * 0.07 + charge * 0.5;
    r.sac.scale.set(pulse, 1.25 * pulse, pulse);
  }

  setFlash(r, e.hitT, e);
}

// Parpadeo rojo al ser alcanzado; el jefe enfurecido brilla
function setFlash(r, hit, e) {
  const k = Math.max(0, hit) * 0.7;
  const en = (e.enrage ?? 0) * 0.1 * (0.8 + Math.sin(e.time * 8) * 0.2);
  for (const m of r.flash) {
    m.emissive.setRGB(k + en, k * 0.15 + en * 0.1, k * 0.1);
  }
}
