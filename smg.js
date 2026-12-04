// ===== MODELO · SUBFUSIL BÁSICO (procedural) =====
// Se usa mientras no haya un .glb para el subfusil. Apunta hacia -Z y tiene el techo hacia +Y
// (weaponLoader lo escala y centra igual que a los demás).
import * as THREE from 'three';

export function buildSMG() {
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b2f31, roughness: 0.5, metalness: 0.5 });
  const poly = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 0.75, metalness: 0.1 });
  const tan = new THREE.MeshStandardMaterial({ color: 0x5a5242, roughness: 0.8, metalness: 0.05 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1b3a52, roughness: 0.1, metalness: 0.2, emissive: 0x061a2a });
  const g = new THREE.Group();
  const box = (w, h, d, x, y, z, m, rx = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o;
  };
  const cyl = (r, len, x, y, z, m) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m);
    o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o;
  };
  box(0.050, 0.070, 0.300, 0, 0.000, 0.000, metal);            // caja del mecanismo
  box(0.044, 0.040, 0.140, 0, 0.000, -0.200, poly);            // guardamanos
  box(0.020, 0.012, 0.260, 0, 0.041, -0.010, metal);           // riel superior
  cyl(0.011, 0.150, 0, 0.012, -0.345, metal);                  // cañón
  cyl(0.016, 0.080, 0, 0.012, -0.395, poly);                   // freno / supresor corto
  box(0.034, 0.150, 0.048, 0, -0.105, 0.010, metal, 0.12);     // cargador
  box(0.036, 0.100, 0.042, 0, -0.085, 0.105, poly, -0.30);     // empuñadura
  box(0.030, 0.034, 0.140, 0, -0.005, 0.210, poly);            // armazón de la culata
  box(0.036, 0.075, 0.016, 0, -0.012, 0.290, tan);             // plancha de la culata
  box(0.030, 0.034, 0.050, 0, 0.065, 0.000, poly);             // base de la mira
  box(0.026, 0.030, 0.050, 0, 0.092, 0.000, glass);            // mira de punto rojo
  box(0.012, 0.012, 0.030, 0.034, 0.012, 0.050, metal);        // palanca de montar
  return g;
}

// ---------- Machete básico (procedural): hoja hacia -Z, empuñadura hacia +Z, filo hacia abajo ----------
export function buildMachete() {
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.35, metalness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1c1d, roughness: 0.8, metalness: 0.1 });
  const g = new THREE.Group();
  const box = (w, h, d, x, y, z, m, rx = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o;
  };
  box(0.012, 0.075, 0.36, 0, 0.00, -0.22, steel);            // hoja
  box(0.010, 0.060, 0.10, 0, 0.012, -0.45, steel, 0.12);     // punta (algo más ancha arriba: forma de machete)
  box(0.014, 0.012, 0.40, 0, 0.040, -0.22, steel);           // lomo
  box(0.020, 0.050, 0.020, 0, 0.00, 0.000, dark);            // guarda
  box(0.026, 0.034, 0.130, 0, -0.01, 0.075, dark);           // empuñadura
  box(0.030, 0.038, 0.012, 0, -0.01, 0.145, dark);           // remate
  return g;
}
