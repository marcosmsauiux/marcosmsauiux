import { api } from './api.js';
import { criarRastreio } from './rastreio.js';
import { estudio, catalogos, tattoos, quando, achar, linkWhats } from './catalogo.js';

const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const memoria = {
  ler(k) { try { return JSON.parse(localStorage.getItem('vitrine:' + k)); } catch { return null; } },
  gravar(k, v) { try { localStorage.setItem('vitrine:' + k, JSON.stringify(v)); } catch { /* navegador sem armazenamento */ } },
  apagar(k) { try { localStorage.removeItem('vitrine:' + k); } catch { /* idem */ } },
};

// De onde a pessoa veio: UTM do anúncio, ou o site anterior.
const p = new URLSearchParams(location.search);
const vindoDe = (() => { try { const h = new URL(document.referrer).hostname; return h === location.hostname ? '' : h; } catch { return ''; } })();
const contexto = {
  origem: p.get('utm_source') || (p.has('fbclid') ? 'meta' : vindoDe),
  campanha: p.get('utm_campaign'),
  anuncio: p.get('utm_content') || p.get('utm_id'),
  dispositivo: matchMedia('(pointer: coarse)').matches ? 'celular' : 'computador',
};

const pedirSessao = async () => (await api.sessao({ visitante: memoria.ler('visitante'), ...contexto })).sessao;
const rastreio = criarRastreio(api, pedirSessao);
let curtidas = new Set(memoria.ler('curtidas') || []);
let prazo = memoria.ler('quando');
let dentro = false;

const foto = (id, alt, extra = 'loading="lazy"') => `<img src="fotos/${id}.webp" alt="${esc(alt)}" width="352" height="352" ${extra}>`;
const zap = (msg) => linkWhats(estudio.whatsapp, msg);
const externo = 'target="_blank" rel="noopener"';

function capa(erro = '') {
  const mural = ['olho-sol', 'costela-de-adao', 'olho-geometrico', 'mandala-pescoco', 'beija-flor'];
  app.innerHTML = `<main class="capa">
    <div class="mural">${mural.map((id) => foto(id, achar(tattoos, id).nome, '')).join('')}</div>
    <section class="cadastro">
      <h1>Escolha sua próxima <span>tattoo</span></h1>
      <p>Blackwork, floral, geometria e traço fino por ${estudio.nome}, em ${estudio.cidade}. Deixe seu contato para abrir o catálogo.</p>
      <form id="entrar">
        <label class="campo">Seu nome<input id="nome" name="nome" autocomplete="given-name" required minlength="2" maxlength="60"></label>
        <label class="campo">WhatsApp com DDD<input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(37) 90000-0000" required></label>
        <label class="marca"><input id="ofertas" name="ofertas" type="checkbox"><span>Quero receber descontos e horários vagos pelo WhatsApp</span></label>
        <p class="erro" role="alert">${esc(erro)}</p>
        <button class="botao">Ver o catálogo</button>
        <p class="aviso">Ao entrar, registro quais catálogos e tattoos você vê e por quanto tempo, junto com seu contato, para te atender melhor. <a href="#privacidade">Como uso seus dados</a></p>
      </form>
      <a class="sozinho" ${externo} href="${zap('Oi, Marcos! Quero fazer uma tatuagem.')}">Prefiro só chamar no WhatsApp</a>
    </section></main>`;
  const f = document.getElementById('entrar');
  f.whatsapp.addEventListener('input', () => {
    let d = f.whatsapp.value.replace(/\D/g, '');
    if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
    if (f.whatsapp.selectionEnd === f.whatsapp.value.length)
      f.whatsapp.value = d.slice(0, 11).replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
  });
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const botao = f.querySelector('button'), aviso = f.querySelector('.erro');
    botao.disabled = true; botao.textContent = 'Abrindo…'; aviso.textContent = '';
    try {
      const r = await api.entrar({ nome: f.nome.value, whatsapp: f.whatsapp.value, ofertas: f.ofertas.checked, ...contexto });
      if (memoria.ler('visitante') !== r.visitante) {
        curtidas = new Set(); prazo = null; memoria.apagar('curtidas'); memoria.apagar('quando');
      }
      memoria.gravar('visitante', r.visitante);
      entrar(r.sessao);
    } catch (e) {
      aviso.textContent = e.message;
      botao.disabled = false; botao.textContent = 'Ver o catálogo';
    }
  });
}

function entrar(sessao) {
  dentro = true;
  rastreio.iniciar(sessao);
  mostrar();
}

