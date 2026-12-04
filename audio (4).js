// ===== BLOQUE: SISTEMAS · AUDIO =====
// Todo el sonido se sintetiza con Web Audio: no hay archivos de sonido, no hay licencias que revisar y
// no añade peso a la descarga. Los infectados suenan en 3D (se oye de qué lado vienen y a qué distancia).
// El carácter de cada arma y de cada infectado se ajusta en config/audio.js.
import * as THREE from 'three';
import { camera } from '../core/engine.js';
import { AUDIO, GUN_SOUNDS, VOICES } from '../config/audio.js';

let ctx = null, master, comp, dry, wet, noiseBuf;
let muted = false, voiceCount = 0, reloadBus = null;
let stepT = 0, beatT = 0, ambT = 8;
const fwd = new THREE.Vector3();
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Arranque (debe llamarse desde un gesto del usuario: el clic de INICIAR) ----------
export function initAudio() {
  if (ctx) { resumeAudio(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { ctx = new AC(); } catch { ctx = null; return; }

  master = ctx.createGain();
  master.gain.value = AUDIO.master;
  comp = ctx.createDynamicsCompressor();          // limitador: evita saturar cuando suenan muchas cosas a la vez
  comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 10; comp.attack.value = 0.002; comp.release.value = 0.18;
  comp.connect(master);
  master.connect(ctx.destination);

  dry = ctx.createGain();
  dry.connect(comp);
  const verb = ctx.createConvolver();             // reverberación de espacio abierto
  verb.buffer = impulse(2.4, 2.6);
  wet = ctx.createGain();
  const verbOut = ctx.createGain();
  verbOut.gain.value = 0.8;
  wet.connect(verb); verb.connect(verbOut); verbOut.connect(comp);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  startWind();
}

function impulse(seconds, decay) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
  }
  return buf;
}

export function resumeAudio() { if (ctx && ctx.state === 'suspended') ctx.resume(); }
export function pauseAudio() { if (ctx && ctx.state === 'running') ctx.suspend(); }
export function toggleMute() {
  muted = !muted;
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : AUDIO.master, ctx.currentTime, 0.03);
  return muted;
}
const ok = () => ctx && !muted;

// ---------- Utilidades de síntesis ----------
// Ráfaga de ruido filtrado con envolvente de ataque rápido y caída exponencial
function nz(t, { type = 'lowpass', f = 1000, f2, q = 0.8, dur = 0.1, g = 1, a = 0.002, out }) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter();
  fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + dur);
  const gn = ctx.createGain();
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(g, t + a);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
  s.connect(fl); fl.connect(gn); gn.connect(out);
  s.start(t, Math.random() * (noiseBuf.duration - 1));
  s.stop(t + a + dur + 0.05);
}

// Tono con barrido de frecuencia (golpes graves, chasquidos, campanillas)
function tn(t, { type = 'sine', f = 100, f2, dur = 0.1, g = 1, a = 0.003, out }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dur);
  const gn = ctx.createGain();
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(g, t + a);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
  o.connect(gn); gn.connect(out);
  o.start(t);
  o.stop(t + a + dur + 0.05);
}

function panner(pos) {
  const p = ctx.createPanner();
  p.panningModel = 'equalpower';
  p.distanceModel = 'inverse';
  p.refDistance = 3; p.maxDistance = 120; p.rolloffFactor = 1.1;
  if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y + 1.4; p.positionZ.value = pos.z; }
  else p.setPosition(pos.x, pos.y + 1.4, pos.z);
  return p;
}

// Entrada de mezcla de un sonido: con posición suena en 3D; rev = cantidad de reverberación
function bus({ rev = 0, pos = null, gain = 1 } = {}) {
  const out = ctx.createGain();
  out.gain.value = gain;
  let tail = out;
  if (pos) { tail = panner(pos); out.connect(tail); }
  tail.connect(dry);
  if (rev > 0) { const s = ctx.createGain(); s.gain.value = rev; tail.connect(s); s.connect(wet); }
  return out;
}

