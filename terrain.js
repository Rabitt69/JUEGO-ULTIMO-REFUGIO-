// ===== BLOQUE: MUNDO · TERRENO (colinas, carretera, aceras, marcas y manchas) =====
import * as THREE from 'three';
import { mats } from '../core/materials.js';
import { bloodTexture } from '../core/textures.js';
import { box } from '../models/primitives.js';
import { addProp } from './world.js';

let hillAmp = 1;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Altura del terreno: plano en la carretera y colinas a los lados
export function heightAt(x, z) {
  const w = smooth(8, 26, Math.abs(x));
  if (w <= 0 || hillAmp <= 0) return 0;
  const n = Math.sin(x * 0.11 + z * 0.07) * 1.2 + Math.sin(z * 0.045 + x * 0.03) * 1.8 + Math.sin(x * 0.23 - z * 0.19) * 0.5;
  return w * hillAmp * Math.max(0, 3.2 + n) * 0.9;
}

const Z_CENTER = -45;

// zone: { ground: 'grass'|'city', road: 'dirt'|'asphalt', hill, sidewalks }
export function buildTerrain(zone) {
  hillAmp = zone.hill;
  const W = 260, L = 290, tile = 8;
  const geo = new THREE.PlaneGeometry(W, L, 104, 116).rotateX(-Math.PI / 2).translate(0, 0, Z_CENTER);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    uv.setXY(i, uv.getX(i) * W / tile, uv.getY(i) * L / tile);
  }
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, zone.ground === 'city' ? mats.groundCity : mats.ground);
  ground.receiveShadow = true;
  addProp(ground);

  // Carretera
  const roadMat = zone.road === 'dirt' ? mats.roadDirt : mats.road;
  addProp(box(0, 0.02, Z_CENTER, 9, 0.05, 150, roadMat, false, zone.road === 'dirt' ? 4 : 6));

  if (zone.road === 'asphalt') {
    for (let z = -110; z < 20; z += 8) addProp(box(0, 0.052, z, 0.14, 0.01, 3.6, mats.roadLine, false));
    for (const s of [-1, 1]) addProp(box(s * 4.2, 0.052, Z_CENTER, 0.12, 0.01, 150, mats.roadWhite, false));
  }
  if (zone.sidewalks) {
    for (const s of [-1, 1]) {
      addProp(box(s * 6.4, 0.08, Z_CENTER, 3.4, 0.16, 150, mats.sidewalk, false, 3));
      addProp(box(s * 4.62, 0.07, Z_CENTER, 0.2, 0.14, 150, mats.concrete, false, 1));  // bordillo
    }
  }
}

// Manchas de sangre sobre la carretera
const decalMats = {};
function decalMat(kind) {
  return (decalMats[kind] ??= new THREE.MeshStandardMaterial({
    map: bloodTexture(kind), transparent: true, depthWrite: false, roughness: 0.35,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
}
export function addDecal(x, z, size, kind = 'splat', y = 0.06) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), decalMat(kind));
  m.rotation.set(-Math.PI / 2, 0, Math.random() * 6.28);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return addProp(m);
}
export function scatterBlood(n, xRange = 4) {
  for (let i = 0; i < n; i++) {
    addDecal((Math.random() - 0.5) * 2 * xRange, 10 - Math.random() * 120, 1.4 + Math.random() * 2.4, Math.random() > 0.5 ? 'splat' : 'pool');
  }
}

// Salpicaduras en el sendero del bosque
export function scatterBloodForest() { scatterBlood(10, 2.2); }