const moldura = (miolo, msg, catalogo = '', tattoo = '') => `
  <header class="topo faixa"><a class="marca-nome" href="#inicio">${estudio.nome}</a>
    <a class="zap" ${externo} data-zap="topo" data-c="${catalogo}" data-t="${tattoo}" href="${zap(msg)}">WhatsApp</a></header>
  <main>${miolo}</main>
  <footer class="faixa"><a ${externo} data-insta href="https://www.instagram.com/${estudio.instagram}">Instagram</a>
    <a href="#privacidade">Privacidade</a><span style="align-self:center">${estudio.cidade}, MG</span></footer>`;

const cartao = (t) => `<a href="#tattoo-${t.id}" class="${curtidas.has(t.id) ? 'curtida' : ''}">${foto(t.id, t.nome)}<span>${esc(t.nome)}</span></a>`;

const telas = {
  inicio() {
    const minhas = tattoos.filter((t) => curtidas.has(t.id));
    const msg = minhas.length
      ? `Oi, Marcos! Gostei destas no seu catálogo: ${minhas.map((t) => t.nome).join(', ')}. Queria um orçamento.`
      : 'Oi, Marcos! Vi seu catálogo e quero fazer uma tatuagem.';
    return moldura(`<div class="faixa abre"><h1 tabindex="-1">Qual é o seu estilo?</h1><p>Abra um catálogo e curta o que combina com você. Isso ajuda no seu orçamento.</p></div>
      <div class="faixa lista-cat">${catalogos.map((c) => {
        const n = tattoos.filter((t) => t.catalogo === c.id).length;
        return `<a href="#catalogo-${c.id}"><i>${foto(c.capa, '')}</i><div><h2>${esc(c.nome)}</h2><p>${esc(c.texto)}</p><small>Ver ${n} tattoos</small></div></a>`;
      }).join('')}</div>
      ${minhas.length ? `<div class="faixa abre"><h2 style="font-size:32px">Suas curtidas</h2></div><div class="faixa grade">${minhas.map(cartao).join('')}</div>` : ''}
      <section class="fecho faixa"><h2>${minhas.length ? 'Peça orçamento das que você curtiu' : 'Já tem uma ideia pronta?'}</h2>
      <a class="botao" ${externo} data-zap="fecho" href="${zap(msg)}">${minhas.length ? 'Enviar minhas curtidas' : 'Contar minha ideia'}</a></section>`, msg);
  },
  catalogo(c) {
    const msg = `Oi, Marcos! Vi o catálogo ${c.nome} e quero uma tatuagem nesse estilo.`;
    return moldura(`<div class="faixa abre"><a class="voltar" href="#inicio">Todos os catálogos</a><h1 tabindex="-1">${esc(c.nome)}</h1><p>${esc(c.texto)}</p></div>
      <div class="faixa grade">${tattoos.filter((t) => t.catalogo === c.id).map(cartao).join('')}</div>
      <section class="fecho faixa"><h2>Quer algo assim, do seu jeito?</h2>
      <a class="botao" ${externo} data-zap="fecho" data-c="${c.id}" href="${zap(msg)}">Pedir orçamento em ${esc(c.nome.toLowerCase())}</a></section>`, msg, c.id);
  },
  tattoo(t) {
    const c = achar(catalogos, t.catalogo);
    const irmas = tattoos.filter((x) => x.catalogo === t.catalogo);
    const i = irmas.indexOf(t), prox = irmas[(i + 1) % irmas.length], ant = irmas[(i - 1 + irmas.length) % irmas.length];
    const msg = `Oi, Marcos! Quero uma tatuagem no estilo "${t.nome}", do catálogo ${c.nome}.`;
    return moldura(`<div class="faixa"><a class="voltar" href="#catalogo-${c.id}">Catálogo ${esc(c.nome.toLowerCase())}</a></div>
      <article class="faixa peca">${foto(t.id, t.nome, '')}
      <div class="texto"><h1 tabindex="-1">${esc(t.nome)}</h1>
        <p>${esc(c.nome)}${t.local ? `, feita em: ${esc(t.local.toLowerCase())}` : ''}</p>
        <a class="botao" ${externo} data-zap="peca" data-c="${c.id}" data-t="${t.id}" href="${zap(msg)}">Quero nesse estilo</a>
        <button class="botao claro" id="curtir" aria-pressed="${curtidas.has(t.id)}">${curtidas.has(t.id) ? 'Curtida' : 'Curtir'}</button>
        <fieldset class="quando"><legend>Para quando você quer tatuar?</legend>${quando.map((q) =>
          `<button type="button" data-quando="${q.id}" aria-pressed="${prazo === q.id}">${q.nome}</button>`).join('')}</fieldset>
        <div class="par"><a class="voltar" href="#tattoo-${ant.id}">Anterior</a><a class="voltar" href="#tattoo-${prox.id}">Próxima</a></div>
      </div></article>`, msg, c.id, t.id);
  },
  privacidade() {
    const msg = 'Oi, Marcos! Quero apagar meus dados da sua página.';
    const texto = `<article class="faixa"><div class="leitura"><a class="voltar" href="#inicio">Voltar</a><h1 tabindex="-1">Como uso seus dados</h1>
      <h2>O que guardo</h2><p>Seu nome, seu WhatsApp, os catálogos e tattoos que você abriu, o tempo em cada um, suas curtidas, os toques nos botões, de qual anúncio ou site você veio e se usou celular ou computador.</p>
      <h2>Quando começa</h2><p>Só depois que você preenche o cadastro. Antes disso, a página apenas soma uma visita anônima no total do dia.</p>
      <h2>Para que uso</h2><p>Para entender do que você gosta e te atender. Mensagens com desconto e horários vagos só vão para quem marcou essa opção.</p>
      <h2>Quem vê</h2><p>Só eu, ${estudio.nome}. Não vendo nem repasso seus dados para outras empresas. Eles ficam no serviço de hospedagem que mantém esta página no ar.</p>
      <h2>Como sair</h2><p>Peça pelo WhatsApp e eu apago tudo. Também dá para pedir uma cópia, corrigir algo ou parar de receber ofertas.</p>
      <a class="botao" ${externo} href="${zap(msg)}">Pedir para apagar meus dados</a></div></article>`;
    return dentro ? moldura(texto, 'Oi, Marcos! Tenho uma dúvida.') : `<main>${texto}</main>`;
  },
};