// ---------- Sonidos mecánicos ----------
const click = (t, out, { f = 2600, g = 0.5, dur = 0.03 } = {}) => {
  nz(t, { type: 'bandpass', f, q: 6, dur, g, a: 0.0008, out });
  tn(t, { type: 'square', f: f * 0.4, f2: f * 0.25, dur: dur * 0.8, g: g * 0.15, out });
};
const thunk = (t, out, { f = 140, g = 0.6, dur = 0.08 } = {}) => {
  tn(t, { f, f2: f * 0.5, dur, g, out });
  nz(t, { type: 'lowpass', f: 600, dur: dur * 0.8, g: g * 0.5, out });
};
function pumpSound(t) {
  const out = bus({ rev: 0.2, gain: 0.7 });
  click(t, out, { f: 1800, g: 0.6 }); thunk(t + 0.02, out, { f: 200, g: 0.45 });
  click(t + 0.24, out, { f: 2200, g: 0.6 }); thunk(t + 0.26, out, { f: 170, g: 0.5 });
}
function boltSound(t) {
  const out = bus({ rev: 0.25, gain: 0.7 });
  click(t, out, { f: 2000 }); click(t + 0.12, out, { f: 1500 }); thunk(t + 0.14, out, { f: 160, g: 0.4 });
  click(t + 0.32, out, { f: 2400, g: 0.6 }); thunk(t + 0.34, out, { f: 180, g: 0.5 });
}

// ---------- Armas ----------
export function sfxShot(i) {
  if (!ok()) return;
  const g = GUN_SOUNDS[i];
  const t = ctx.currentTime, k = rnd(0.94, 1.06);
  const out = bus({ rev: g.rev, gain: g.vol });
  nz(t, { type: 'highpass', f: g.crack.f * k, dur: g.crack.dur, g: g.crack.g, a: 0.001, out });
  nz(t, { type: 'bandpass', f: g.body.f * k, q: 0.7, dur: g.body.dur, g: g.body.g, out });
  tn(t, { type: 'triangle', f: g.boom.f0 * k, f2: g.boom.f1, dur: g.boom.dur, g: g.boom.g, out });
  if (g.puff) nz(t, { type: 'highpass', f: g.puff.f, dur: g.puff.dur, g: g.puff.g, out });
  if (g.echo) {                                    // eco de montaña (francotirador)
    const o2 = bus({ rev: g.rev, gain: g.vol * 0.35 });
    nz(t + g.echo, { type: 'lowpass', f: 900, dur: 0.5, g: 0.8, out: o2 });
    tn(t + g.echo, { f: 70, f2: 30, dur: 0.6, g: 0.8, out: o2 });
  }
  if (g.pump) pumpSound(t + g.pump);
  if (g.bolt) boltSound(t + g.bolt);
}

export function sfxDry() {
  if (!ok()) return;
  const out = bus({ gain: 0.6 });
  click(ctx.currentTime, out, { f: 1800, g: 0.5, dur: 0.025 });
  thunk(ctx.currentTime + 0.01, out, { f: 120, g: 0.2, dur: 0.05 });
}

export function sfxCancelReload() {
  if (reloadBus && ctx) { reloadBus.gain.setValueAtTime(0, ctx.currentTime); }
  reloadBus = null;
}

