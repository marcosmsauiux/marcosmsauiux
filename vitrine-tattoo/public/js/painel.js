import { estudio, catalogos, tattoos, duvidas, achar, nomeTattoo, linkWhats } from './catalogo.js';
import { analisar, resumir } from './interesse.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const tempo = (ms) => {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, '0')}s` : `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}min`;
};
const fuso = { timeZone: 'America/Sao_Paulo' };
const hora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', ...fuso });
const dia = (d) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', ...fuso });
const fone = (w) => w.replace(/^55(\d\d)(\d{5})(\d{4})$/, '($1) $2-$3');
const nomeT = (id) => { const t = achar(tattoos, id); return t ? nomeTattoo(t) : id; };
const nomeC = (id) => achar(catalogos, id)?.nome || id;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const STATUS = { novo: 'Novo', chamado: 'Já chamei', agendou: 'Agendou', sem_interesse: 'Sem interesse' };

// '2027-01-05_1400' vira '05/01 às 14:00'
export const lerHorario = (v) => v.replace(/^\d{4}-(\d\d)-(\d\d)_(\d\d)(\d\d)$/, '$2/$1 às $3:$4');

export function mensagem(lead, a, desconto, prazoDias, agora = new Date()) {
  const primeiro = lead.nome.trim().split(/\s+/)[0];
  const peca = a.pecas.find((p) => p.whats || p.agenda);
  const cat = a.catalogos[0];
  // Só cita o que a pessoa fez de propósito (abrir a agenda, pedir). Tempo de tela não entra na mensagem.
  const gancho = peca ? `Você se interessou pela tattoo ${nomeT(peca.id)} na minha página.`
    : cat ? `Você viu o meu ${nomeC(cat.id)}.` : 'Você passou pela minha página.';
  const oferta = desconto > 0
    ? `Consigo ${desconto}% de desconto para você, fechando até ${dia(+agora + prazoDias * 864e5)}.`
    : 'Posso montar uma ideia com você e passar o valor.';
  const fim = a.horario ? `Você pediu ${lerHorario(a.horario)}. Esse horário ainda serve para você?` : 'Quer que eu veja um horário para você?';
  return `Oi, ${primeiro}! Aqui é o ${estudio.nome}, tatuador em ${estudio.cidade}.\n\n${gancho} ${oferta}\n\n${fim}\n\nSe não quiser mais receber mensagens, é só me avisar.`;
}

const SECAO = { portfolio: 'Portfólio', depoimentos: 'Depoimentos', catalogos: 'Catálogos', duvidas: 'Dúvidas', regras: 'Regras do catálogo' };
const PASSO = {
  inicio: () => 'Viu a página inicial',
  secao: (e) => `Chegou em ${SECAO[e.valor] || e.valor}`,
  duvida: (e) => `Perguntou: ${achar(duvidas, e.valor)?.pergunta || e.valor}`,
  catalogo: (e) => `Abriu o ${nomeC(e.catalogo)}`,
  tattoo: (e) => `Olhou ${nomeT(e.tattoo)}`,
  privacidade: () => 'Leu a página de privacidade',
  agenda: (e) => `Abriu a agenda${e.tattoo ? ` para ${nomeT(e.tattoo)}` : ''}`,
  horario: (e) => `Pediu ${lerHorario(e.valor)}`,
  whatsapp: (e) => `Tocou no WhatsApp${e.tattoo ? ` em ${nomeT(e.tattoo)}` : e.catalogo ? ` no ${nomeC(e.catalogo)}` : ''}`,
  instagram: () => 'Foi para o Instagram',
};

