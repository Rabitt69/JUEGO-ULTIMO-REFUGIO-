// ===== MODELO · ZOMBI ARTICULADO (infectado, corredor, bruto, escupidor y jefe) =====
// Cada zombi es una jerarquía de articulaciones (cadera → rodilla, hombro → codo, cuello → cabeza → mandíbula)
// para que zombieAnim.js pueda animarlo. Los materiales se clonan por zombi (parpadeo al recibir un tiro).
import * as THREE from 'three';
import { getTexture } from '../../core/textures.js';
import { ENEMY_TYPES } from '../../config/enemies.js';

const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Geometrías y materiales compartidos ----------
const geos = {};
const cached = (k, fn) => (geos[k] ??= fn());
const cap = (r, len) => cached(`cap${r}_${len}`, () => new THREE.CapsuleGeometry(r, len, 3, 8).translate(0, -len / 2, 0));
const unitTorso = () => cached('torso', () => new THREE.CapsuleGeometry(0.5, 0.5, 5, 12));
const ball = (r, seg = 10) => cached(`ball${r}_${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(4, seg - 3)));
const unitBox = () => cached('box', () => new THREE.BoxGeometry(1, 1, 1));
const cone = (r, h, seg = 5) => cached(`cone${r}_${h}`, () => new THREE.ConeGeometry(r, h, seg));
const hairGeo = () => cached('hair', () => new THREE.SphereGeometry(0.133, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55));

const shared = {
  bone:   new THREE.MeshStandardMaterial({ color: 0xcfc6ae, roughness: 0.7 }),
  boneD:  new THREE.MeshStandardMaterial({ color: 0x8a8068, roughness: 0.8 }),
  blood:  new THREE.MeshStandardMaterial({ color: 0x4a0c0c, roughness: 0.35 }),
  flesh:  new THREE.MeshStandardMaterial({ color: 0x7a2a28, roughness: 0.45 }),
  dark:   new THREE.MeshStandardMaterial({ color: 0x0d0f0e, roughness: 0.9 }),
  shoe:   new THREE.MeshStandardMaterial({ color: 0x24201c, roughness: 0.9 }),
  teeth:  new THREE.MeshStandardMaterial({ color: 0xd8d2b4, roughness: 0.6 }),
  hair:   new THREE.MeshStandardMaterial({ color: 0x1e1a16, roughness: 1 }),
  hairG:  new THREE.MeshStandardMaterial({ color: 0x6a665c, roughness: 1 }),
  metal:  new THREE.MeshStandardMaterial({ color: 0x6a6258, roughness: 0.55, metalness: 0.6 }),
  acid:   new THREE.MeshStandardMaterial({ color: 0x8cc83a, emissive: 0x58a010, emissiveIntensity: 0.9, transparent: true, opacity: 0.9, roughness: 0.25 }),
  core:   new THREE.MeshBasicMaterial({ color: 0xff5a1a }),
  eyeY:   new THREE.MeshBasicMaterial({ color: 0xe6d36a }),
  eyeR:   new THREE.MeshBasicMaterial({ color: 0xff3a22 }),
  eyeG:   new THREE.MeshBasicMaterial({ color: 0xa8ff4a }),
};

function skinMat(color) {
  const t = getTexture('skin');
  return new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 1.5, color, roughness: 0.78 });
}
function clothMat(color) {
  const t = getTexture('cloth');
  return new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 1.2, color, roughness: 0.95 });
}

// ---------- Aspecto y estilo de movimiento de cada tipo ----------
const LOOKS = {
  common: {
    bulk: 1, tw: 0.44, th: 0.62, td: 0.26, pw: 1, arm: 1, leg: 1, head: 1,
    skin: [0x9db08c, 0xa8a890, 0x8fa395, 0xa5a584, 0x94a89a],
    shirts: [0x6a7a8a, 0x8a5a4a, 0x5a6a4a, 0xaaa090, 0x7a7a80], pants: [0x3a4252, 0x4a4036, 0x2a2e30, 0x56524a],
    eye: 'eyeY', sleeves: 0.55, hair: 0.65, wounds: 2,
    style: { k: 3.4, stride: 0.55, kneeA: 0.9, lean: 0.14, arm: 'reach', bob: 0.03 },
  },
  runner: {
    bulk: 0.78, tw: 0.36, th: 0.6, td: 0.2, pw: 0.85, arm: 1.12, leg: 1.06, head: 0.95,
    skin: [0xc4c8b4, 0xb8bca8, 0xcfc8b0], shirts: [0x6a5a50], pants: [0x4a4a52, 0x3a3c40],
    eye: 'eyeR', shirtless: true, bareLegs: true, ribs: true, hair: 0.25, wounds: 3, jawOpen: 0.5, claws: true,
    style: { k: 2.3, stride: 0.95, kneeA: 1.5, lean: 0.5, arm: 'pump', bob: 0.06 },
  },
  heavy: {
    bulk: 1.45, tw: 0.64, th: 0.7, td: 0.4, pw: 1.35, arm: 1.2, leg: 0.92, head: 0.8,
    skin: [0x8f9a82, 0x9a9484, 0x86948a], shirts: [0x5a4a3a, 0x4a4a44], pants: [0x3a3a38, 0x2e3034],
    eye: 'eyeR', sleeves: 0, shirtless: false, hair: 0.2, wounds: 3, claws: true, plate: true, bigArm: true,
    style: { k: 4.0, stride: 0.42, kneeA: 0.6, lean: 0.22, arm: 'swing', bob: 0.05 },
  },
  spitter: {
    bulk: 0.95, tw: 0.4, th: 0.6, td: 0.28, pw: 0.95, arm: 1.05, leg: 0.98, head: 1.02,
    skin: [0xb4c08a, 0xa8b878, 0xbcc494], shirts: [0x7a7a54, 0x5e6a52], pants: [0x4a4a3a, 0x3a4038],
    eye: 'eyeG', sleeves: 0.3, hair: 0.1, wounds: 2, sac: true, jawOpen: 0.25, claws: true,
    style: { k: 3.6, stride: 0.4, kneeA: 0.7, lean: 0.3, arm: 'limp', bob: 0.03 },
  },
  boss: {
    bulk: 1.5, tw: 0.62, th: 0.74, td: 0.36, pw: 1.3, arm: 1.3, leg: 1.0, head: 0.85,
    skin: [0x7a6468], shirts: [0x2e2a2a], pants: [0x2a2626],
    eye: 'eyeR', shirtless: true, ribs: true, wounds: 4, claws: true, spikes: true, horns: true, core: true, bigArm: true, jawOpen: 0.35,
    style: { k: 2.2, stride: 0.5, kneeA: 0.7, lean: 0.18, arm: 'swing', bob: 0.05 },
  },
};

// ---------- Construcción ----------
export function createZombie(type = 'common') {
  const cfg = ENEMY_TYPES[type];
  const T = LOOKS[type];
  const B = T.bulk;
  const skin = skinMat(pick(T.skin));
  const shirt = clothMat(pick(T.shirts));
  const pants = clothMat(pick(T.pants));
  const flash = [skin, shirt, pants];
  const eyeMat = shared[T.eye];

  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  };
  const sized = (geo, mat, sx, sy, sz, x, y, z, cast = false) => {
    const m = mesh(geo, mat, x, y, z, cast);
    m.scale.set(sx, sy, sz);
    return m;
  };

  const root = new THREE.Group();
  root.scale.setScalar(cfg.scale);
  const tilt = new THREE.Group();
  root.add(tilt);
  const body = new THREE.Group();
  tilt.add(body);

  // Piernas
  const L1 = 0.46 * T.leg, L2 = 0.46 * T.leg, hipY = L1 + L2 + 0.07;
  body.position.y = hipY;
  body.add(sized(unitBox(), pants, 0.34 * T.pw, 0.2, 0.22 * Math.max(1, B * 0.9), 0, 0.02, 0, true));
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.11 * T.pw, -0.02, 0);
    hip.add(mesh(cap(0.088 * B, L1), pants));
    const knee = new THREE.Group();
    knee.position.y = -L1;
    hip.add(knee);
    knee.add(mesh(cap(0.068 * B, L2), T.bareLegs ? skin : pants));
    knee.add(sized(unitBox(), T.bareLegs ? skin : shared.shoe, 0.1 * B + 0.03, 0.07, 0.26, 0, -L2 - 0.03, 0.05, false));
    body.add(hip);
    legs.push({ hip, knee });
  }
  // Jirones de tela colgando de la cintura
  if (!T.bareLegs) {
    const rag = sized(unitBox(), pants, 0.28 * T.pw, 0.26, 0.03, 0, -0.1, 0.12 * Math.max(1, B * 0.8), false);
    rag.rotation.x = -0.12;
    body.add(rag);
  }

  // Tronco
  const spine = new THREE.Group();
  spine.position.y = 0.1;
  body.add(spine);
  const torso = sized(unitTorso(), T.shirtless ? skin : shirt, T.tw, T.th / 1.5, T.td, 0, T.th / 2 - 0.03, 0, true);
  spine.add(torso);
  for (let i = 0; i < T.wounds; i++) {
    const w = sized(ball(0.06 + Math.random() * 0.03, 8), shared.blood, 1, 1, 0.3, rnd(-0.12, 0.12) * T.tw / 0.44, rnd(0.12, 0.5) * T.th / 0.62, T.td / 2 * 0.92);
    w.rotation.y = rnd(-0.4, 0.4);
    spine.add(w);
  }
  if (T.ribs) {
    spine.add(sized(unitBox(), shared.flesh, T.tw * 0.55, T.th * 0.34, 0.02, 0, T.th * 0.45, T.td / 2 + 0.003));
    for (let i = 0; i < 4; i++) {
      const rib = sized(unitBox(), shared.bone, T.tw * 0.6, 0.014, 0.03, 0, T.th * (0.32 + i * 0.09), T.td / 2 + 0.012);
      spine.add(rib);
    }
  }
  if (T.sac) {                       // Escupidor: vientre hinchado y saco de ácido en la garganta
    spine.add(sized(ball(0.17), skin, 1, 1.1, 0.9, 0, 0.18, 0.1, true));
  }

  // Cuello y cabeza
  const H = T.head;
  const neck = new THREE.Group();
  neck.position.set(0, T.th - 0.03, 0.015);
  spine.add(neck);
  neck.add(mesh(cap(0.05 * B, 0.06), skin, 0, 0.04, 0, false));
  const head = new THREE.Group();
  head.position.y = 0.03;
  neck.add(head);
  const skull = sized(ball(0.125 * H, 12), skin, 0.92, 1.08, 1.0, 0, 0.15 * H, 0.01, true);
  skull.userData.part = 'head';
  head.add(skull);
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.07 * H, 0.02);
  head.add(jaw);
  const jawMesh = sized(unitBox(), skin, 0.1 * H, 0.04 * H, 0.1 * H, 0, -0.018 * H, 0.05 * H, true);
  jawMesh.userData.part = 'head';
  jaw.add(jawMesh);
  jaw.add(sized(unitBox(), shared.teeth, 0.085 * H, 0.014 * H, 0.012, 0, 0.004, 0.098 * H));
  head.add(sized(unitBox(), shared.dark, 0.09 * H, 0.03 * H, 0.05 * H, 0, 0.068 * H, 0.085 * H));   // interior de la boca
  head.add(sized(unitBox(), shared.teeth, 0.085 * H, 0.014 * H, 0.012, 0, 0.083 * H, 0.108 * H));
  head.add(sized(unitBox(), skin, 0.03 * H, 0.05 * H, 0.04 * H, 0, 0.125 * H, 0.122 * H));            // nariz
  for (const s of [-1, 1]) {
    head.add(sized(ball(0.032 * H, 8), shared.dark, 1, 1, 0.8, s * 0.047 * H, 0.168 * H, 0.108 * H));  // cuencas
    head.add(sized(ball(0.019 * H, 8), eyeMat, 1, 1, 1, s * 0.047 * H, 0.168 * H, 0.122 * H));         // ojos brillantes
    head.add(sized(ball(0.03 * H, 6), skin, 0.5, 1, 0.8, s * 0.118 * H, 0.15 * H, 0));                 // orejas
  }
  if (Math.random() < (T.hair ?? 0)) {
    const hair = mesh(hairGeo(), Math.random() > 0.7 ? shared.hairG : shared.hair, 0, 0.15 * H, -0.015, false);
    hair.scale.setScalar(H);
    hair.rotation.x = -0.4;
    head.add(hair);
  }
  if (T.horns) {
    for (const s of [-1, 1]) {
      const horn = mesh(cone(0.035, 0.3, 6), shared.boneD, s * 0.09 * H, 0.31 * H, -0.02, false);
      horn.rotation.set(-0.35, 0, -s * 0.55);
      head.add(horn);
    }
  }

  // Brazos
  const arms = [];
  for (const s of [-1, 1]) {
    const big = T.bigArm && s === 1 ? 1.35 : 1;
    const UA = 0.3 * T.arm, FA = 0.28 * T.arm;
    const sh = new THREE.Group();
    sh.position.set(s * (T.tw / 2 + 0.015), T.th - 0.11, 0);
    spine.add(sh);
    const useSleeve = !T.shirtless && Math.random() < (T.sleeves ?? 0);
    sh.add(mesh(cap(0.052 * B * big, UA), useSleeve ? shirt : skin));
    const el = new THREE.Group();
    el.position.y = -UA;
    sh.add(el);
    const stump = !T.bigArm && T === LOOKS.common && Math.random() < 0.1;
    if (stump) {
      el.add(sized(ball(0.05), shared.flesh, 1, 1, 1, 0, 0, 0, false));
    } else {
      el.add(mesh(cap(0.043 * B * big, FA), skin));
      const hand = sized(ball(0.055 * B * big, 8), skin, 1, 1.15, 0.8, 0, -FA - 0.035, 0.01, true);
      el.add(hand);
      if (T.claws) {
        for (let i = -1; i <= 1; i++) {
          const claw = mesh(cone(0.011 * B * big, 0.1 * big, 4), shared.bone, i * 0.03 * B * big, -FA - 0.13 * big, 0.03, false);
          claw.rotation.x = 0.3;
          el.add(claw);
        }
      }
    }
    arms.push({ sh, el, big });
  }

  // --- Rasgos propios de cada tipo ---
  let sac = null;
  if (T.sac) {
    sac = sized(ball(0.13, 10), shared.acid, 1, 1.25, 1, 0, T.th - 0.04, 0.12, false);
    spine.add(sac);
  }
  if (T.plate) {                                   // Bruto: chapa metálica atornillada al hombro y pinchos
    const plate = sized(unitBox(), shared.metal, 0.38, 0.05, 0.3, -(T.tw / 2 + 0.06), T.th + 0.0, 0, true);
    plate.rotation.z = 0.3;
    spine.add(plate);
    for (let i = 0; i < 3; i++) {
      const sp = mesh(cone(0.025, 0.2, 5), shared.metal, -(T.tw / 2 + 0.1) - i * 0.07, T.th + 0.12 - i * 0.02, (i - 1) * 0.08, false);
      sp.rotation.z = 0.3;
      spine.add(sp);
    }
    spine.add(sized(unitBox(), shared.shoe, T.tw + 0.04, 0.07, T.td + 0.04, 0, 0.1, 0, false)); // cinturón
  }
  if (T.spikes) {                                  // Jefe: espinas óseas en la espalda y hombros, núcleo incandescente
    for (let i = 0; i < 5; i++) {
      const spk = mesh(cone(0.045 - i * 0.004, 0.34 - i * 0.03, 6), shared.boneD, (i % 2 ? 0.05 : -0.05), 0.12 + i * 0.12, -T.td / 2 - 0.02, true);
      spk.rotation.x = -1.1;
      spine.add(spk);
    }
    for (const s of [-1, 1]) {
      const sp = mesh(cone(0.05, 0.3, 6), shared.boneD, s * (T.tw / 2 + 0.07), T.th + 0.08, 0, true);
      sp.rotation.z = -s * 0.7;
      spine.add(sp);
    }
  }
  if (T.core) {
    spine.add(sized(ball(0.095, 10), shared.core, 1, 1, 0.45, 0, T.th * 0.45, T.td / 2 + 0.01));
  }

  // Marca para detectar impactos
  root.userData.isZombie = true;

  return {
    group: root,
    rig: {
      root, tilt, body, spine, neck, head, jaw, arms, legs, sac, hipY, flash,
      style: T.style, jawRest: T.jawOpen ?? 0.05, glow: shared.core, torsoMat: shirt,
    },
  };
}
