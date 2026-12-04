// ===== MUNDO · CARGA DE MAPAS GLB SELECCIONABLES =====
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MAP_DEFS } from '../../config/maps.js';
import { addProp } from '../world.js';

const templates = new Map();
const failedMaps = new Set();
const groundMeshes = new Map();
const groundHeightCache = new Map();
const groundRaycaster = new THREE.Raycaster();
const groundOrigin = new THREE.Vector3();
const groundDown = new THREE.Vector3(0, -1, 0);

function tuneMapMaterials(root, index) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = false;
    obj.receiveShadow = false;
    obj.frustumCulled = true;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      if (mat.metalness !== undefined) mat.metalness = 0;
      if (mat.roughness !== undefined) mat.roughness = Math.max(mat.roughness, 0.88);
      if (mat.envMapIntensity !== undefined) mat.envMapIntensity = 0.25;
      mat.side = THREE.DoubleSide;
      if (index === 2 && mat.map && mat.emissive) {
        mat.emissive.setHex(0xffffff);
        mat.emissiveMap = mat.map;
        mat.emissiveIntensity = 0.45;
      }
      mat.needsUpdate = true;
    }
  });
}

function addFactoryPatches(map) {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x544a42, roughness: 0.98, metalness: 0 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x2f2a25, roughness: 0.95, metalness: 0 });
  const pieces = [
    { geo: new THREE.BoxGeometry(0.65, 5.2, 18), pos: [-12.2, 2.55, -38] },
    { geo: new THREE.BoxGeometry(0.65, 5.2, 16), pos: [-12.2, 2.55, -72] },
    { geo: new THREE.BoxGeometry(0.65, 4.8, 12), pos: [12.2, 2.35, -84] },
    { geo: new THREE.BoxGeometry(24, 0.24, 8), pos: [0, 0.02, -100] },
    { geo: new THREE.BoxGeometry(24, 0.24, 10), pos: [0, 0.02, 7] },
  ];
  for (const p of pieces) {
    const mesh = new THREE.Mesh(p.geo, wallMat);
    mesh.position.set(...p.pos);
    addProp(mesh);
  }
  for (const x of [-11.6, 11.6]) {
    for (const z of [-18, -42, -66, -90]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.8, 0.35), beamMat);
      beam.position.set(x, 2.9, z);
      addProp(beam);
    }
  }
}

function addMetroPatches(map) {
  // Textured perimeter backing only; keep original passages free.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(256,256);
  for(let i=0;i<image.data.length;i+=4){
    const v=112+Math.floor(Math.random()*35);
    image.data[i]=v; image.data[i+1]=v; image.data[i+2]=v-3; image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(24,2);
  const makeMat = (rx, ry) => {
    const t = texture.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    return new THREE.MeshStandardMaterial({map:t, color:0xb0b0b0, roughness:1, metalness:0, emissive:0x393939, emissiveIntensity:0.55});
  };
  // El modelo del metro tiene huecos al vacío: los dos extremos (detrás del inicio y al fondo de la sala final),
  // un hueco en el techo de la sala del fondo y la parte alta de los laterales. Se cierran con hormigón del mismo tono.
  const zFront = 10.6, zBack = -111.0, top = 5.6, len = zFront - zBack, midZ = (zFront + zBack) / 2;
  const sideMat = makeMat(24, 3), endMat = makeMat(6, 3), roofMat = makeMat(6, 24);
  for (const x of [-6.65,6.65]) {                              // laterales: de la vía hasta el techo
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.25, top + 1.45, len), sideMat);
    mesh.position.set(x, (-1.2 + top + 0.25) / 2, midZ);
    addProp(mesh);
  }
  for (const z of [zFront, zBack]) {                           // cierres de los extremos
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(13.55, top + 1.55, 0.25), endMat);
    mesh.position.set(0, (-1.3 + top + 0.25) / 2, z);
    addProp(mesh);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(13.55, 0.25, len), roofMat);   // techo por encima del modelo (su punto más alto: 5,4 m)
  roof.position.set(0, top + 0.125, midZ);
  addProp(roof);

}

// La nave de la fábrica está abierta por detrás del punto de inicio (el modelo solo trae pared en el extremo del fondo).
// Se cierra con una copia de esa pared del fondo, con su misma textura y UV, colocada al otro extremo; si no se
// encuentra, se usa una pared lisa de color parecido.
function addFactoryBackWall(root, map) {
  const backZ = map.bounds.maxZ + 0.15;
  const bareName = (o) => String(o.name || '').replace(/\./g, '');
  let src = null;
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (o.isMesh && /^Plane0?14(_|$)/.test(bareName(o))) src = o; });
  let geo = null, mat = null;
  if (src) {
    const rel = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(src.matrixWorld);
    geo = src.geometry.clone().applyMatrix4(rel);
    geo.computeBoundingBox();
    const b = geo.boundingBox;
    if (b.max.z - b.min.z < 0.05) { geo.translate(0, 0, backZ / map.scale - b.min.z); mat = src.material; }
    else geo = null;
  }
  if (!geo) {
    const w = map.bounds.maxX - map.bounds.minX + 0.6;
    geo = new THREE.PlaneGeometry(w, 6.4).translate(0, 3.2, 0);
    geo.translate(0, 0, backZ / map.scale);
    geo.scale(1 / map.scale, 1 / map.scale, 1);
    mat = new THREE.MeshStandardMaterial({ color: 0x544a42, roughness: 0.98, metalness: 0, side: THREE.DoubleSide });
  }
  const wall = new THREE.Mesh(geo, mat);
  wall.name = `${map.id}_back_wall`;
  wall.castShadow = false; wall.receiveShadow = false;
  root.add(wall);
}

