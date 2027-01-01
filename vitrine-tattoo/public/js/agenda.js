// Escolha de dia e horário. Não reserva nada: monta o pedido e abre o WhatsApp.
import { agenda, estudio, linkWhats } from './catalogo.js';

const MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const LONGO = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const CURTO = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dataDe = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const seta = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

const hoje = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const primeiroDia = () => { const d = hoje(); d.setDate(d.getDate() + agenda.antecedencia); return d; };
const ultimoDia = () => { const d = hoje(); return new Date(d.getFullYear(), d.getMonth() + agenda.meses + 1, 0); };
export const horariosDe = (d) =>
  (d < primeiroDia() || d > ultimoDia() || agenda.fechado.includes(iso(d)) ? [] : agenda.semana[d.getDay()] || []);

export function mensagemPedido({ assunto, dia, hora, nome }) {
  return `Fala, Marcos!${nome ? ` Aqui é ${nome}.` : ''} Quero agendar ${assunto}.\n\nDia: ${LONGO.format(dataDe(dia))}\nHorário: ${hora}\n\nEsse horário está livre?`;
}

export function criarAgenda({ aoAbrir, aoEnviar, nome }) {
  const caixa = document.createElement('dialog');
  caixa.id = 'agenda';
  caixa.className = 'folha';
  caixa.setAttribute('aria-labelledby', 'agenda-titulo');
  document.body.append(caixa);
  let pedido, mes, dia, hora;

  function desenhar(foco) {
    const de = primeiroDia(), ate = ultimoDia(), a = mes.getFullYear(), m = mes.getMonth();
    const vazios = new Date(a, m, 1).getDay(), total = new Date(a, m + 1, 0).getDate();
    const dias = Array.from({ length: total }, (_, i) => {
      const d = new Date(a, m, i + 1), k = iso(d);
      return `<button type="button" data-dia="${k}" aria-pressed="${k === dia}" aria-label="${LONGO.format(d)}" ${horariosDe(d).length ? '' : 'disabled'}
        ${k === iso(hoje()) ? 'aria-current="date"' : ''} ${i ? '' : `style="grid-column:${vazios + 1}"`}>${i + 1}</button>`;
    }).join('');
    const horas = dia ? horariosDe(dataDe(dia)) : [];
    const pronto = dia && hora;
    caixa.innerHTML = `<button type="button" class="fechar" aria-label="Fechar">${seta('M6 6l12 12M18 6L6 18')}</button>
      <h2 id="agenda-titulo" tabindex="-1" autofocus>Escolha dia e horário</h2>
      <p class="agenda-item">${pedido.foto ? `<img src="fotos/${esc(pedido.foto)}.webp" alt="" width="48" height="48">` : ''}<span>${esc(pedido.titulo)}</span></p>
      <div class="mes"><b aria-live="polite">${MES.format(mes)}</b><div>
        <button type="button" data-mes="-1" aria-label="Mês anterior" ${mes <= new Date(de.getFullYear(), de.getMonth(), 1) ? 'disabled' : ''}>${seta('M15 5l-7 7 7 7')}</button>
        <button type="button" data-mes="1" aria-label="Próximo mês" ${mes >= new Date(ate.getFullYear(), ate.getMonth(), 1) ? 'disabled' : ''}>${seta('M9 5l7 7-7 7')}</button></div></div>
      <div class="semana" aria-hidden="true">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}</div>
      <div class="dias">${dias}</div>
      <div class="horas">${dia ? `<p id="horas-de">Horários de ${CURTO.format(dataDe(dia))}</p><div role="group" aria-labelledby="horas-de">${horas.map((h) =>
        `<button type="button" data-hora="${h}" aria-pressed="${h === hora}">${h}</button>`).join('')}</div>` : '<p>Toque num dia para ver os horários.</p>'}</div>
      <div class="enviar">${pronto
        ? `<a class="botao" data-enviar target="_blank" rel="noopener" href="${esc(linkWhats(estudio.whatsapp, mensagemPedido({ assunto: pedido.assunto, dia, hora, nome: nome() })))}">Enviar no WhatsApp</a>`
        : `<button type="button" class="botao" disabled>${dia ? 'Escolha o horário' : 'Escolha o dia'}</button>`}
        <p class="aviso">É um pedido. Eu confirmo o horário na conversa.</p></div>`;
    if (foco) caixa.querySelector(foco)?.focus({ preventScroll: true });
  }

  caixa.addEventListener('click', (ev) => {
    const b = ev.target.closest('button,a');
    if (ev.target === caixa || b?.classList.contains('fechar')) return caixa.close();
    if (!b) return;
    const d = b.dataset;
    if (d.mes) { mes = new Date(mes.getFullYear(), mes.getMonth() + +d.mes, 1); desenhar(`[data-mes="${d.mes}"]:enabled`); }
    else if (d.dia) {
      dia = d.dia;
      if (!horariosDe(dataDe(dia)).includes(hora)) hora = null;
      desenhar(`[data-dia="${dia}"]`);
      caixa.querySelector('.enviar').scrollIntoView({ block: 'end' });
    } else if (d.hora) { hora = d.hora; desenhar(`[data-hora="${hora}"]`); }
    else if ('enviar' in d) {
      aoEnviar(pedido, `${dia}_${hora.replace(':', '')}`);
      setTimeout(() => caixa.close(), 0);
    }
  });
  // Setas do teclado andam pelos dias, como nos calendários do sistema.
  caixa.addEventListener('keydown', (ev) => {
    const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
    if (!passo || !ev.target.dataset.dia) return;
    ev.preventDefault();
    const d = dataDe(ev.target.dataset.dia);
    for (let i = 0; i < 31; i++) {
      d.setDate(d.getDate() + passo);
      const alvo = caixa.querySelector(`[data-dia="${iso(d)}"]`);
      if (!alvo) return;
      if (!alvo.disabled) return alvo.focus();
    }
  });

  return {
    get aberta() { return caixa.open; },
    // pedido: { titulo, assunto, foto, catalogo, tattoo }
    abrir(p) {
      pedido = p; dia = hora = null;
      const d = primeiroDia();
      while (!horariosDe(d).length && d < ultimoDia()) d.setDate(d.getDate() + 1);
      mes = new Date(d.getFullYear(), d.getMonth(), 1);
      desenhar();
      caixa.showModal();
      aoAbrir(p);
    },
  };
}
