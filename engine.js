// ===== BLOQUE: NÚCLEO · MOTOR (escena, cámara, render, luces, cielo, controles) =====
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { PLAYER } from '../config/player.js';
import { skyTexture } from './textures.js';

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x84908a);
scene.fog = new THREE.FogExp2(0x84908a, 0.012);

export const camera = new THREE.PerspectiveCamera(PLAYER.fov, innerWidth / innerHeight, 0.1, 600);
camera.position.set(PLAYER.start.x, PLAYER.eyeHeight, PLAYER.start.z);
scene.add(camera);

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

export const controls = new PointerLockControls(camera, renderer.domElement);
export const clock = new THREE.Clock();

// --- Luces ---
export const hemi = new THREE.HemisphereLight(0xb4c4cc, 0x3a3629, 1.5);
scene.add(hemi);

export const sun = new THREE.DirectionalLight(0xffe0b8, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 140 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);

// --- Cielo (domo con nubes; se tiñe según la zona y sigue a la cámara) ---
export const sky = new THREE.Mesh(
  new THREE.SphereGeometry(400, 32, 16),
  new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }),
);
sky.renderOrder = -1;
scene.add(sky);

// Interiores (fábrica, metro): sin cielo; el exterior se ve de un color liso parecido al de las paredes
export function setSkyVisible(v) { sky.visible = v; }

export function setSky(color) {
  scene.background.set(color);
  scene.fog.color.set(color);
  sky.material.color.set(color).multiplyScalar(1.25);
}

// Se llama cada fotograma: el sol y el cielo acompañan al jugador (sombras nítidas cerca de él)
export function updateEnvironment() {
  const tx = Math.round(camera.position.x), tz = Math.round(camera.position.z) - 14;
  sun.target.position.set(tx, 0, tz);
  sun.position.set(tx - 24, 42, tz + 20);
  sky.position.set(camera.position.x, 0, camera.position.z);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
