// ===== ZONA 0 · BOSQUE =====
import { createPines, createDeadTree, createBushes, createRocks, createTufts, createLog, } from '../../models/environment/nature.js';
import { createCrate, createTent, createCampfire, createSandbags, createFence, createBarrel, createBench } from '../../models/environment/props.js';
import { createCar } from '../../models/environment/car.js';
import { createGableHouse } from '../../models/environment/building.js';
import { addProp } from '../world.js';
import { heightAt, scatterBloodForest } from '../terrain.js';
import { scatterSides, rand } from '../scatter.js';

export function buildForest() {
  // Pinar denso a ambos lados (instanciado) y árboles secos
  addProp(createPines(scatterSides(170, 8.5, 46, -122, 22, () => ({ h: rand(8, 15) }))));
  addProp(createPines(scatterSides(60, 6.8, 14, -122, 22, () => ({ h: rand(6, 11) }))));
  for (const t of scatterSides(14, 6.6, 20, -115, 15)) addProp(createDeadTree(t.x, t.z, t.y, rand(0.9, 1.4)));
  addProp(createBushes(scatterSides(90, 6.4, 22, -118, 20, () => ({ s: rand(0.6, 1.4) }))));
  addProp(createRocks(scatterSides(55, 6.2, 30, -118, 20, () => ({ s: rand(0.4, 1.7) }))));
  addProp(createTufts(scatterSides(520, 4.7, 24, -118, 20, () => ({ s: rand(0.7, 1.5) }))));
  for (const t of scatterSides(6, 6.2, 9, -100, 10)) addProp(createLog(t.x, t.z, rand(0, 3), rand(3, 5)));

  // Cabaña abandonada junto al camino (cobertura)
  addProp(createGableHouse(-9.5, -28, { w: 6, d: 7, h: 2.8, rot: 0, wall: 'wood', color: 0xb09878, roofColor: 0x6a5a48, porch: true }), { solid: true });
  // Campamento con fogata
  addProp(createTent(-8.2, -45, 0.5, heightAt(-8.2, -45)));
  addProp(createTent(-10.5, -41, -0.3, heightAt(-10.5, -41)));
  addProp(createCampfire(-7.6, -41.5, 0));
  addProp(createBench(-6.8, -39.5, 1.2));
  // Coche accidentado y restos
  addProp(createCar(3, -44, 0.35), { solid: true });
  addProp(createCar(-3.2, -78, -0.5), { solid: true });
  addProp(createCrate(-2, -18, 0.3), { solid: true });
  addProp(createCrate(2.4, -62, 0.8), { solid: true });
  addProp(createCrate(2.9, -62.2, 0.4), { solid: true });
  addProp(createSandbags(-2.5, -96, 3.4, 3, 0.2), { solid: true });
  addProp(createBarrel(4.6, -30, false), { solid: true });
  addProp(createFence(6.2, -22, 12, 1));
  scatterBloodForest();
}
