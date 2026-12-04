// ===== BLOQUE: MUNDO · DISPERSIÓN ALEATORIA (árboles, rocas, hierba a ambos lados de la calle) =====
import { heightAt } from './terrain.js';

export const rand = (a, b) => a + Math.random() * (b - a);

// Genera n puntos a los dos lados de la calle: |x| entre xMin y xMax, z entre zMin y zMax.
// Devuelve [{ x, y, z }] con y = altura del terreno.
export function scatterSides(n, xMin, xMax, zMin, zMax, extra = () => ({})) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = (Math.random() > 0.5 ? 1 : -1) * rand(xMin, xMax);
    const z = rand(zMin, zMax);
    out.push({ x, z, y: heightAt(x, z), ...extra() });
  }
  return out;
}
