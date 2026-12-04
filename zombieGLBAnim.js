// ===== ANIMACIÓN DE ZOMBIS CON MODELO .GLB =====
// Equivale a zombieAnim.js pero para los modelos importados. En vez de dejar que el mixer avance solo,
// el tiempo de cada clip se calcula cada fotograma a partir del estado de la IA (así nada se desincroniza):
//   walk    avanza según la velocidad REAL del enemigo (los pies acompañan al desplazamiento)
//   idle    avanza con el tiempo
//   pose    vaivén suave de ida y vuelta (modelos sin ciclo de caminar)
//   attack  se reproduce según e.atkT (0..1), de modo que el golpe cae justo en cfg.hitAt
// Encima de los clips se añaden efectos procedurales sobre el grupo `tilt` (pivote en los pies):
// abalanzarse al atacar, retroceso al recibir un tiro, rebote y balanceo al avanzar, caída al morir
// y levantarse del suelo.
//
// Este archivo no importa Three.js: solo opera sobre el `rig` que construye zombieGLB.js.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const clampR = (v, a, b) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Peso objetivo de cada clip. Los pesos siempre suman 1, así el mixer nunca mezcla con la pose de reposo (T-pose).
export function targetWeights(r, atk, mv, down = false) {
  const A = r.actions, base = 1 - atk;
  const t = { walk: 0, idle: 0, pose: 0, attack: 0, down: 0 };
  if (down && A.down) { t.down = 1; return t; }          // tumbado / levantándose con animación propia
  if (A.attack) t.attack = atk;
  if (A.walk && A.idle) { t.walk = base * mv; t.idle = base * (1 - mv); }
  else if (A.walk) t.walk = base;
  else if (A.pose) t.pose = base;
  else if (A.idle) t.idle = base;
  return t;
}

export function animateZombieGLB(e, dt) {
  const r = e.rig, S = r.spec, A = r.actions;
  const p = e.group.position;

  // ---------- Caída con animación propia (jefe: cambio de fase y muerte) ----------
  if (e.dead && A.down) { animateDownDead(r, e, dt); return; }
  r.wasDead = false;

  // ---------- Muerte: se desploma hacia atrás con la última pose congelada ----------
  if (e.dead) {
    const k = ss(0, 1, e.dieT);
    r.tilt.rotation.set(-k * (Math.PI / 2 - 0.06), 0, 0);
    r.tilt.position.set(0, 0.13 * k, 0);
    r.tilt.scale.setScalar(1);
    setFlash(r, e, 0, true);
    return;
  }

  // ---------- Velocidad real (para sincronizar los pasos con el desplazamiento) ----------
  if (dt > 0 && Number.isFinite(r.lastX)) {
    const v = Math.hypot(p.x - r.lastX, p.z - r.lastZ) / dt;
    r.v += (Math.min(v, 9) - r.v) * Math.min(1, dt * 10);
  }
  r.lastX = p.x;
  r.lastZ = p.z;

  const lying = e.rise > 0;                                   // tumbado / levantándose
  r.mv += ((!lying && r.v > 0.25 ? 1 : 0) - r.mv) * Math.min(1, dt * 8);
  const mv = r.mv;

  // ---------- Mezcla de clips ----------
  const atk = !lying && A.attack && e.atkT >= 0 ? 1 : 0;
  const tw = targetWeights(r, atk, mv, lying);
  const a = Math.min(1, dt * (atk ? 16 : 9));
  for (const k in A) {
    r.w[k] += (tw[k] - r.w[k]) * a;
    A[k].weight = r.w[k];
  }

  // ---------- Tiempo de cada clip ----------
  if (A.walk) {
    const rate = clampR(r.v * r.G, A.idle ? 0.3 : (S.idleRate ?? 0.3), 3.6);
    r.walkT = (r.walkT + dt * rate) % r.dur.walk;
    A.walk.time = r.walkT;
  }
  if (A.idle) A.idle.time = e.time % r.dur.idle;
  if (A.pose) {
    if (!lying) r.poseT += dt * (S.poseRate ?? 0.3) * (1 + 1.6 * mv);
    const ph = r.poseT % 2, f = ph < 1 ? ph : 2 - ph;
    A.pose.time = ss(0, 1, f) * (r.dur.pose - 0.001);
  }
  if (A.attack && e.atkT >= 0) A.attack.time = clamp01(e.atkT) * (r.dur.attack - 0.001);
  if (A.down && lying) A.down.time = downRiseTime(r, e);      // tumbado y luego levantándose, según e.rise (1 → 0)

  // ---------- Efectos procedurales sobre el cuerpo entero ----------
  let pitch = 0, roll = 0, bob = 0, zOff = 0, sc = 1, charge = 0;
  const lunge = S.lunge ?? 0.3;

  if (!lying) {
    // balanceo y rebote al avanzar, según la distancia recorrida
    r.step += dt * r.v * (S.stepK ?? 2.4);
    roll = Math.sin(r.step) * (S.rock ?? 0) * mv;
    bob = Math.abs(Math.sin(r.step)) * (S.bob ?? 0) * mv;

    // ataque: se echa atrás al armar el golpe y se abalanza al darlo
    if (e.atkT >= 0) {
      const t = e.atkT;
      const raise = ss(0, 0.5, t) * (1 - ss(0.5, 0.62, t));
      const strike = ss(0.5, 0.62, t) * (1 - ss(0.72, 1, t));
      pitch += lunge * (strike - 0.5 * raise);
      zOff += lunge * 0.4 * strike;
      charge = ss(0, 0.5, t) * (1 - ss(0.55, 0.7, t));        // carga del escupitajo
    }
    // retroceso al recibir un disparo
    pitch -= 0.22 * e.hitT;
    zOff -= 0.05 * e.hitT;
    // aturdido tras embestir / inclinado hacia delante al cargar (jefe)
    const sTarget = (e.stun > 0 ? 0.28 : 0) + (e.charge > 0 ? 0.18 : 0);
    r.stunP += (sTarget - r.stunP) * Math.min(1, dt * 6);
    pitch += r.stunP;
    // rugido (el jefe aparece / se enfurece)
    if (e.roar > 0) {
      const k = Math.sin(clamp01(1 - e.roar) * Math.PI);
      pitch -= 0.3 * k;
      sc = 1 + 0.05 * k;
    }
  }

  // ---------- Tumbado → levantándose ----------
  let tiltX = 0, tiltY = 0;
  if (lying && !A.down) {
    const k = e.rise, kk = ss(0, 1, k);
    tiltX = -(Math.PI / 2 - 0.06) * kk + 0.35 * ss(0.25, 0.7, k) * (1 - ss(0.7, 1, k));
    tiltY = 0.13 * kk;
  }

  r.tilt.rotation.set(tiltX + pitch, 0, roll);
  r.tilt.position.set(0, tiltY + bob, zOff);
  r.tilt.scale.setScalar(sc);

  r.mixer.update(dt);
  setFlash(r, e, charge, false);
}

