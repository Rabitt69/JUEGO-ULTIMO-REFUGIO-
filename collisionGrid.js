// ===== MUNDO · COLISIÓN POR CUADRÍCULA DE LOS MAPAS GLB (fábrica y metro) =====
// Los GLB son mallas enormes (cientos de miles de triángulos): lanzar rayos contra ellos en cada fotograma
// para cada zombi sería inviable. Por eso la geometría se convirtió antes en una cuadrícula de celdas ocupadas
// (config/collisionData.js) y aquí solo se consultan celdas:
//   · pushOut()          saca un círculo (jugador o zombi) de las celdas sólidas y lo hace deslizar por la pared.
//   · isFree()           ¿cabe un círculo de ese radio en esa posición?
//   · lineClear()        ¿hay vía libre en línea recta entre dos puntos?
//   · updateFlow()/flowDirection()  campo de distancias hacia el jugador: los zombis rodean máquinas y muros
//                        en lugar de quedarse pegados a ellos.
//   · snapToWalkable()   recoloca un punto en el suelo transitable más cercano (apariciones, coleccionables).
// Sin dependencias de Three.js: solo datos y matemáticas.
import { COLLISION_DATA } from '../config/collisionData.js';

const FLOW_RADIUS = 0.4;       // holgura que se exige a la ruta de los zombis (≈ su radio)
const FLOW_LOOKAHEAD = 4;      // celdas por delante a las que apuntan (suaviza el recorrido)
const UNREACHED = 65535;
const grids = new Map();       // índice de mapa → cuadrícula decodificada (o null si ese mapa no tiene colisión)

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function decode(index) {
  if (grids.has(index)) return grids.get(index);
  const src = COLLISION_DATA[index];
  if (!src) { grids.set(index, null); return null; }
  const n = src.cols * src.rows;
  const bin = atob(src.data);
  const blocked = new Uint8Array(n);
  for (let i = 0; i < n; i++) blocked[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  const g = {
    ...src, n, blocked,
    inflated: new Map(),                 // radio → máscara de celdas donde NO cabe un círculo de ese radio
    main: null,                          // máscara de la región transitable principal
    flowDist: new Uint16Array(n).fill(UNREACHED),
    flowC: -1, flowR: -1, flowAge: 99,
    queue: new Int32Array(n),
  };
  grids.set(index, g);
  return g;
}

export const hasCollision = (index) => !!decode(index);

// Prepara de antemano las máscaras y la región principal de un mapa, para que no haya tirones al aparecer la primera oleada.
export function warmCollision(index) {
  const g = decode(index);
  if (!g) return;
  inflatedFor(g, 0.3); inflatedFor(g, FLOW_RADIUS); inflatedFor(g, 0.45);
  mainRegion(g);
  g.flowC = -1; g.flowR = -1; g.flowAge = 99;
}

const colOf = (g, x) => Math.floor((x - g.x0) / g.cell);
const rowOf = (g, z) => Math.floor((z - g.z0) / g.cell);
const inGrid = (g, c, r) => c >= 0 && r >= 0 && c < g.cols && r < g.rows;
const cellX = (g, c) => g.x0 + (c + 0.5) * g.cell;
const cellZ = (g, r) => g.z0 + (r + 0.5) * g.cell;
const outsideBounds = (g, c, r, inset = 0.3) => {
  const x = cellX(g, c), z = cellZ(g, r), b = g.bounds;
  return x < b.minX + inset || x > b.maxX - inset || z < b.minZ + inset || z > b.maxZ - inset;
};

// Máscara de celdas cuyo centro queda a menos de `radius` de una celda sólida (o fuera de los límites del mapa).
function inflatedFor(g, radius) {
  const key = Math.round(radius * 100);
  let mask = g.inflated.get(key);
  if (mask) return mask;
  mask = new Uint8Array(g.n);
  const reach = Math.ceil(radius / g.cell) + 1;
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) {
      if (outsideBounds(g, c, r, 0)) { mask[r * g.cols + c] = 1; continue; }
      if (!g.blocked[r * g.cols + c]) continue;
      const minX = g.x0 + c * g.cell, minZ = g.z0 + r * g.cell;
      for (let dr = -reach; dr <= reach; dr++) {
        const rr = r + dr; if (rr < 0 || rr >= g.rows) continue;
        for (let dc = -reach; dc <= reach; dc++) {
          const cc = c + dc; if (cc < 0 || cc >= g.cols) continue;
          const dx = cellX(g, cc) - clamp(cellX(g, cc), minX, minX + g.cell);
          const dz = cellZ(g, rr) - clamp(cellZ(g, rr), minZ, minZ + g.cell);
          if (dx * dx + dz * dz < radius * radius) mask[rr * g.cols + cc] = 1;
        }
      }
    }
  }
  g.inflated.set(key, mask);
  return mask;
}