// Secuencia de recarga repartida en los `ms` que dura (cada tipo de arma suena distinto)
export function sfxReload(i, ms) {
  if (!ok()) return;
  sfxCancelReload();
  const d = ms / 1000, t = ctx.currentTime;
  const out = reloadBus = bus({ rev: 0.15, gain: 0.75 });
  const kind = GUN_SOUNDS[i].reload;
  if (kind === 'shells') {
    [0.10, 0.26, 0.42, 0.58].forEach((o) => { click(t + o * d, out, { f: 3200, g: 0.4, dur: 0.02 }); thunk(t + o * d + 0.01, out, { f: 230, g: 0.3, dur: 0.05 }); });
    click(t + 0.82 * d, out, { f: 1800, g: 0.6 }); click(t + 0.82 * d + 0.22, out, { f: 2200, g: 0.6 });
    thunk(t + 0.82 * d + 0.24, out, { f: 170, g: 0.5 });
  } else if (kind === 'bolt') {
    click(t + 0.08 * d, out, { f: 2000 }); click(t + 0.08 * d + 0.12, out, { f: 1500 });
    click(t + 0.50 * d, out, { f: 2600, g: 0.6 }); thunk(t + 0.50 * d + 0.02, out, { f: 150, g: 0.6 });
    click(t + 0.85 * d, out, { f: 2200 }); thunk(t + 0.85 * d + 0.02, out, { f: 180, g: 0.5 });
  } else {                                         // cargador: sale, entra, se monta la corredera
    click(t + 0.12 * d, out, { f: 2800, g: 0.6 }); thunk(t + 0.14 * d, out, { f: 130, g: 0.4 });
    click(t + 0.52 * d, out, { f: 3000, g: 0.7 }); thunk(t + 0.52 * d + 0.015, out, { f: 160, g: 0.7 });
    click(t + 0.88 * d, out, { f: 1700, g: 0.6 }); click(t + 0.88 * d + 0.09, out, { f: 2300, g: 0.6 });
    thunk(t + 0.88 * d + 0.1, out, { f: 190, g: 0.4 });
  }
}

export function sfxSwitch() {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ gain: 0.6 });
  nz(t, { type: 'bandpass', f: 900, q: 0.8, dur: 0.12, g: 0.25, a: 0.02, out });
  click(t + 0.12, out, { f: 1500, g: 0.45 });
  thunk(t + 0.13, out, { f: 150, g: 0.25 });
}

// Impacto de bala en un infectado
export function sfxHit({ pos, head = false, acid = false }) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ pos, rev: 0.1, gain: 0.9 });
  nz(t, { type: 'lowpass', f: 800, dur: 0.08, g: 0.7, out });
  tn(t, { f: 110, f2: 55, dur: 0.1, g: 0.6, out });
  if (head) {
    tn(t, { f: 1600, f2: 700, dur: 0.12, g: 0.28, out });
    nz(t, { type: 'highpass', f: 3000, dur: 0.04, g: 0.4, out });
  }
  if (acid) sizzle(t, out, 0.5);
}

function sizzle(t, out, g = 0.4) {
  for (let i = 0; i < 6; i++) nz(t + i * 0.07 + Math.random() * 0.04, { type: 'highpass', f: 3500 + Math.random() * 2500, dur: 0.05, g: g * (0.5 + Math.random() * 0.5), out });
}

// ---------- Infectados ----------
let distCurve = null;
function distortion() {
  if (distCurve) return distCurve;
  distCurve = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const x = (i / 255) * 2 - 1; distCurve[i] = Math.tanh(x * 6); }
  return distCurve;
}

