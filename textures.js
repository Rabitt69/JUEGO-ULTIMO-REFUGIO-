// ===== BLOQUE: NÚCLEO · TEXTURAS PROCEDURALES =====
// Todas las texturas se dibujan en un <canvas> al iniciar (no hay archivos de imagen que descargar).
// Cada una devuelve { map, bump }: color + relieve (mapa de altura en grises).
import * as THREE from 'three';

// ---------- Ruido periódico (las texturas repiten sin costuras) ----------
function hash(ix, iy, s) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, per, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per;
  const y0 = ((yi % per) + per) % per, y1 = (y0 + 1) % per;
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// nx, ny en [0,1): base = celdas en la octava 0
export function fbm(nx, ny, base = 4, oct = 4, s = 1) {
  let amp = 0.5, sum = 0, norm = 0, per = base;
  for (let o = 0; o < oct; o++) {
    sum += amp * vnoise(nx * per, ny * per, per, s + o * 17);
    norm += amp; amp *= 0.5; per *= 2;
  }
  return sum / norm;
}
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const mix = (a, b, t) => a + (b - a) * t;
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

// ---------- Utilidades de dibujo ----------
function mkCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function toTexture(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// fn(nx, ny, x, y) -> [r, g, b, altura 0..1]
function paint(size, fn) {
  const c = mkCanvas(size), ctx = c.getContext('2d');
  const b = mkCanvas(size), bctx = b.getContext('2d');
  const img = ctx.createImageData(size, size);
  const bimg = bctx.createImageData(size, size);
  const d = img.data, bd = bimg.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = fn(x / size, y / size, x, y);
      const o = (y * size + x) * 4;
      d[o] = clamp255(v[0]); d[o + 1] = clamp255(v[1]); d[o + 2] = clamp255(v[2]); d[o + 3] = 255;
      const h = clamp255((v[3] === undefined ? 0.5 : v[3]) * 255);
      bd[o] = bd[o + 1] = bd[o + 2] = h; bd[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);
  return { c, ctx, b, bctx, size };
}

const finish = (p) => ({ map: toTexture(p.c), bump: toTexture(p.b, false) });

// Grieta aleatoria dibujada en color y en relieve
function crack(p, R, x, y, steps, step = 6, w = 1.2) {
  const pts = [[x, y]];
  let a = R() * Math.PI * 2;
  for (let i = 0; i < steps; i++) {
    a += (R() - 0.5) * 1.1;
    x += Math.cos(a) * step; y += Math.sin(a) * step;
    pts.push([x, y]);
  }
  for (const [ctx, col] of [[p.ctx, 'rgba(10,10,10,0.8)'], [p.bctx, 'rgba(0,0,0,0.9)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
  }
}

// Mancha suave (se dibuja solo en color)
function stain(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------- Generadores ----------
const builders = {
  grass() {
    const R = rng(11);
    const p = paint(512, (nx, ny) => {
      const n1 = fbm(nx, ny, 4, 5, 3), n2 = fbm(nx, ny, 24, 2, 7), n3 = fbm(nx, ny, 2, 3, 9);
      let r = 52 + n1 * 40, g = 78 + n1 * 48, b = 34 + n1 * 22;
      const dry = Math.max(0, n3 - 0.52) * 3;
      r += dry * 55; g += dry * 22; b -= dry * 6;
      const dirt = Math.min(1, Math.max(0, fbm(nx, ny, 3, 3, 21) - 0.6) * 5);
      r = mix(r, 96, dirt); g = mix(g, 78, dirt); b = mix(b, 54, dirt);
      const grain = (n2 - 0.5) * 30;
      return [r + grain, g + grain, b + grain * 0.5, 0.3 + n1 * 0.5];
    });
    for (let i = 0; i < 3500; i++) {
      const x = R() * 512, y = R() * 512;
      p.ctx.strokeStyle = rgba(40 + R() * 50, 70 + R() * 70, 22 + R() * 28, 0.5);
      p.ctx.lineWidth = 1;
      p.ctx.beginPath(); p.ctx.moveTo(x, y); p.ctx.lineTo(x + (R() - 0.5) * 5, y - 3 - R() * 7); p.ctx.stroke();
    }
    return finish(p);
  },

  dirt() {
    const R = rng(5);
    const p = paint(256, (nx, ny) => {
      const n = fbm(nx, ny, 4, 5, 4), m = fbm(nx, ny, 20, 2, 8);
      const v = 0.6 + n * 0.5 + (m - 0.5) * 0.25;
      return [96 * v, 76 * v, 54 * v, 0.3 + n * 0.6];
    });
    for (let i = 0; i < 140; i++) {
      const x = R() * 256, y = R() * 256, r = 1 + R() * 3, k = 90 + R() * 70;
      p.ctx.fillStyle = rgba(k, k * 0.96, k * 0.9, 0.9);
      p.ctx.beginPath(); p.ctx.ellipse(x, y, r, r * 0.7, R() * 3, 0, 7); p.ctx.fill();
      p.bctx.fillStyle = '#e0e0e0';
      p.bctx.beginPath(); p.bctx.ellipse(x, y, r, r * 0.7, 0, 0, 7); p.bctx.fill();
    }
    return finish(p);
  },

  asphalt() {
    const R = rng(23);
    const p = paint(512, (nx, ny, x, y) => {
      const n = fbm(nx, ny, 4, 4, 5), g = hash(x, y, 3);
      const patch = fbm(nx, ny, 2, 3, 12);
      const v = 40 + n * 26 + (g - 0.5) * 22 + (patch > 0.6 ? 10 : 0);
      return [v, v + 1, v + 2, 0.4 + g * 0.2 + n * 0.2];
    });
    for (let i = 0; i < 5; i++) stain(p.ctx, R() * 512, R() * 512, 30 + R() * 50, 'rgba(8,8,10,0.45)');
    for (let i = 0; i < 6; i++) crack(p, R, R() * 512, R() * 512, 14 + (R() * 22) | 0, 7, 1 + R() * 1.4);
    // Parche de reparación
    p.ctx.fillStyle = 'rgba(20,20,22,0.55)';
    p.ctx.fillRect(R() * 300, R() * 300, 90 + R() * 60, 40 + R() * 40);
    return finish(p);
  },

  concrete() {
    const R = rng(31);
    const p = paint(256, (nx, ny, x, y) => {
      const n = fbm(nx, ny, 4, 5, 6), g = hash(x, y, 9);
      const v = 128 + n * 56 + (g - 0.5) * 18;
      return [v, v, v - 4, 0.35 + n * 0.4 + g * 0.1];
    });
    for (let i = 0; i < 3; i++) stain(p.ctx, R() * 256, R() * 256, 25 + R() * 40, 'rgba(30,34,28,0.35)');
    for (let i = 0; i < 2; i++) crack(p, R, R() * 256, R() * 256, 10 + (R() * 12) | 0, 6, 1);
    return finish(p);
  },

  sidewalk() {
    const p = paint(256, (nx, ny, x, y) => {
      const n = fbm(nx, ny, 5, 4, 14), g = hash(x, y, 4);
      const v = 150 + n * 44 + (g - 0.5) * 14;
      const joint = (x % 128 < 2 || y % 128 < 2) ? 0.55 : 1;
      return [v * joint, v * joint, (v - 4) * joint, joint < 1 ? 0.1 : 0.45 + n * 0.3];
    });
    const R = rng(8);
    for (let i = 0; i < 4; i++) stain(p.ctx, R() * 256, R() * 256, 20 + R() * 25, 'rgba(40,40,30,0.3)');
    return finish(p);
  },

  brick() {
    const R = rng(41);
    const bw = 32, bh = 16;
    const p = paint(256, (nx, ny, x, y) => {
      const row = Math.floor(y / bh);
      const off = (row % 2) * (bw / 2);
      const bx = Math.floor((x + off) / bw);
      const lx = (x + off) % bw, ly = y % bh;
      const mortar = lx < 2 || ly < 2;
      const seed = hash(bx % 8, row % 16, 77);
      const grain = hash(x, y, 5);
      if (mortar) return [150 + grain * 20, 146 + grain * 18, 138 + grain * 16, 0.12];
      const tone = 0.75 + seed * 0.5;
      const n = fbm(nx, ny, 8, 3, 19);
      return [(140 + n * 40) * tone + (grain - 0.5) * 14, (62 + n * 22) * tone + (grain - 0.5) * 10, (46 + n * 16) * tone, 0.55 + grain * 0.25];
    });
    for (let i = 0; i < 4; i++) stain(p.ctx, R() * 256, R() * 256, 30 + R() * 40, 'rgba(20,18,14,0.3)');
    return finish(p);
  },

  plaster() {
    const R = rng(51);
    const p = paint(256, (nx, ny, x, y) => {
      const n = fbm(nx, ny, 3, 5, 22), g = hash(x, y, 6);
      const v = 205 + n * 40 + (g - 0.5) * 14;
      const grime = 1 - Math.pow(ny, 2) * 0.0; // se oscurece abajo con la mancha de más abajo
      return [v * grime, v * grime, (v - 8) * grime, 0.45 + n * 0.3 + g * 0.1];
    });
    // Manchas de humedad y suciedad
    for (let i = 0; i < 6; i++) stain(p.ctx, R() * 256, R() * 256, 25 + R() * 50, 'rgba(40,36,28,0.32)');
    // Goteos verticales
    for (let i = 0; i < 18; i++) {
      const x = R() * 256, y = R() * 160;
      const g = p.ctx.createLinearGradient(0, y, 0, y + 60 + R() * 80);
      g.addColorStop(0, 'rgba(50,44,34,0.28)'); g.addColorStop(1, 'rgba(50,44,34,0)');
      p.ctx.fillStyle = g; p.ctx.fillRect(x, y, 2 + R() * 4, 120);
    }
    for (let i = 0; i < 3; i++) crack(p, R, R() * 256, R() * 256, 10 + (R() * 14) | 0, 6, 1);
    return finish(p);
  },

  siding() {
    const p = paint(256, (nx, ny, x, y) => {
      const k = y % 32;
      const n = fbm(nx, ny * 0.5, 4, 4, 28), g = hash(x, y, 2);
      let v = 200 + n * 40 + (g - 0.5) * 10;
      let h = 0.6;
      if (k < 3) { v *= 0.55; h = 0.1; }
      else if (k < 6) { v *= 0.85; h = 0.4; }
      else if (k > 28) { v *= 1.05; h = 0.9; }
      return [v, v, v - 6, h];
    });
    const R = rng(61);
    for (let i = 0; i < 7; i++) stain(p.ctx, R() * 256, R() * 256, 20 + R() * 40, 'rgba(40,40,30,0.3)');
    return finish(p);
  },

  wood() {
    const R = rng(71);
    const p = paint(256, (nx, ny, x, y) => {
      const plank = Math.floor(x / 64);
      const lx = x % 64;
      const grain = fbm(nx * 1.0 + plank * 0.37, ny * 0.05, 6, 3, 31 + plank);
      const stripe = Math.sin(lx * 0.5 + grain * 18) * 0.5 + 0.5;
      const t = 0.7 + grain * 0.5 + stripe * 0.18;
      const gap = lx < 2;
      const f = gap ? 0.25 : 1;
      return [(112 * t) * f, (82 * t) * f, (56 * t) * f, gap ? 0.0 : 0.5 + stripe * 0.3];
    });
    for (let i = 0; i < 30; i++) {
      const x = R() * 256, y = R() * 256;
      p.ctx.fillStyle = 'rgba(30,20,12,0.5)';
      p.ctx.beginPath(); p.ctx.ellipse(x, y, 1.5 + R() * 2, 4 + R() * 6, 0, 0, 7); p.ctx.fill();
    }
    return finish(p);
  },

  bark() {
    const p = paint(256, (nx, ny, x, y) => {
      const n = fbm(nx * 1.0, ny * 0.08, 10, 4, 41);
      const m = fbm(nx, ny, 5, 3, 43);
      const v = 0.35 + n * 0.8;
      return [88 * v + m * 14, 66 * v + m * 10, 46 * v + m * 6, 0.15 + n * 0.8];
    });
    return finish(p);
  },

  foliage() {
    const R = rng(81);
    const p = paint(256, (nx, ny) => {
      const n = fbm(nx, ny, 6, 4, 51);
      return [28 + n * 34, 50 + n * 52, 30 + n * 22, 0.3 + n * 0.5];
    });
    for (let i = 0; i < 1800; i++) {
      const x = R() * 256, y = R() * 256, a = R() * Math.PI, l = 5 + R() * 9;
      const k = R();
      p.ctx.strokeStyle = rgba(20 + k * 40, 50 + k * 70, 24 + k * 30, 0.7);
      p.ctx.lineWidth = 1.2;
      p.ctx.beginPath(); p.ctx.moveTo(x, y); p.ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); p.ctx.stroke();
    }
    return finish(p);
  },

  roof() {
    const R = rng(91);
    const p = paint(256, (nx, ny, x, y) => {
      const row = Math.floor(y / 16), lx = (x + (row % 2) * 16) % 32, ly = y % 16;
      const seed = hash(Math.floor((x + (row % 2) * 16) / 32), row, 90);
      const n = fbm(nx, ny, 6, 3, 61);
      let v = 70 + seed * 40 + n * 30;
      let h = 0.4 + ly / 40;
      if (lx < 1.5 || ly > 13) { v *= 0.55; h = 0.1; }
      return [v * 1.02, v * 0.96, v * 0.92, h];
    });
    for (let i = 0; i < 5; i++) stain(p.ctx, R() * 256, R() * 256, 25 + R() * 40, 'rgba(24,36,20,0.35)'); // musgo
    return finish(p);
  },

  metal() {
    const R = rng(101);
    const p = paint(256, (nx, ny, x, y) => {
      const n = fbm(nx, ny, 4, 5, 71), r = fbm(nx, ny, 8, 4, 73);
      const rust = Math.min(1, Math.max(0, r - 0.45) * 3.2);
      const base = 120 + n * 50 + (hash(x, y, 1) - 0.5) * 16;
      return [mix(base, 150 + n * 50, rust), mix(base, 78 + n * 28, rust), mix(base, 40 + n * 14, rust), 0.4 + rust * 0.4 + n * 0.1];
    });
    for (let i = 0; i < 40; i++) {
      p.ctx.strokeStyle = rgba(210, 210, 205, 0.12);
      p.ctx.lineWidth = 1;
      const x = R() * 256, y = R() * 256;
      p.ctx.beginPath(); p.ctx.moveTo(x, y); p.ctx.lineTo(x + (R() - 0.5) * 50, y + (R() - 0.5) * 8); p.ctx.stroke();
    }
    return finish(p);
  },

  // Piel de zombi (se tiñe con el color del material)
  skin() {
    const R = rng(111);
    const p = paint(256, (nx, ny) => {
      const n = fbm(nx, ny, 5, 5, 81), m = fbm(nx, ny, 12, 3, 83);
      const v = 0.78 + n * 0.4;
      // Moratones morados / amarillentos
      const bruise = Math.max(0, fbm(nx, ny, 3, 3, 85) - 0.58) * 3;
      return [215 * v - bruise * 60, 220 * v - bruise * 85, 205 * v - bruise * 30, 0.4 + m * 0.3];
    });
    // Venas
    for (let i = 0; i < 14; i++) {
      let x = R() * 256, y = R() * 256, a = R() * 6.28;
      p.ctx.strokeStyle = rgba(70, 60, 100, 0.55); p.ctx.lineWidth = 1 + R();
      p.ctx.beginPath(); p.ctx.moveTo(x, y);
      for (let k = 0; k < 9; k++) { a += (R() - 0.5) * 1.3; x += Math.cos(a) * 9; y += Math.sin(a) * 9; p.ctx.lineTo(x, y); }
      p.ctx.stroke();
    }
    // Sangre seca
    for (let i = 0; i < 10; i++) stain(p.ctx, R() * 256, R() * 256, 12 + R() * 28, 'rgba(70,10,8,0.7)');
    // Llagas
    for (let i = 0; i < 6; i++) stain(p.ctx, R() * 256, R() * 256, 6 + R() * 10, 'rgba(40,6,6,0.9)');
    return finish(p);
  },

  // Tela sucia y rota (camisas, pantalones)
  cloth() {
    const R = rng(121);
    const p = paint(256, (nx, ny, x, y) => {
      const n = fbm(nx, ny, 6, 4, 91);
      const weave = ((x % 4 < 2) ^ (y % 4 < 2)) ? 8 : -4;
      const v = 0.62 + n * 0.7;
      return [190 * v + weave, 190 * v + weave, 190 * v + weave, 0.45 + (weave > 0 ? 0.1 : 0)];
    });
    for (let i = 0; i < 8; i++) stain(p.ctx, R() * 256, R() * 256, 16 + R() * 40, 'rgba(34,26,18,0.55)');
    for (let i = 0; i < 9; i++) stain(p.ctx, R() * 256, R() * 256, 10 + R() * 26, 'rgba(90,10,8,0.8)');
    // Rotos
    for (let i = 0; i < 6; i++) {
      p.ctx.fillStyle = 'rgba(25,18,14,0.9)';
      p.ctx.beginPath(); p.ctx.ellipse(R() * 256, R() * 256, 3 + R() * 8, 2 + R() * 5, R() * 3, 0, 7); p.ctx.fill();
    }
    return finish(p);
  },
};

const cache = {};
export function getTexture(name) {
  if (!cache[name]) cache[name] = builders[name]();
  return cache[name];
}

// ---------- Texturas con transparencia / dibujadas a mano (sin relieve) ----------
const simple = {};
function simpleTex(name, w, h, draw) {
  if (!simple[name]) {
    const c = mkCanvas(w, h);
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    simple[name] = t;
  }
  return simple[name];
}

function windowBase(ctx, w, h, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
function windowFrame(ctx, w, h, mullions = true) {
  ctx.strokeStyle = '#cfcdc2'; ctx.lineWidth = w * 0.07; ctx.strokeRect(0, 0, w, h);
  if (mullions) {
    ctx.strokeStyle = '#b9b7ab'; ctx.lineWidth = w * 0.035;
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h * 0.45); ctx.lineTo(w, h * 0.45); ctx.stroke();
  }
}

export function windowTexture(kind) {
  return simpleTex('win_' + kind, 128, 160, (ctx, w, h) => {
    const R = rng(kind.length * 13 + kind.charCodeAt(0));
    if (kind === 'dark') {
      windowBase(ctx, w, h, '#2b3a42', '#0d1316');
      ctx.fillStyle = 'rgba(200,225,235,0.13)';
      ctx.beginPath(); ctx.moveTo(w * 0.1, h); ctx.lineTo(w * 0.45, 0); ctx.lineTo(w * 0.62, 0); ctx.lineTo(w * 0.27, h); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
      if (R() > 0.55) { // cristal roto
        const cx = w * (0.3 + R() * 0.4), cy = h * (0.3 + R() * 0.3);
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + R(); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 50); ctx.stroke(); }
      }
    } else if (kind === 'lit') {
      windowBase(ctx, w, h, '#f3c46a', '#a8692a');
      ctx.fillStyle = 'rgba(70,35,18,0.55)'; // cortinas
      ctx.fillRect(0, 0, w * 0.22, h); ctx.fillRect(w * 0.78, 0, w * 0.22, h);
      ctx.fillStyle = 'rgba(40,20,10,0.5)';
      ctx.beginPath(); ctx.arc(w * 0.55, h * 0.78, w * 0.13, 0, 7); ctx.fill(); // silueta
      ctx.fillRect(w * 0.45, h * 0.8, w * 0.2, h * 0.2);
    } else if (kind === 'board') {
      windowBase(ctx, w, h, '#14191b', '#090c0d');
      for (let i = 0; i < 3; i++) {
        const y = h * (0.12 + i * 0.3) + R() * 8, tilt = (R() - 0.5) * 0.18;
        ctx.save(); ctx.translate(w / 2, y + 14); ctx.rotate(tilt);
        ctx.fillStyle = rgba(95 + R() * 30, 70 + R() * 20, 46, 1); ctx.fillRect(-w * 0.62, -14, w * 1.24, 28);
        ctx.strokeStyle = 'rgba(30,20,10,0.6)'; ctx.lineWidth = 1;
        for (let g = 0; g < 5; g++) { ctx.beginPath(); ctx.moveTo(-w * 0.6, -10 + g * 5); ctx.lineTo(w * 0.6, -10 + g * 5 + (R() - 0.5) * 4); ctx.stroke(); }
        ctx.restore();
      }
      windowFrame(ctx, w, h, false);
      return;
    } else if (kind === 'shop') {
      windowBase(ctx, w, h, '#3a4a50', '#10171a');
      ctx.fillStyle = 'rgba(210,230,240,0.12)';
      ctx.beginPath(); ctx.moveTo(0, h * 0.7); ctx.lineTo(w * 0.5, 0); ctx.lineTo(w * 0.8, 0); ctx.lineTo(w * 0.1, h); ctx.fill();
      ctx.strokeStyle = '#2a2d2e'; ctx.lineWidth = w * 0.06; ctx.strokeRect(0, 0, w, h);
      return;
    }
    windowFrame(ctx, w, h, true);
  });
}

export function grassTuftTexture() {
  return simpleTex('tuft', 128, 128, (ctx, w, h) => {
    const R = rng(7);
    for (let i = 0; i < 22; i++) {
      const x0 = w * (0.3 + R() * 0.4), lean = (R() - 0.5) * w * 0.7, top = h * (0.05 + R() * 0.45);
      ctx.strokeStyle = rgba(46 + R() * 50, 84 + R() * 70, 30 + R() * 22, 1);
      ctx.lineWidth = 2 + R() * 2.5;
      ctx.beginPath(); ctx.moveTo(x0, h); ctx.quadraticCurveTo(x0 + lean * 0.3, h * 0.55, x0 + lean, top); ctx.stroke();
    }
  });
}

export function sootTexture() {
  return simpleTex('soot', 128, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, 'rgba(8,8,8,0.9)'); g.addColorStop(0.6, 'rgba(8,8,8,0.35)'); g.addColorStop(1, 'rgba(8,8,8,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(w * 0.15, h); ctx.quadraticCurveTo(w * 0.05, h * 0.4, w * 0.4, 0); ctx.lineTo(w * 0.7, 0); ctx.quadraticCurveTo(w * 0.95, h * 0.4, w * 0.85, h); ctx.fill();
  });
}