// ---------- Colisión de un círculo contra las celdas sólidas ----------
// Mueve `p` ({x, z}) lo justo para que el círculo de radio `r` no solape ninguna celda. Devuelve true si lo movió.
export function pushOut(index, p, r) {
  const g = decode(index);
  if (!g) return false;
  let moved = false;
  for (let iter = 0; iter < 4; iter++) {
    const c0 = colOf(g, p.x - r), c1 = colOf(g, p.x + r);
    const r0 = rowOf(g, p.z - r), r1 = rowOf(g, p.z + r);
    let hit = false;
    for (let rr = Math.max(0, r0); rr <= Math.min(g.rows - 1, r1); rr++) {
      for (let cc = Math.max(0, c0); cc <= Math.min(g.cols - 1, c1); cc++) {
        if (!g.blocked[rr * g.cols + cc]) continue;
        const minX = g.x0 + cc * g.cell, maxX = minX + g.cell;
        const minZ = g.z0 + rr * g.cell, maxZ = minZ + g.cell;
        const dx = p.x - clamp(p.x, minX, maxX);
        const dz = p.z - clamp(p.z, minZ, maxZ);
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2), k = (r - d) / d;
          p.x += dx * k; p.z += dz * k;
        } else {                                   // el centro está dentro de la celda: salir por el lado más cercano
          const l = p.x - minX, rt = maxX - p.x, f = p.z - minZ, b = maxZ - p.z;
          const m = Math.min(l, rt, f, b);
          if (m === l) p.x = minX - r;
          else if (m === rt) p.x = maxX + r;
          else if (m === f) p.z = minZ - r;
          else p.z = maxZ + r;
        }
        hit = true; moved = true;
      }
    }
    if (!hit) break;
  }
  return moved;
}

// ¿Cabe un círculo de radio `r` centrado en (x, z)?
export function isFree(index, x, z, r = FLOW_RADIUS) {
  const g = decode(index);
  if (!g) return true;
  const c = colOf(g, x), row = rowOf(g, z);
  if (!inGrid(g, c, row)) return false;
  return !inflatedFor(g, r)[row * g.cols + c];
}

// ¿Hay vía libre en línea recta entre dos puntos? Se ignoran los primeros y últimos ~0,4 m: tanto el zombi como el jugador
// pueden ir pegados a una pared sin que eso cuente como obstáculo entre ambos.
export function lineClear(index, x0, z0, x1, z1, r = 0.3) {
  const g = decode(index);
  if (!g) return true;
  const mask = inflatedFor(g, r);
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const step = g.cell * 0.9;
  const n = Math.ceil(len / step);
  for (let i = 2; i < n - 2; i++) {
    const t = i / n;
    const c = colOf(g, x0 + dx * t), row = rowOf(g, z0 + dz * t);
    if (!inGrid(g, c, row) || mask[row * g.cols + c]) return false;
  }
  return true;
}

// Región transitable principal (la mayor), para no colocar nada en huecos cerrados dentro de la maquinaria.
function mainRegion(g) {
  if (g.main) return g.main;
  const free = inflatedFor(g, FLOW_RADIUS);
  const label = new Int32Array(g.n);
  let best = 0, bestId = 0, id = 0;
  const q = g.queue;
  for (let s = 0; s < g.n; s++) {
    if (free[s] || label[s]) continue;
    id++;
    let head = 0, tail = 0, size = 0;
    q[tail++] = s; label[s] = id;
    while (head < tail) {
      const cur = q[head++]; size++;
      const c = cur % g.cols, r = (cur / g.cols) | 0;
      if (c > 0 && !free[cur - 1] && !label[cur - 1]) { label[cur - 1] = id; q[tail++] = cur - 1; }
      if (c < g.cols - 1 && !free[cur + 1] && !label[cur + 1]) { label[cur + 1] = id; q[tail++] = cur + 1; }
      if (r > 0 && !free[cur - g.cols] && !label[cur - g.cols]) { label[cur - g.cols] = id; q[tail++] = cur - g.cols; }
      if (r < g.rows - 1 && !free[cur + g.cols] && !label[cur + g.cols]) { label[cur + g.cols] = id; q[tail++] = cur + g.cols; }
    }
    if (size > best) { best = size; bestId = id; }
  }
  g.main = new Uint8Array(g.n);
  for (let i = 0; i < g.n; i++) g.main[i] = label[i] === bestId ? 1 : 0;
  return g.main;
}

