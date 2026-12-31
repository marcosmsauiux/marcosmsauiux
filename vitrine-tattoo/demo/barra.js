import { montarPainel } from './painel.js';
import { api } from './api.js';

const app = document.getElementById('app'), painel = document.getElementById('painel');
let montado;
document.getElementById('demo').addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const verPainel = b.dataset.ver === 'painel';
  // Avisa o rastreio que a pessoa "saiu" da vitrine antes de abrir o painel.
  if (verPainel) dispatchEvent(new Event('pagehide'));
  app.hidden = verPainel;
  painel.hidden = !verPainel;
  for (const x of b.parentElement.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b);
  if (verPainel) montado ? montado.carregar() : montado = montarPainel(painel, api);
  scrollTo(0, 0);
});
