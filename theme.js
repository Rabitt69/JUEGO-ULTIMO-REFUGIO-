// ===== UI · TEMAS DE INTERFAZ =====
// Cambia los colores de menú, tienda y HUD con variables CSS (css/base.css). Se guarda en localStorage.
const KEY = 'ultimoRefugioTheme_v1';
const THEMES = ['supervivencia', 'industrial', 'tactico', 'toxico'];
let cfg = { theme: 'supervivencia', hudScale: 1, vignette: true };

function load() {
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sin almacenamiento */ }
  if (!THEMES.includes(cfg.theme)) cfg.theme = 'supervivencia';
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* ignorar */ } }

function apply() {
  const root = document.documentElement;
  if (cfg.theme === 'supervivencia') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', cfg.theme);
  root.style.setProperty('--hud-scale', String(cfg.hudScale));
  const v = document.getElementById('vignette');
  if (v) v.style.display = cfg.vignette ? '' : 'none';
  document.querySelectorAll('#themeSelector [data-theme]').forEach((b) => b.classList.toggle('selected', b.dataset.theme === cfg.theme));
  const sel = document.getElementById('hudScale'); if (sel) sel.value = String(cfg.hudScale);
  const chk = document.getElementById('optVignette'); if (chk) chk.checked = cfg.vignette;
}

export function initTheme() {
  load();
  document.querySelectorAll('#themeSelector [data-theme]').forEach((b) => b.addEventListener('click', () => { cfg.theme = b.dataset.theme; save(); apply(); }));
  document.getElementById('hudScale')?.addEventListener('change', (e) => { cfg.hudScale = Number(e.target.value) || 1; save(); apply(); });
  document.getElementById('optVignette')?.addEventListener('change', (e) => { cfg.vignette = e.target.checked; save(); apply(); });
  apply();
}
