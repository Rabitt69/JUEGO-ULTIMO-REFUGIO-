// ===== BLOQUE: MODELOS · PRIMITIVAS =====
// Helpers para construir modelos procedurales. Devuelven la malla SIN añadirla a la escena.
import * as THREE from 'three';

// Escala las UV de una caja para que la textura se repita cada `tile` metros (sin estirarse).
function scaleBoxUV(geo, sx, sy, sz, tile) {
  const uv = geo.attributes.uv;
  const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]]; // +x -x +y -y +z -z
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / tile, (uv.getY(i) * dims[f][1]) / tile);
    }
  }
  uv.needsUpdate = true;
}

export function box(x, y, z, sx, sy, sz, mat, cast = true, tile = 0) {
  const geo = new THREE.BoxGeometry(sx, sy, sz);
  if (tile > 0) scaleBoxUV(geo, sx, sy, sz, tile);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function cylinder(x, y, z, r1, r2, h, mat, segments = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, segments), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function cone(x, y, z, r, h, mat, segments = 8) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, segments), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

export function sphere(x, y, z, r, mat, sx = 1, sy = 1, sz = 1, segments = 10) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, segments, Math.max(4, segments - 2)), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Muchas copias de una misma geometría en una sola llamada de dibujo.
// list: [{ x, y, z, sx, sy, sz | s, rx, ry, rz, color }]
export function makeInstances(geo, mat, list, { cast = true } = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  mesh.count = list.length;
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  const colored = list.some((it) => it.color !== undefined);
  list.forEach((it, i) => {
    d.position.set(it.x, it.y, it.z);
    d.rotation.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
    d.scale.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
    if (colored) mesh.setColorAt(i, c.set(it.color ?? 0xffffff));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