// Voz: onda en diente de sierra (cuerdas vocales) con vibrato, pasada por dos filtros de vocal (formantes) + aliento.
// kind: idle · rise (se levanta) · short (gruñido breve) · death (cae) · roar (rugido del jefe)
export function sfxVoice(type, pos, kind = 'idle', vol = 1) {
  if (!ok() || voiceCount >= AUDIO.maxVoices) return;
  const V = VOICES[type] ?? VOICES.common;
  const long = kind === 'roar' ? 1.25 : kind === 'short' ? 0.55 : kind === 'rise' ? 0.8 : 1;
  const d = rnd(V.dur[0], V.dur[1]) * long;
  const t = ctx.currentTime;
  const out = bus({ pos, rev: 0.25, gain: V.g * vol * (kind === 'roar' ? 1.25 : 1) });
  const down = kind === 'death' ? 0.65 : 1;
  const f0 = rnd(V.f[0] * 0.9, V.f[0] * 1.1), f1 = V.f[1] * rnd(0.9, 1.1) * down;

  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0 * 0.85, t);
  o.frequency.linearRampToValueAtTime(f0, t + d * 0.25);
  o.frequency.exponentialRampToValueAtTime(f1, t + d);
  const lfo = ctx.createOscillator(), lg = ctx.createGain();       // vibrato
  lfo.frequency.value = rnd(4, 7); lg.gain.value = f0 * 0.04;
  lfo.connect(lg); lg.connect(o.frequency);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(1, t + d * 0.15);
  env.gain.setValueAtTime(1, t + d * 0.55);
  env.gain.exponentialRampToValueAtTime(0.0001, t + d);
  const fa = ctx.createBiquadFilter(), fb = ctx.createBiquadFilter();
  fa.type = fb.type = 'bandpass';
  fa.frequency.value = V.form[0] * rnd(0.92, 1.08); fa.Q.value = 4;
  fb.frequency.value = V.form[1] * rnd(0.92, 1.08); fb.Q.value = 5;
  const ga = ctx.createGain(), gb = ctx.createGain();
  ga.gain.value = 1.2; gb.gain.value = 0.7;
  o.connect(fa); o.connect(fb); fa.connect(ga); fb.connect(gb); ga.connect(env); gb.connect(env);

  let tail = env;
  if (V.gurgle) {                                   // el escupidor suena "mojado": modulación de volumen rápida
    const am = ctx.createGain(), al = ctx.createOscillator(), ag = ctx.createGain();
    am.gain.value = 0.6; al.frequency.value = rnd(14, 20); ag.gain.value = 0.4;
    al.connect(ag); ag.connect(am.gain); env.connect(am); tail = am;
    al.start(t); al.stop(t + d + 0.1);
  }
  if (V.dist) {                                     // el jefe: voz distorsionada
    const ws = ctx.createWaveShaper(), post = ctx.createGain();
    ws.curve = distortion(); post.gain.value = 0.5;
    tail.connect(ws); ws.connect(post); post.connect(out);
  } else tail.connect(out);

  nz(t, { type: 'bandpass', f: V.form[0] * 1.5, q: 0.8, dur: d, g: V.noise * 0.5, a: d * 0.2, out });   // aliento
  o.start(t); lfo.start(t);
  o.stop(t + d + 0.1); lfo.stop(t + d + 0.1);
  voiceCount++;
  setTimeout(() => { voiceCount = Math.max(0, voiceCount - 1); }, (d + 0.15) * 1000);
}

export const sfxBossRoar = (pos) => sfxVoice('boss', pos, 'roar');

export function sfxAttack(type, pos) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ pos, rev: 0.1, gain: 0.7 });
  nz(t, { type: 'bandpass', f: 500, f2: 1800, q: 1.2, dur: 0.18, g: 0.35, a: 0.05, out });   // zarpazo
  sfxVoice(type, pos, 'short', 0.9);
}

export function sfxDeath(type, pos) {
  if (!ok()) return;
  sfxVoice(type, pos, 'death', 1);
  const t = ctx.currentTime + 0.75, out = bus({ pos, rev: 0.15, gain: 0.8 });   // el cuerpo golpea el suelo
  thunk(t, out, { f: 90, g: 0.8, dur: 0.15 });
  nz(t, { type: 'lowpass', f: 400, dur: 0.15, g: 0.5, out });
}

export function sfxSpit(pos) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ pos, rev: 0.2, gain: 0.8 });
  tn(t, { f: 420, f2: 150, dur: 0.18, g: 0.6, out });
  nz(t, { type: 'bandpass', f: 1200, q: 2, dur: 0.2, g: 0.5, out });
}

export function sfxAcid(pos) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ pos, rev: 0.15, gain: 0.8 });
  nz(t, { type: 'lowpass', f: 900, dur: 0.12, g: 0.6, out });
  sizzle(t, out, 0.5);
}

// ---------- Jugador ----------
export function sfxHurt(health = 100) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.1, gain: 0.9 });
  tn(t, { f: 120, f2: 50, dur: 0.16, g: 0.9, out });
  nz(t, { type: 'lowpass', f: 500, dur: 0.12, g: 0.6, out });
  tn(t + 0.02, { type: 'sawtooth', f: 190, f2: 120, dur: 0.16, g: 0.12 + (health < 40 ? 0.1 : 0), out });
}