let rotaAtual = null;
function mostrar() {
  const rota = location.hash.slice(1) || 'inicio';
  const [, tipo, id] = /^(catalogo|tattoo)-(.+)$/.exec(rota) || [];
  const item = tipo && achar(tipo === 'catalogo' ? catalogos : tattoos, id);
  const nome = item ? tipo : rota === 'privacidade' ? 'privacidade' : 'inicio';
  if (!dentro && nome !== 'privacidade') { rotaAtual = null; return capa(); }
  app.innerHTML = telas[nome](item);
  if (rotaAtual !== null) app.querySelector('h1')?.focus({ preventScroll: true });
  scrollTo(0, 0);
  rotaAtual = rota;
  rastreio.abrir(nome, { catalogo: tipo === 'catalogo' ? id : item?.catalogo, tattoo: tipo === 'tattoo' && item ? id : null });
}

app.addEventListener('click', (ev) => {
  const z = ev.target.closest('[data-zap]');
  if (z && dentro) rastreio.marcar('whatsapp', { catalogo: z.dataset.c || null, tattoo: z.dataset.t || null, valor: z.dataset.zap });
  if (ev.target.closest('[data-insta]')) rastreio.marcar('instagram');
  const t = achar(tattoos, (rotaAtual || '').replace('tattoo-', ''));
  const curtir = ev.target.closest('#curtir');
  if (curtir && t) {
    const sim = !curtidas.has(t.id);
    curtidas[sim ? 'add' : 'delete'](t.id);
    memoria.gravar('curtidas', [...curtidas]);
    curtir.setAttribute('aria-pressed', sim);
    curtir.textContent = sim ? 'Curtida' : 'Curtir';
    rastreio.marcar(sim ? 'curtiu' : 'descurtiu', { catalogo: t.catalogo, tattoo: t.id });
  }
  const q = ev.target.closest('[data-quando]');
  if (q) {
    prazo = q.dataset.quando;
    memoria.gravar('quando', prazo);
    for (const b of app.querySelectorAll('[data-quando]')) b.setAttribute('aria-pressed', b === q);
    rastreio.marcar('quando', { catalogo: t?.catalogo, tattoo: t?.id, valor: prazo });
  }
});
addEventListener('hashchange', mostrar);

if (memoria.ler('visitante')) {
  pedirSessao().then(entrar, (e) => {
    // Cadastro apagado: pede de novo. Falha de rede: deixa ver o catálogo sem rastrear.
    if (e.status === 404 || e.status === 400) { memoria.apagar('visitante'); mostrar(); }
    else { dentro = true; mostrar(); }
  });
} else {
  mostrar();
  api.abertura({ origem: contexto.origem || '' }).catch(() => {});
}
