// ===== BLOQUE: NÚCLEO · MATERIALES COMPARTIDOS (con texturas procedurales) =====
import * as THREE from 'three';
import { getTexture, windowTexture, grassTuftTexture } from './textures.js';

// Material con textura de color + relieve. repeat: repeticiones por UV (clona la textura).
export function texMat(name, { color = 0xffffff, rough = 0.9, metal = 0, bump = 1, repeat, side, emissive } = {}) {
  const t = getTexture(name);
  let map = t.map, bm = t.bump;
  if (repeat) {
    map = map.clone(); bm = bm.clone();
    map.repeat.set(repeat, repeat); bm.repeat.set(repeat, repeat);
    map.needsUpdate = true; bm.needsUpdate = true;
  }
  return new THREE.MeshStandardMaterial({
    map, bumpMap: bm, bumpScale: bump * 1.6, color, roughness: rough, metalness: metal,
    ...(side ? { side } : {}), ...(emissive ? { emissive } : {}),
  });
}

const std = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

export const mats = {
  // Suelo y carreteras
  ground:    texMat('grass', { rough: 1 }),
  groundCity: texMat('concrete', { color: 0x8a8f86, rough: 1 }),
  road:      texMat('asphalt', { rough: 0.95 }),
  roadDirt:  texMat('dirt', { color: 0xd8c8b0, rough: 1, bump: 1.4 }),
  sidewalk:  texMat('sidewalk', { rough: 0.95 }),
  roadLine:  std(0xc9b36a, 0.8),
  roadWhite: std(0xcfcfc4, 0.8),

  // Construcción
  concrete:  texMat('concrete'),
  concreteD: texMat('concrete', { color: 0x8d8d86 }),
  wood:      texMat('wood'),
  woodDark:  texMat('wood', { color: 0x7a6552 }),
  metal:     texMat('metal', { metal: 0.55, rough: 0.55 }),
  rust:      texMat('metal', { color: 0xd89070, metal: 0.4, rough: 0.8 }),
  roof:      texMat('roof'),
  tire:      std(0x1b1b1b, 0.95),
  sand:      texMat('cloth', { color: 0xc9b88a }),
  ember:     new THREE.MeshBasicMaterial({ color: 0xff7a2a }),
  dark:      std(0x1c201e, 0.9),
  glass:     std(0x33434a, 0.25, { metalness: 0.3 }),
  winDark:   new THREE.MeshStandardMaterial({ map: windowTexture('dark'), roughness: 0.2, metalness: 0.3 }),

  // Naturaleza
  bark:      texMat('bark'),
  barkDead:  texMat('bark', { color: 0x8a847c }),
  foliage:   texMat('foliage', { rough: 1 }),
  rock:      texMat('concrete', { color: 0x777a72, bump: 2.2, rough: 1 }),
  tuft:      new THREE.MeshStandardMaterial({
    map: grassTuftTexture(), transparent: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1,
  }),
};