// ---------- Avisos de partida ----------
export function sfxWaveStart(boss = false) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.7, gain: boss ? 0.9 : 0.6 });
  const dur = boss ? 2.6 : 1.5;
  const notes = boss ? [41.2, 58.3, 61.7] : [55, 82.4];            // el jefe suena disonante (tritono)
  for (const f of notes) {
    const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), gn = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = f;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(150, t); fl.frequency.linearRampToValueAtTime(520, t + dur * 0.5); fl.frequency.linearRampToValueAtTime(120, t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.35, t + dur * 0.4); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(gn); gn.connect(out);
    o.start(t); o.stop(t + dur + 0.1);
  }
}

export function sfxWaveClear() {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.6, gain: 0.55 });
  [392, 494, 587].forEach((f, i) => tn(t + i * 0.16, { type: 'triangle', f, dur: 0.9, g: 0.35, out }));
}

export function sfxUnlock() {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.3, gain: 0.6 });
  click(t, out, { f: 2400, g: 0.5 }); click(t + 0.1, out, { f: 3000, g: 0.5 });
  [660, 880].forEach((f, i) => tn(t + 0.2 + i * 0.1, { type: 'triangle', f, dur: 0.5, g: 0.3, out }));
}

export function sfxGameOver(win) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.8, gain: 0.7 });
  if (win) {
    [261.6, 329.6, 392, 523.3].forEach((f, i) => tn(t + i * 0.25, { type: 'triangle', f, dur: 2.2, g: 0.3, out }));
  } else {
    const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), gn = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 3);
    fl.type = 'lowpass'; fl.frequency.value = 300;
    gn.gain.setValueAtTime(0.5, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    o.connect(fl); fl.connect(gn); gn.connect(out);
    o.start(t); o.stop(t + 3.3);
  }
}

// ---------- Ambiente ----------
function startWind() {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  const fl = ctx.createBiquadFilter();
  fl.type = 'bandpass'; fl.frequency.value = 380; fl.Q.value = 0.5;
  const gn = ctx.createGain();
  gn.gain.value = 0.05;
  const lfo = ctx.createOscillator(), lg = ctx.createGain();       // el viento sube y baja lentamente
  lfo.frequency.value = 0.12; lg.gain.value = 0.03;
  lfo.connect(lg); lg.connect(gn.gain);
  s.connect(fl); fl.connect(gn); gn.connect(dry);
  s.start(); lfo.start();
}

// Cada fotograma: oyente 3D, pasos, latido con poca vida y gruñidos lejanos de ambiente.
// info = { moving, running, health }
export function updateAudio(dt, info) {
  if (!ctx) return;
  const L = ctx.listener;
  camera.getWorldDirection(fwd);
  if (L.positionX) {
    L.positionX.value = camera.position.x; L.positionY.value = camera.position.y; L.positionZ.value = camera.position.z;
    L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z;
    L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
  } else {
    L.setPosition(camera.position.x, camera.position.y, camera.position.z);
    L.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0);
  }
  if (!ok()) return;

  // Pasos
  if (info.moving) {
    stepT -= dt;
    if (stepT <= 0) {
      stepT = info.running ? AUDIO.footstep.run : AUDIO.footstep.walk;
      const t = ctx.currentTime, out = bus({ gain: AUDIO.footstep.gain * (info.running ? 1.3 : 1) });
      nz(t, { type: 'lowpass', f: rnd(380, 560), dur: 0.07, g: 0.8, out });
      tn(t, { f: rnd(65, 85), f2: 45, dur: 0.07, g: 0.7, out });
    }
  } else stepT = 0;

  // Latido cuando queda poca vida
  if (info.health <= 30) {
    beatT -= dt;
    if (beatT <= 0) {
      beatT = 0.85;
      const t = ctx.currentTime, out = bus({ gain: 0.7 });
      tn(t, { f: 58, f2: 38, dur: 0.14, g: 0.9, out });
      tn(t + 0.2, { f: 52, f2: 36, dur: 0.12, g: 0.6, out });
    }
  } else beatT = 0;

  // Gruñidos lejanos entre oleadas y durante ellas
  ambT -= dt;
  if (ambT <= 0) {
    ambT = rnd(10, 22);
    const a = rnd(0, Math.PI * 2), r = rnd(55, 90);
    sfxVoice('common', { x: camera.position.x + Math.cos(a) * r, y: 0, z: camera.position.z + Math.sin(a) * r }, 'idle', 0.45);
  }
}

