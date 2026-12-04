// ===== BLOQUE: UI · CRÉDITOS Y LICENCIAS =====
import { $ } from '../core/dom.js';
import { CREDITS } from '../config/credits.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function render() {
  const rows = CREDITS.models.map((m) => `<tr><td><b>${esc(m.asset)}</b><br><small>${esc(m.file)}</small></td>
    <td>${esc(m.author)}</td><td>${esc(m.license)}</td></tr>${m.note ? `<tr class="warn"><td colspan="3">${esc(m.note)}</td></tr>` : ''}`).join('');
  $('creditsBody').innerHTML = `
    <p><b>Propio:</b></p><ul>${CREDITS.own.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <p><b>Librerías:</b> ${CREDITS.libraries.map((l) => `${esc(l.name)} (${esc(l.license)})`).join(', ')}</p>
    <p><b>Modelos 3D (.glb):</b></p>
    <table><thead><tr><th>Modelo</th><th>Autor / origen</th><th>Licencia</th></tr></thead><tbody>${rows}</tbody></table>`;
}

export function openCredits() { render(); $('credits').classList.remove('hidden'); }
export function closeCredits() { $('credits').classList.add('hidden'); }