export function bloodTexture(kind = 'splat') {
  return simpleTex('blood_' + kind, 256, 256, (ctx, w, h) => {
    const R = rng(kind === 'splat' ? 3 : 4);
    if (kind === 'pool') {
      stain(ctx, w / 2, h / 2, w * 0.48, 'rgba(70,6,6,0.95)');
      stain(ctx, w * 0.42, h * 0.5, w * 0.3, 'rgba(100,10,8,0.8)');
      return;
    }
    for (let i = 0; i < 26; i++) {
      const x = w * (0.2 + R() * 0.6), y = h * (0.2 + R() * 0.6), r = 3 + R() * 18;
      ctx.fillStyle = rgba(80 + R() * 30, 6, 6, 0.85);
      ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.5 + R() * 0.5), R() * 3, 0, 7); ctx.fill();
      if (R() > 0.6) { ctx.fillRect(x - 1, y, 2, 10 + R() * 30); }
    }
  });
}

export function skyTexture() {
  return simpleTex('sky', 1024, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const ny = y / h;                  // 0 = cénit, 0.5 = horizonte, 1 = suelo
      const up = Math.max(0, 1 - ny / 0.5); // 1 en el cénit, 0 en el horizonte
      for (let x = 0; x < w; x++) {
        const nx = x / w;
        let v = 1 - up * 0.45;
        const cloud = fbm(nx, ny * 1.6, 5, 5, 201);
        v *= 1 - Math.max(0, cloud - 0.35) * 0.9 * Math.min(1, up * 2.2);
        // brillo difuso del sol tras las nubes
        const dx = Math.min(Math.abs(nx - 0.27), 1 - Math.abs(nx - 0.27)), dy = ny - 0.42;
        v += Math.max(0, 1 - Math.hypot(dx * 3.2, dy * 3.2)) * 0.28;
        const o = (y * w + x) * 4;
        const c = Math.min(255, v * 255);
        d[o] = c; d[o + 1] = c; d[o + 2] = c; d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });
}
