import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { camera } from '../core/engine.js';
import { state } from '../core/state.js';
import { addProp } from '../world/world.js';
import { snapToWalkable } from '../world/collisionGrid.js';
import { getMapGroundHeight } from '../world/zones/selectableMaps.js';

export function spawnMerchant(index, spawn) {
  state.merchant = null;
  const candidates = [[3.0,0],[-3.0,0],[3.0,1.5],[-3.0,1.5],[0,3.0]].map(([x,z])=>snapToWalkable(index,spawn.x+x,spawn.z+z));
  const p = candidates.find(q=>Math.hypot(q.x-spawn.x,q.z-spawn.z)>1.8 && q.z>=spawn.z-0.7) || candidates[0];
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({color:0x5c4330});
  const dark = new THREE.MeshStandardMaterial({color:0x252522});
  const skin = new THREE.MeshStandardMaterial({color:0xbda387});
  const part = (geo, mat, x,y,z) => {const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); g.add(m); return m;};
  part(new THREE.CylinderGeometry(.32,.45,1.05,12),cloth,0,.9,0);
  part(new THREE.SphereGeometry(.23,12,8),skin,0,1.65,0);
  part(new THREE.SphereGeometry(.30,12,8,0,Math.PI*2,0,Math.PI*.58),dark,0,1.72,0);
  for(const x of [-.36,.36]) part(new THREE.CylinderGeometry(.11,.12,.75,8),cloth,x,1.02,0);
  const fallback = [...g.children];
  const visual = new THREE.Group(); g.add(visual);
  g.userData.visual=visual;
  new GLTFLoader().load('assets/models/military_tactical_suit_lowpolygameready.glb', gltf=>{
    if(state.merchant!==g) return;
    const model=gltf.scene;
    model.traverse((o)=>{
      if (!o.isMesh) return;
      o.frustumCulled = false;     // las mallas con huesos se recortan por su caja sin animar: nunca ocultarlas por eso
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.metalness !== undefined) m.metalness = 0;
        if (m.roughness !== undefined) m.roughness = Math.max(m.roughness, 0.72);
        m.side = THREE.DoubleSide;
        m.needsUpdate = true;
      }
    });
    const clip = THREE.AnimationClip.findByName(gltf.animations, 'Idle_Animation');
    if (clip) {
      // Preserve the skeletal idle, but do not animate accessory/face morphs or bone scales.
      const stableClip = clip.clone();
      stableClip.tracks = stableClip.tracks.filter(t => !/morphTargetInfluences/.test(t.name));
      const mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(stableClip).setLoop(THREE.LoopRepeat, Infinity).play();
      mixer.update(0);
      g.userData.mixer = mixer;
    }
    model.updateMatrixWorld(true);
    // Bake the misaligned headset as a rigid accessory attached to the animated head.
    let headset, cap, head;
    model.traverse(o => {
      if (o.isBone && /Head_06$/i.test(o.name)) head = o;
      if (!o.isMesh) return;
      const names = (Array.isArray(o.material) ? o.material : [o.material]).map(m => m?.name || '').join(' ');
      if (/HeadphonesT/i.test(names)) headset = o;
      if (/GreenCap/i.test(names)) cap = o;
    });
    // El accesorio del auricular es un extra: si algo falla aquí, el mercader se muestra igualmente.
    try {
    if (headset && cap && head) {
      const capBox = new THREE.Box3().setFromObject(cap, true);
      const earBox = new THREE.Box3().setFromObject(headset, true);
      const c = capBox.getCenter(new THREE.Vector3());
      const e = earBox.getCenter(new THREE.Vector3());
      const shift = new THREE.Vector3(c.x-e.x, capBox.max.y-earBox.max.y + (capBox.max.y-capBox.min.y)*0.12, c.z-e.z);
      const geometry = headset.geometry.clone();
      const pos = geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i=0; i<pos.count; i++) {
        headset.getVertexPosition(i,v);
        headset.localToWorld(v).add(shift);
        head.worldToLocal(v);
        pos.setXYZ(i,v.x,v.y,v.z);
      }
      pos.needsUpdate=true;
      geometry.computeVertexNormals(); geometry.computeBoundingSphere(); geometry.computeBoundingBox();
      const fixed = new THREE.Mesh(geometry, headset.material);
      fixed.name='Headphones_aligned';
      head.add(fixed);
      headset.visible=false;
    }
    } catch (err) { console.warn('Mercader: auricular sin ajustar', err); }
    model.updateMatrixWorld(true);
    // `true` = medir con los huesos aplicados (la caja de la geometría sin animar no sirve en esta malla).
    let bounds=new THREE.Box3().setFromObject(model, true);
    const height=bounds.max.y-bounds.min.y;
    if(!Number.isFinite(height)||height<0.3||height>20) { console.warn('Mercader GLB: altura no válida', height); return; }
    const scale=1.85/height; model.scale.multiplyScalar(scale);
    model.updateMatrixWorld(true); bounds=new THREE.Box3().setFromObject(model, true);
    const center=bounds.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
    // Keep normalization outside the animated scene hierarchy.
    const holder = new THREE.Group();
    holder.position.copy(model.position);
    holder.scale.copy(model.scale);
    model.position.set(0,0,0);
    model.scale.setScalar(1);
    holder.add(model);
    visual.add(holder);

    for(const mesh of fallback) {g.remove(mesh); mesh.geometry.dispose();}
  },undefined,err=>console.warn('Mercader GLB:',err));
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=128;
  const ctx=canvas.getContext('2d'); ctx.fillStyle='#201c16'; ctx.fillRect(0,0,512,128); ctx.fillStyle='#f6d58a'; ctx.font='bold 56px sans-serif'; ctx.textAlign='center'; ctx.fillText('MERCADER',256,82);
  const texture=new THREE.CanvasTexture(canvas); const label=new THREE.Sprite(new THREE.SpriteMaterial({map:texture})); label.position.y=2.35; label.userData.disposeMap=texture; label.scale.set(2.3,.575,1); g.add(label);
  g.position.set(p.x,getMapGroundHeight(index,p.x,p.z),p.z); addProp(g); state.merchant=g;
}
const _m=new THREE.Vector3();
export function nearMerchant(){const m=state.merchant; if(!m) return false; _m.set(m.position.x,m.position.y+1.4,m.position.z); return camera.position.distanceToSquared(_m)<=3.2*3.2;}

export function updateMerchant(dt){
  const g=state.merchant; if(!g || !g.userData.visual) return;
  const v=g.userData.visual;
  g.userData.mixer?.update(dt);
  const near=nearMerchant();
  if(near && !g.userData.wasNear) g.userData.greet=0.85;
  g.userData.wasNear=near;
  g.userData.greet=Math.max(0,(g.userData.greet||0)-dt);
  const t=1-g.userData.greet/0.85;
  v.rotation.x=0;
  if(near) {const angle=Math.atan2(camera.position.x-g.position.x,camera.position.z-g.position.z); g.rotation.y=angle;}
}