// ---------- Tienda ----------
export function sfxBuy() {                          // caja registradora: dos monedas y una campanilla
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.2, gain: 0.55 });
  [2093, 2637].forEach((f, i) => tn(t + i * 0.07, { type: 'triangle', f, dur: 0.28, g: 0.3, out }));
  nz(t, { type: 'bandpass', f: 5200, q: 4, dur: 0.12, g: 0.25, out });
  tn(t + 0.16, { type: 'sine', f: 3136, dur: 0.4, g: 0.18, out });
}
export function sfxDenied() {                       // zumbido corto grave
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ gain: 0.5 });
  tn(t, { type: 'square', f: 150, f2: 110, dur: 0.12, g: 0.25, out });
  tn(t + 0.1, { type: 'square', f: 130, f2: 90, dur: 0.14, g: 0.25, out });
}
export function sfxShopToggle(open) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ gain: 0.5 });
  click(t, out, { f: open ? 1800 : 1400, g: 0.5 });
  thunk(t + 0.02, out, { f: open ? 180 : 130, g: 0.35 });
}

// ---------- Movimiento y niveles ----------
export function sfxJump() {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ gain: 0.45 });
  nz(t, { type: 'bandpass', f: 500, f2: 1100, q: 0.9, dur: 0.14, g: 0.3, a: 0.03, out });   // roce de ropa
  tn(t, { f: 160, f2: 110, dur: 0.08, g: 0.2, out });
}
export function sfxLand(impact = 5) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ gain: 0.5 }), k = Math.min(1, impact / 9);
  tn(t, { f: 95, f2: 45, dur: 0.12, g: 0.7 * k + 0.15, out });
  nz(t, { type: 'lowpass', f: 520, dur: 0.1, g: 0.5 * k + 0.1, out });
}
export function sfxExit() {                         // al entrar en el punto verde: acorde ascendente
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.7, gain: 0.55 });
  [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => tn(t + i * 0.11, { type: 'triangle', f, dur: 1.2, g: 0.28, out }));
}

// ---------- Cuerpo a cuerpo ----------
// Silbido del tajo; si alcanza a alguien se suma el corte en la carne (el impacto lo pone sfxHit)
export function sfxMelee(hit = false) {
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.1, gain: 0.8 });
  nz(t, { type: 'bandpass', f: 400, f2: 2400, q: 1.1, dur: 0.18, g: 0.55, a: 0.06, out });
  nz(t + 0.03, { type: 'highpass', f: 3000, dur: 0.1, g: 0.18, a: 0.03, out });
  if (hit) { nz(t + 0.1, { type: 'highpass', f: 2200, dur: 0.06, g: 0.5, out }); thunk(t + 0.1, out, { f: 120, g: 0.5, dur: 0.1 }); }
}

// ---------- Coleccionables ----------
export function sfxPing(k = 0.5) {                   // pitido suave que se hace más agudo y fuerte al acercarse
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.5, gain: 0.12 + 0.3 * k });
  tn(t, { type: 'sine', f: 1318 + 600 * k, dur: 0.28, g: 0.5, out });
  tn(t + 0.02, { type: 'sine', f: 1976 + 800 * k, dur: 0.2, g: 0.2, out });
}
export function sfxCollect() {                       // destello: arpegio agudo ascendente
  if (!ok()) return;
  const t = ctx.currentTime, out = bus({ rev: 0.6, gain: 0.6 });
  [784, 988, 1175, 1568, 1976].forEach((f, i) => tn(t + i * 0.07, { type: 'triangle', f, dur: 0.6, g: 0.3, out }));
  nz(t, { type: 'highpass', f: 5000, dur: 0.3, g: 0.15, out });
}