// Punto transitable más cercano a (x, z) donde cabe un círculo de radio `r` y se llega andando desde el resto del mapa.
export function snapToWalkable(index, x, z, r = 0.45) {
  const g = decode(index);
  if (!g) return { x, z };
  const mask = inflatedFor(g, Math.max(r, FLOW_RADIUS));
  const main = mainRegion(g);
  const c0 = clamp(colOf(g, x), 0, g.cols - 1), r0 = clamp(rowOf(g, z), 0, g.rows - 1);
  const ok = (c, rr) => inGrid(g, c, rr) && !mask[rr * g.cols + c] && main[rr * g.cols + c];
  if (ok(c0, r0)) return { x, z };
  const maxK = Math.max(g.cols, g.rows);
  for (let k = 1; k < maxK; k++) {
    let bestD = Infinity, bc = -1, br = -1;
    for (let dr = -k; dr <= k; dr++) {
      const edge = Math.abs(dr) === k;
      for (let dc = -k; dc <= k; dc += edge ? 1 : 2 * k) {
        const c = c0 + dc, rr = r0 + dr;
        if (!ok(c, rr)) continue;
        const d = (cellX(g, c) - x) ** 2 + (cellZ(g, rr) - z) ** 2;
        if (d < bestD) { bestD = d; bc = c; br = rr; }
      }
    }
    if (bc >= 0) return { x: cellX(g, bc), z: cellZ(g, br) };
  }
  return { x, z };
}

// ---------- Campo de flujo hacia el jugador ----------
// Distancia (en celdas, con movimiento en 8 direcciones) desde cada celda libre hasta la del jugador.
// Se recalcula como mucho cada 0,2 s y solo si el jugador cambió de celda.
export function updateFlow(index, tx, tz, dt) {
  const g = decode(index);
  if (!g) return;
  g.flowAge += dt;
  let c = clamp(colOf(g, tx), 0, g.cols - 1), r = clamp(rowOf(g, tz), 0, g.rows - 1);
  if (c === g.flowC && r === g.flowR) return;
  if (g.flowAge < 0.2 && g.flowC >= 0) return;
  g.flowAge = 0; g.flowC = c; g.flowR = r;

  const free = inflatedFor(g, FLOW_RADIUS);
  const dist = g.flowDist, q = g.queue, W = g.cols;
  dist.fill(UNREACHED);
  // Si el jugador está pegado a una pared, la búsqueda parte de la celda libre más próxima.
  let start = r * W + c;
  if (free[start]) {
    let found = -1;
    for (let k = 1; k <= 6 && found < 0; k++) {
      let bd = Infinity;
      for (let dr = -k; dr <= k; dr++) for (let dc = -k; dc <= k; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== k) continue;
        const cc = c + dc, rr = r + dr;
        if (!inGrid(g, cc, rr) || free[rr * W + cc]) continue;
        const d = dr * dr + dc * dc;
        if (d < bd) { bd = d; found = rr * W + cc; }
      }
    }
    if (found < 0) return;
    start = found;
  }
  let head = 0, tail = 0;
  q[tail++] = start; dist[start] = 0;
  while (head < tail) {
    const cur = q[head++];
    const cc = cur % W, rr = (cur / W) | 0, nd = dist[cur] + 1;
    for (let dr = -1; dr <= 1; dr++) {
      const r2 = rr + dr; if (r2 < 0 || r2 >= g.rows) continue;
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const c2 = cc + dc; if (c2 < 0 || c2 >= W) continue;
        const nxt = r2 * W + c2;
        if (free[nxt] || dist[nxt] !== UNREACHED) continue;
        if (dr && dc && (free[rr * W + c2] || free[r2 * W + cc])) continue;   // no cortar esquinas
        dist[nxt] = nd; q[tail++] = nxt;
      }
    }
  }
}

// Dirección unitaria (en `out`) por la que debe avanzar un zombi desde (x, z) para llegar al jugador rodeando
// los obstáculos. Devuelve false si esa posición no está conectada con el jugador (entonces va en línea recta).
export function flowDirection(index, x, z, out) {
  const g = decode(index);
  if (!g || g.flowC < 0) return false;
  const W = g.cols, dist = g.flowDist, free = inflatedFor(g, FLOW_RADIUS);
  let c = colOf(g, x), r = rowOf(g, z);
  if (!inGrid(g, c, r)) return false;
  if (dist[r * W + c] === UNREACHED) {                  // pegado a una pared: parte de la celda conectada más próxima
    let bd = Infinity, bc = -1, br = -1;
    for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++) {
      const cc = c + dc, rr = r + dr;
      if (!inGrid(g, cc, rr) || dist[rr * W + cc] === UNREACHED) continue;
      const d = dr * dr + dc * dc;
      if (d < bd) { bd = d; bc = cc; br = rr; }
    }
    if (bc < 0) return false;
    c = bc; r = br;
  }
  for (let s = 0; s < FLOW_LOOKAHEAD; s++) {
    const here = dist[r * W + c];
    if (here === 0) break;
    let bestD = here, bc = c, br = r;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const cc = c + dc, rr = r + dr;
      if (!inGrid(g, cc, rr)) continue;
      const d = dist[rr * W + cc];
      if (d >= bestD) continue;
      if (dr && dc && (free[r * W + cc] || free[rr * W + c])) continue;
      bestD = d; bc = cc; br = rr;
    }
    if (bc === c && br === r) break;
    c = bc; r = br;
  }
  const dx = cellX(g, c) - x, dz = cellZ(g, r) - z;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return false;
  out.x = dx / len; out.z = dz / len;
  return true;
}