// ---------- Caída y levantarse con el clip 'down' ----------
// El clip trae la caída (0 → downHold), el tiempo tumbado y el levantarse (downRiseFrom → final).
// Tumbado se mece un poco (respiración) alrededor de la pose de downHold.
const lyingTime = (S, ph) => S.downHold + 0.12 * Math.sin(ph * 2.2);

// Muerto o en descanso entre fases: reproduce la caída una vez y se queda tumbado
function animateDownDead(r, e, dt) {
  const S = r.spec, A = r.actions;
  if (!r.wasDead) { r.wasDead = true; r.downT = 0; }
  r.downT += dt;
  const k = Math.min(1, dt * 12);
  for (const key in A) { r.w[key] += ((key === 'down' ? 1 : 0) - r.w[key]) * k; A[key].weight = r.w[key]; }
  A.down.time = r.downT < S.downHold ? r.downT : lyingTime(S, r.downT - S.downHold);
  r.tilt.rotation.set(0, 0, 0);
  r.tilt.position.set(0, 0, 0);
  r.tilt.scale.setScalar(1);
  r.mixer.update(dt);
  setFlash(r, e, 0, true);
}

// Volviendo a la pelea (e.rise baja de 1 a 0): se queda tumbado y después se levanta
function downRiseTime(r, e) {
  const S = r.spec, p = 1 - e.rise, at = S.downRiseAt ?? 0.6;
  if (p < at) return lyingTime(S, e.time);
  return S.downRiseFrom + ((p - at) / (1 - at)) * (r.dur.down - S.downRiseFrom - 0.001);
}

// Parpadeo rojo al ser alcanzado; el jefe enfurecido brilla; el escupidor late en verde y se ilumina al cargar el ácido
function setFlash(r, e, charge, dead) {
  const hit = dead ? 0 : Math.max(0, e.hitT || 0) * 0.7;
  const en = (e.enrage ?? 0) * 0.1 * (0.8 + Math.sin(e.time * 8) * 0.2);
  const gl = r.spec.glow && !dead ? 0.05 + 0.03 * Math.sin(e.time * 3 + e.seed) + charge * 0.4 : 0;
  for (const m of r.flash) m.emissive.setRGB(hit + en, hit * 0.15 + en * 0.1 + gl, hit * 0.1);
}