export function montarPainel(el, api) {
  let dias = 30, filtro = 'chamar', dados = null, todas = false;
  const abertos = new Set();

  function login(erro = '') {
    el.innerHTML = `<main class="entrada"><h1>Painel de interesses</h1><form id="login">
      <label class="campo">Senha<input id="senha" type="password" autocomplete="current-password" required></label>
      <p class="erro" role="alert">${esc(erro)}</p><button class="botao">Entrar</button></form></main>`;
    el.querySelector('form').onsubmit = async (ev) => {
      ev.preventDefault();
      try { await api.login(el.querySelector('#senha').value); carregar(); } catch (e) { login(e.message); }
    };
  }
  async function carregar() {
    try {
      const r = await api.painel(dias);
      for (const l of r.leads) l.analise = analisar(l);
      r.leads.sort((a, b) => b.analise.pontos - a.analise.pontos);
      dados = r;
      desenhar();
    } catch (e) {
      if (e.status === 401) return login();
      el.innerHTML = `<main class="entrada"><p class="erro" role="alert">${esc(e.message)}</p><button class="botao" id="denovo">Tentar de novo</button></main>`;
      el.querySelector('#denovo').onclick = carregar;
    }
  }

  const pessoa = (q) => `<li><button data-ficha="${q.lead.id}"><span><b>${esc(q.lead.nome)}</b><small>${fone(q.lead.whatsapp)}</small></span>
    <span class="fez">${tempo(q.ms)}${q.whats ? '<small>foi para o WhatsApp</small>' : q.agenda ? '<small>abriu a agenda</small>' : ''}</span>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></li>`;
  // Cada linha abre a lista de quem está por trás do número.
  const barras = (grupo, linhas, medida) => {
    const max = Math.max(1, ...linhas.map((x) => x[medida]));
    return linhas.map((x) => {
      const chave = `${grupo}-${x.id || x.nome}`;
      const barra = `<span class="rotulo"><span>${esc(x.nome)}</span><b>${medida === 'ms' ? tempo(x.ms) : x.total}</b></span><u style="width:${x[medida] / max * 100}%"></u>`;
      if (!x.quem.length) return `<div class="linha">${barra}${x.nome === 'Abriram a página' ? '<small>Visitas antes do cadastro, sem nome</small>' : ''}</div>`;
      return `<details class="linha" data-chave="${esc(chave)}" ${abertos.has(chave) ? 'open' : ''}><summary>${barra}<small class="ver">${medida === 'ms' ? plural(x.quem.length, 'pessoa', 'pessoas') : 'Ver quem'}</small></summary>
        <ul class="gente">${x.quem.map(pessoa).join('')}</ul></details>`;
    }).join('') || '<p>Sem visitas ainda.</p>';
  };
  const paraChamar = (l) => l.status === 'novo' && l.analise.pontos >= 25 && (l.aceita_ofertas || l.analise.whats > 0);
  const filtros = {
    chamar: ['Para chamar', paraChamar],
    todos: ['Todos', () => true],
    chamado: ['Já chamei', (l) => l.status === 'chamado'],
    agendou: ['Agendaram', (l) => l.status === 'agendou'],
  };

  function ficha(l) {
    const a = l.analise, pode = l.aceita_ofertas || a.whats > 0;
    const visitas = [...l.sessoes].reverse();
    return `<div class="ficha"><div>
      <h3>O que fez na página</h3>
      ${visitas.map((s) => `<p class="visita">${dia(s.inicio)}, entrou ${hora(s.inicio)}, saiu ${hora(s.fim)}</p>
        <p class="aviso">${esc([s.origem && `Veio de ${s.origem}`, s.campanha && `campanha ${s.campanha}`, s.anuncio && `anúncio ${s.anuncio}`, s.dispositivo].filter(Boolean).join(', '))}</p>
        <ol class="passos">${s.eventos.map((e) => `<li><time>${hora(e.em)}</time>${esc((PASSO[e.tipo] || (() => e.tipo))(e))}<span>${e.ms >= 1000 ? tempo(e.ms) : ''}</span></li>`).join('')}</ol>`).join('')}
      </div><div class="follow">
      <h3>Próximo contato</h3>
      <div class="campos"><label>Situação<select id="st-${l.id}" data-status>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === l.status ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      ${l.aceita_ofertas ? `<label>Desconto %<input id="dc-${l.id}" data-desconto type="number" inputmode="numeric" min="0" max="90" value="0"></label>
      <label>Vale por (dias)<input id="pz-${l.id}" data-prazo type="number" inputmode="numeric" min="1" max="60" value="7"></label>` : ''}</div>
      ${pode ? `${l.aceita_ofertas ? '' : '<p class="aviso">Tocou no seu WhatsApp, mas não autorizou ofertas. Responda sobre o pedido, sem promoção.</p>'}
        <textarea id="ms-${l.id}" aria-label="Mensagem">${esc(mensagem(l, a, 0, 7))}</textarea>
        <a class="botao" data-abrir target="_blank" rel="noopener" href="${esc(linkWhats(l.whatsapp, mensagem(l, a, 0, 7)))}">Abrir no WhatsApp</a>`
        : '<p>Não autorizou receber ofertas e ainda não te chamou. O contato fica aqui só para consulta.</p>'}
      <button class="perigo" data-apagar>Apagar esta pessoa e o histórico</button></div></div>`;
  }

  function desenhar() {
    const { leads } = dados, r = resumir(dados);
    const quentes = leads.filter((l) => l.analise.temperatura === 'Quente').length;
    const media = leads.length ? leads.reduce((t, l) => t + l.analise.ms, 0) / leads.length : 0;
    const lista = leads.filter(filtros[filtro][1]);
    el.innerHTML = `<header class="barra faixa"><h1>Painel de interesses</h1><div>
        ${[7, 30, 90].map((d) => `<button data-dias="${d}" aria-pressed="${d === dias}">${d} dias</button>`).join('')}
        <button data-atualizar>Atualizar</button>${api.sair ? '<button data-sair>Sair</button>' : ''}</div></header>
      <main><section class="faixa numeros">
        <div><b>${leads.length}</b><span>pessoas no período</span></div>
        <div><b>${quentes}</b><span>quentes</span></div>
        <div><b>${leads.filter(paraChamar).length}</b><span>para chamar</span></div>
        <div><b>${tempo(media)}</b><span>tempo médio por pessoa</span></div></section>
      <section class="faixa quadros">
        <div><h2>Até onde chegam</h2>${barras('etapa', r.funil, 'total')}</div>
        <div><h2>Catálogos por atenção</h2>${barras('catalogo', r.catalogos.map((x) => ({ ...x, nome: nomeC(x.id) })), 'ms')}</div>
        <div><h2>Tattoos por atenção</h2>${barras('tattoo', (todas ? r.pecas : r.pecas.slice(0, 6)).map((x) => ({ ...x, nome: nomeT(x.id) })), 'ms')}
          ${r.pecas.length > 6 ? `<button class="mais" data-todas>${todas ? 'Mostrar só as 6 primeiras' : `Ver todas (${r.pecas.length})`}</button>` : ''}</div>
      </section>
      <section class="faixa leads"><h2>Pessoas</h2>
        <div class="filtros">${Object.entries(filtros).map(([k, [n, f]]) => `<button data-filtro="${k}" aria-pressed="${k === filtro}">${n} (${leads.filter(f).length})</button>`).join('')}</div>
        ${lista.map((l) => {
          const a = l.analise, top = a.pecas[0], foto = top && achar(tattoos, top.id);
          return `<details class="lead" data-lead="${l.id}" ${abertos.has(l.id) ? 'open' : ''}><summary>
            ${foto ? `<img src="fotos/${foto.id}.webp" alt="">` : '<i></i>'}
            <div><b>${esc(l.nome)}</b><p>${fone(l.whatsapp)}</p><p>${a.catalogos[0] ? `${esc(nomeC(a.catalogos[0].id))}, ` : ''}${tempo(a.ms)}, ${plural(a.visitas, 'visita', 'visitas')}</p>${a.horario ? `<p class="pedido">Pediu ${esc(lerHorario(a.horario))}</p>` : ''}</div>
            <span class="temp ${a.temperatura}">${a.temperatura} ${a.pontos}</span></summary>${ficha(l)}</details>`;
        }).join('') || `<p class="vazio">${leads.length ? 'Ninguém neste filtro agora.' : 'Quando alguém se cadastrar na vitrine, aparece aqui.'}</p>`}
      </section></main>`;
  }

  const leadDe = (n) => dados?.leads.find((l) => l.id === n.closest('[data-lead]')?.dataset.lead);
  async function mudar(l, b, no) {
    try { await api.mudar({ lead: l.id, ...b }); return true; }
    catch (e) {
      if (e.status === 401) login(); else no.insertAdjacentHTML('afterend', `<p class="erro" role="alert">${esc(e.message)}</p>`);
      return false;
    }
  }
  el.addEventListener('toggle', (ev) => {
    const id = ev.target.dataset?.lead || ev.target.dataset?.chave;
    if (id) abertos[ev.target.open ? 'add' : 'delete'](id);
  }, true);
  el.addEventListener('input', (ev) => {
    if (!ev.target.matches('[data-desconto],[data-prazo],textarea')) return;
    const l = leadDe(ev.target), f = ev.target.closest('.ficha'), caixa = f.querySelector('textarea');
    const n = (s, min, max) => Math.min(max, Math.max(min, Math.round(+f.querySelector(s).value) || min));
    if (ev.target !== caixa) caixa.value = mensagem(l, l.analise, n('[data-desconto]', 0, 90), n('[data-prazo]', 1, 60));
    f.querySelector('[data-abrir]').href = linkWhats(l.whatsapp, caixa.value);
  });
  el.addEventListener('change', async (ev) => {
    if (!ev.target.matches('[data-status]')) return;
    const l = leadDe(ev.target), status = ev.target.value;
    if (await mudar(l, { acao: 'status', status }, ev.target)) { l.status = status; desenhar(); }
    else ev.target.value = l.status;
  });
  el.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button,a');
    if (!b) return;
    const d = b.dataset;
    if (d.dias) { dias = +d.dias; carregar(); }
    else if ('atualizar' in d) carregar();
    else if ('sair' in d) { await api.sair().catch(() => {}); login(); }
    else if ('todas' in d) { todas = !todas; desenhar(); }
    else if (d.ficha) {
      if (!filtros[filtro][1](dados.leads.find((l) => l.id === d.ficha))) filtro = 'todos';
      abertos.add(d.ficha);
      desenhar();
      const f = el.querySelector(`[data-lead="${d.ficha}"]`);
      f.scrollIntoView({ block: 'start' });
      f.querySelector('summary').focus({ preventScroll: true });
    } else if (d.filtro) { filtro = d.filtro; desenhar(); }
    else if ('apagar' in d) {
      // Dois toques para apagar, porque não tem volta.
      if (!d.certeza) { d.certeza = '1'; b.textContent = 'Toque de novo para apagar de vez'; return; }
      const l = leadDe(b);
      if (await mudar(l, { acao: 'apagar' }, b)) { dados.leads = dados.leads.filter((x) => x !== l); desenhar(); }
    }
  });
  carregar();
  return { carregar };
}