export async function preloadSelectableMaps(onProgress) {
  const loader = new GLTFLoader();
  const failed = [];
  await Promise.all(MAP_DEFS.filter((map) => map.kind === 'glb').map(async (map, mapIndex) => {
    const index = MAP_DEFS.indexOf(map);
    try {
      const gltf = await loader.loadAsync(map.file);
      const template = gltf.scene;
      tuneMapMaterials(template, index);
      templates.set(index, template);
      failedMaps.delete(index);
    } catch (err) {
      failedMaps.add(index);
      failed.push(index);
      console.warn(`[ÚLTIMO REFUGIO] No se pudo cargar el mapa ${map.name}.`, err);
    } finally {
      onProgress?.();
    }
  }));
  return { failed };
}

export function isSelectableMapReady(index) {
  return index === 0 || templates.has(index);
}

export function buildSelectableMap(index) {
  const map = MAP_DEFS[index];
  const template = templates.get(index);
  if (!map || map.kind !== 'glb' || !template) return false;

  if (index === 1 && map.floor) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(map.floor.width, map.floor.length).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x343331, roughness: 0.98, metalness: 0 })
    );
    floor.name = `${map.id}_ground_support`;
    floor.position.set(0, map.floor.y, map.floor.centerZ);
    floor.receiveShadow = false;
    addProp(floor);
  }

  if (index === 2) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 120).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x32363a, roughness: 1, metalness: 0 })
    );
    floor.name = `${map.id}_ground_support`;
    floor.position.set(0, map.groundY - 0.02, -49.5);
    addProp(floor);
  }

  if (map.backdrop !== undefined) {
    const b = map.bounds;
    const w = b.maxX - b.minX + 40, l = b.maxZ - b.minZ + 40;
    const under = new THREE.Mesh(
      new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: map.backdrop, fog: false })
    );
    under.name = `${map.id}_under_floor`;
    under.position.set((b.minX + b.maxX) / 2, map.groundY - (index === 2 ? 2.6 : 0.5), (b.minZ + b.maxZ) / 2);
    addProp(under);
  }

  const root = template.clone(true);
  root.name = `${map.id}_GLB_map`;
  root.rotation.y = map.rotationY;
  root.scale.setScalar(map.scale);
  root.position.set(map.position.x, map.position.y, map.position.z);
  root.userData.keepAssets = true;
  const floorNames = index === 1 ? ['Object_6', 'Object_7'] : ['Object_26', 'Object_33', 'Object_4'];
  const selectedGroundMeshes = [];
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = false;
    obj.receiveShadow = false;
    obj.frustumCulled = true;
    if (floorNames.includes(obj.name) || floorNames.includes(obj.geometry?.name)) selectedGroundMeshes.push(obj);
  });
  root.updateMatrixWorld(true);
  groundMeshes.set(index, selectedGroundMeshes);
  groundHeightCache.set(index, new Map());
  if (index === 1) addFactoryBackWall(root, map);
  addProp(root);

  // New factory uses its original geometry.
  if (index === 2) addMetroPatches(map);
  return true;
}

export function getMapGroundHeight(index, x = 0, z = 0) {
  const map = MAP_DEFS[index];
  if (!map) return 0;
  if (index === 0 || index === 1) return map.groundY;
  const meshes = groundMeshes.get(index) ?? [];
  if (!meshes.length) return map.groundY;

  const cache = groundHeightCache.get(index);
  const cellX = Math.round(x * 2), cellZ = Math.round(z * 2);
  const key = `${cellX}:${cellZ}`;
  if (cache?.has(key)) return cache.get(key);

  groundOrigin.set(cellX / 2, 100, cellZ / 2);
  groundRaycaster.set(groundOrigin, groundDown);
  groundRaycaster.near = 0;
  groundRaycaster.far = 140;
  const hits = groundRaycaster.intersectObjects(meshes, false);
  const walkable = hits.filter((hit) =>
    hit.point.y <= 0.55 && hit.face && Math.abs(hit.face.normal.y) > 0.55
  );
  const height = walkable.length ? Math.max(...walkable.map((hit) => hit.point.y)) : map.groundY;
  cache?.set(key, height);
  return height;
}

export function getMapBounds(index) {
  return MAP_DEFS[index]?.bounds ?? MAP_DEFS[0].bounds;
}

export function getMapSpawn(index) {
  return MAP_DEFS[index]?.spawn ?? MAP_DEFS[0].spawn;
}
