import { api } from './api.js';
import { criarRastreio } from './rastreio.js';
import { estudio, catalogos, tattoos, portfolio, depoimentos, duvidas, achar, linkWhats } from './catalogo.js';
import { criarAgenda } from './agenda.js';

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
let dentro = false;

const foto = (id, alt, extra = 'loading="lazy"') => `<img src="fotos/${id}.webp" alt="${esc(alt)}" width="352" height="352" ${extra}>`;
const zap = (msg) => linkWhats(estudio.whatsapp, msg);
const externo = 'target="_blank" rel="noopener"';
const OI = 'Oi, Marcos! Vi sua página e quero fazer uma tatuagem.';
const valor = (c) => (c.preco == null
  ? '<p class="preco"><b>Valor sob consulta</b></p>'
  : `<p class="preco"><span>A partir de${c.exemplo ? ' (exemplo)' : ''}</span><b>${c.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}</b></p>`);
const ZAP = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';
const contar = (c) => tattoos.filter((t) => t.catalogo === c.id).length;

/* ---------- Pop-up de cadastro ---------- */
const popup = document.createElement('dialog');
popup.id = 'cadastro';
popup.className = 'folha';
popup.setAttribute('aria-labelledby', 'cadastro-titulo');
popup.innerHTML = `<button type="button" class="fechar" aria-label="Fechar">
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  <h2 id="cadastro-titulo" tabindex="-1" autofocus>Veja os catálogos e valores</h2>
  <form id="entrar">
    <label class="campo">Nome<input id="nome" name="nome" autocomplete="given-name" required minlength="2" maxlength="60"></label>
    <label class="campo">WhatsApp<input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(37) 90000-0000" required></label>
    <label class="marca"><input id="ofertas" name="ofertas" type="checkbox"><span>Quero receber descontos</span></label>
    <p class="erro" role="alert"></p>
    <button class="botao">Ver catálogos</button>
    <p class="aviso">Registro o que você vê aqui para te atender melhor. <a href="#privacidade">Saiba mais</a></p>
  </form>`;
document.body.append(popup);
const form = popup.querySelector('form');
let destino = null;

function pedirCadastro(rota = null) {
  destino = rota;
  if (!popup.open) popup.showModal();
}
popup.querySelector('.fechar').onclick = () => popup.close();
popup.querySelector('.aviso a').onclick = () => popup.close();
popup.addEventListener('click', (ev) => { if (ev.target === popup) popup.close(); });
form.whatsapp.addEventListener('input', () => {
  const c = form.whatsapp;
  let d = c.value.replace(/\D/g, '');
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  if (c.selectionEnd === c.value.length)
    c.value = d.slice(0, 11).replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
});
form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const botao = form.querySelector('.botao'), aviso = form.querySelector('.erro');
  botao.disabled = true; botao.textContent = 'Abrindo…'; aviso.textContent = '';
  try {
    const r = await api.entrar({ nome: form.nome.value, whatsapp: form.whatsapp.value, ofertas: form.ofertas.checked, ...contexto });
    if (memoria.ler('visitante') !== r.visitante) {
      curtidas = new Set(); memoria.apagar('curtidas');
    }
    memoria.gravar('visitante', r.visitante);
    memoria.gravar('nome', form.nome.value);
    popup.close();
    form.reset();
    entrar(r.sessao, destino || 'catalogos');
  } catch (e) {
    aviso.textContent = e.message;
  } finally {
    botao.disabled = false; botao.textContent = 'Ver catálogos';
  }
});

function entrar(sessao, rota) {
  dentro = true;
  rastreio.iniciar(sessao);
  telaAtual = null;
  if (rota && location.hash.slice(1) !== rota) location.hash = rota; else mostrar();
}

/* ---------- Agenda ---------- */
const calendario = criarAgenda({
  nome: () => memoria.ler('nome')?.trim(),
  aoAbrir: (p) => { if (dentro) rastreio.marcar('agenda', { catalogo: p.catalogo, tattoo: p.tattoo }); },
  aoEnviar(p, valor) {
    if (!dentro) return;
    rastreio.marcar('horario', { catalogo: p.catalogo, tattoo: p.tattoo, valor });
    rastreio.marcar('whatsapp', { catalogo: p.catalogo, tattoo: p.tattoo, valor: 'agenda' });
  },
});
function agendar(alvo) {
  const [, tipo, id] = /^(catalogo|tattoo)-(.+)$/.exec(alvo) || [];
  const t = tipo === 'tattoo' && achar(tattoos, id);
  const c = achar(catalogos, t ? t.catalogo : id);
  calendario.abrir(t ? { titulo: `${t.nome}, catálogo ${c.nome}`, assunto: `a tattoo "${t.nome}", do catálogo ${c.nome}`, foto: t.id, catalogo: c.id, tattoo: t.id }
    : c ? { titulo: `Catálogo ${c.nome}`, assunto: `uma tattoo do catálogo ${c.nome}`, foto: c.capa, catalogo: c.id }
      : { titulo: 'Horário para tatuar', assunto: 'uma tatuagem' });
}

// O balão do WhatsApp aparece uma vez por visita, nunca por cima de um pop-up.
let dica = false;
function mudarDica(sim) {
  dica = sim;
  const el = document.getElementById('dica');
  if (el) el.hidden = !sim;
}
function mostrarDica() {
  if (popup.open || calendario.aberta) return setTimeout(mostrarDica, 3000);
  mudarDica(true);
  setTimeout(mudarDica, 10000, false);
}
setTimeout(mostrarDica, 5000);

/* ---------- Telas ---------- */
const moldura = (miolo, msg, catalogo = '') => `
  <header class="topo"><div class="faixa"><a class="marca-nome" href="#inicio">${estudio.nome}</a>
    <nav aria-label="Seções"><a href="#portfolio">Portfólio</a><a href="#catalogos">Catálogos</a><a href="#duvidas">Dúvidas</a></nav>
    <button class="botao vazado menor" data-agendar="${catalogo ? `catalogo-${catalogo}` : ''}">Agendar</button></div></header>
  <main>${miolo}</main>
  <footer><div class="faixa"><span>${estudio.nome}, ${estudio.cidade}, MG</span><a ${externo} data-insta href="https://www.instagram.com/${estudio.instagram}">Instagram</a>
    <a href="#privacidade">Privacidade</a></div></footer>
  <div class="dica" id="dica" ${dica ? '' : 'hidden'}><a ${externo} data-zap="dica" data-c="${catalogo}" href="${zap('Oi, Marcos! Tenho uma dúvida sobre tatuagem.')}">Tire suas dúvidas aqui</a>
    <button data-fechar-dica aria-label="Fechar aviso">${seta('M7 7l10 10M17 7L7 17')}</button></div>
  <a class="flutuante" ${externo} data-zap="flutuante" data-c="${catalogo}" href="${zap(msg)}" aria-label="Chamar no WhatsApp"><svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="${ZAP}"/></svg></a>`;
const setas = (alvo) => `<div class="setas"><button data-rolar="-1" data-alvo="${alvo}" aria-label="Anterior">${seta('M15 5l-7 7 7 7')}</button><button data-rolar="1" data-alvo="${alvo}" aria-label="Próxima">${seta('M9 5l7 7-7 7')}</button></div>`;

const espaco = (titulo, dica) => `<div class="espaco"><b>${titulo}</b><span>${dica}</span></div>`;

function secaoDepoimentos() {
  if (!depoimentos.length && !estudio.rascunho) return '';
  const itens = depoimentos.length
    ? depoimentos.map((d) => `<figure>${d.foto ? `<img src="fotos/${esc(d.foto)}" alt="Depoimento de ${esc(d.nome)}" loading="lazy">` : `<blockquote>${esc(d.texto)}</blockquote>`}<figcaption>${esc(d.nome)}</figcaption></figure>`).join('')
    : [1, 2, 3].map((n) => espaco(`Depoimento ${n}`, 'Print do WhatsApp ou comentário de um cliente seu')).join('');
  return `<section class="banda" id="depoimentos" data-secao><div class="faixa"><h2>Quem já tatuou comigo</h2></div><div class="trilho relatos">${itens}</div></section>`;
}

/* ---------- Dúvidas em formato de conversa ---------- */
const papo = { falas: [], digitando: false, comecou: false };
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const listaDuvidas = duvidas.filter((d) => d.resposta || estudio.rascunho);
const ICONE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5z"/></svg>';

function avatar(eu) {
  if (eu) return `<img class="avatar" src="fotos/${esc(estudio.avatar)}" alt="" width="40" height="40">`;
  const nome = memoria.ler('nome');
  return `<span class="avatar" aria-hidden="true">${nome ? esc([...nome.trim()][0].toUpperCase()) : ICONE}</span>`;
}
const balao = (f, nova) => `<div class="fala ${f.eu ? 'dele' : 'minha'} ${nova ? 'nova' : ''}">${avatar(f.eu)}
  <p><span class="oculto">${f.eu ? estudio.nome : 'Você'}: </span>${esc(f.texto)}<time>${f.hora}</time></p></div>`;
const DIGITANDO = () => `<div class="fala dele nova">${avatar(true)}<p class="pontos"><span class="oculto">Digitando</span><i></i><i></i><i></i></p></div>`;
const opcoes = () => listaDuvidas.filter((d) => !papo.falas.some((f) => f.id === d.id))
  .map((d) => `<button data-duvida="${d.id}" ${papo.digitando ? 'disabled' : ''}>${esc(d.pergunta)}</button>`).join('');

function secaoDuvidas() {
  if (!listaDuvidas.length) return '';
  return `<section id="duvidas" data-secao><div class="faixa estreita"><h2>Dúvidas</h2>
    <div class="papo"><div class="papo-topo">${avatar(true)}<div><b>${estudio.nome}</b><span id="papo-estado">Respostas rápidas</span></div></div>
      <div class="falas" id="falas" role="log" aria-label="Conversa" tabindex="0">${papo.falas.map((f) => balao(f)).join('')}${papo.digitando ? DIGITANDO() : ''}</div>
      <div class="perguntas"><div id="opcoes">${opcoes()}</div>
        <a class="botao" ${externo} data-zap="duvidas" href="${zap('Oi, Marcos! Tenho uma dúvida sobre tatuagem.')}">Perguntar no WhatsApp</a></div></div></div></section>`;
}
// A conversa vive fora da tela: trocar de página no meio não perde nenhuma fala.
function atualizarPapo() {
  const falas = document.getElementById('falas');
  if (!falas) return;
  falas.innerHTML = papo.falas.map((f, i) => balao(f, i === papo.falas.length - 1)).join('') + (papo.digitando ? DIGITANDO() : '');
  falas.scrollTop = falas.scrollHeight;
  document.getElementById('opcoes').innerHTML = opcoes();
  document.getElementById('papo-estado').textContent = papo.digitando ? 'digitando…' : 'Respostas rápidas';
}
function falar(eu, texto, id) {
  papo.falas.push({ eu, texto, id, hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) });
}
function responder(texto) {
  papo.digitando = true;
  atualizarPapo();
  setTimeout(() => { papo.digitando = false; falar(true, texto); atualizarPapo(); },
    semMovimento ? 300 : Math.min(2400, 900 + texto.length * 9));
}
function comecarPapo() {
  if (papo.comecou) return;
  papo.comecou = true;
  const nome = memoria.ler('nome')?.trim().split(/\s+/)[0];
  responder(`Oi${nome ? `, ${nome}` : ''}! Toque numa pergunta que eu respondo por aqui.`);
}
function perguntar(id) {
  const d = achar(listaDuvidas, id);
  if (!d || papo.digitando) return;
  papo.comecou = true;
  falar(false, d.pergunta, d.id);
  responder(d.resposta || 'Falta a sua resposta. Enquanto estiver vazia, esta pergunta não aparece para o cliente.');
  // O botão tocado some da lista; o foco segue para a conversa.
  document.getElementById('falas')?.focus({ preventScroll: true });
}

const telas = {
  inicio() {
    const minhas = tattoos.filter((t) => curtidas.has(t.id));
    const msg = minhas.length ? `Oi, Marcos! Gostei destas no seu catálogo: ${minhas.map((t) => t.nome).join(', ')}. Queria um orçamento.` : OI;
    return moldura(`
      <section class="capa faixa" id="inicio">
        <div class="capa-foto">${estudio.foto ? `<img src="fotos/${esc(estudio.foto)}" alt="${estudio.nome}">` : foto(estudio.capa, achar(tattoos, estudio.capa).nome, 'fetchpriority="high"')}</div>
        <div><h1 tabindex="-1">${estudio.nome}</h1><p>Tatuador em ${estudio.cidade}. Blackwork, floral e geometria.</p>
          <div class="acoes"><a class="botao" href="#catalogos">Ver catálogos</a><button class="botao vazado" data-agendar="">Agendar horário</button></div></div>
      </section>
      <section id="portfolio" data-secao><div class="faixa titulo"><h2>Portfólio</h2>${setas('portfolio-fotos')}</div>
        <div class="trilho fotos" id="portfolio-fotos" tabindex="0" aria-label="Fotos do portfólio">${portfolio.map((id) => `<a href="#tattoo-${id}">${foto(id, achar(tattoos, id).nome)}</a>`).join('')}</div></section>
      ${secaoDepoimentos()}
      <section id="catalogos" data-secao><div class="faixa"><h2>Catálogos disponíveis</h2><p class="intro">Escolha pelo valor e pela região. Dentro de cada um estão as tattoos.</p>
        <div class="lista-cat">${catalogos.map((c) => `<article>
          <a class="cat-foto" href="#catalogo-${c.id}" tabindex="-1" aria-hidden="true">${foto(c.capa, '')}</a>
          <div><h3>${esc(c.nome)}</h3><p>${esc(c.texto)}</p>${valor(c)}
          <a class="botao" href="#catalogo-${c.id}">Ver ${contar(c)} tattoos</a>
          <button class="botao simples" data-agendar="catalogo-${c.id}">Agendar este catálogo</button></div></article>`).join('')}</div>
        ${minhas.length ? '<h2 class="curtidas-titulo">Suas curtidas</h2>' : ''}</div>
        ${minhas.length ? `<div class="trilho fotos" tabindex="0" aria-label="Tattoos que você curtiu">${minhas.map((t) => `<a href="#tattoo-${t.id}">${foto(t.id, t.nome)}</a>`).join('')}</div>` : ''}</section>
      ${secaoDuvidas()}
      <section><div class="faixa"><div class="fecho"><h2>${minhas.length ? 'Peça orçamento das que você curtiu' : 'Vamos criar sua próxima tattoo?'}</h2>
        <a class="botao" ${externo} data-zap="fecho" href="${zap(msg)}">${minhas.length ? 'Enviar minhas curtidas' : 'Chamar no WhatsApp'}</a></div></div></section>`, msg);
  },
  catalogo(c) {
    const lista = tattoos.filter((t) => t.catalogo === c.id);
    return moldura(`<div class="faixa abre"><a class="voltar" href="#catalogos">${seta('M15 5l-7 7 7 7')}Catálogos</a>
        <h1 tabindex="-1">${esc(c.nome)}</h1>${valor(c)}</div>
      <div class="faixa titulo passar"><p aria-live="polite"><span id="posicao">1</span> de ${lista.length}</p>${setas('carrossel')}</div>
      <div class="carrossel" id="carrossel" tabindex="0" aria-label="Tattoos do catálogo ${esc(c.nome)}">${lista.map((t) => `<article data-slide="${t.id}">
        ${foto(t.id, t.nome, '')}<div><h2>${esc(t.nome)}</h2><p>${t.local ? `Feita em: ${esc(t.local.toLowerCase())}` : esc(c.texto)}</p>
        <button class="botao" data-agendar="tattoo-${t.id}">Agendar esta tattoo</button>
        <button class="botao vazado" data-curtir="${t.id}" aria-pressed="${curtidas.has(t.id)}">${curtidas.has(t.id) ? 'Curtida' : 'Curtir'}</button></div></article>`).join('')}</div>
      <section><div class="faixa"><div class="fecho"><h2>Não achou a sua?</h2><a class="botao" ${externo} data-zap="fecho" data-c="${c.id}" href="${zap(`Oi, Marcos! Vi o catálogo ${c.nome} e tenho uma ideia de tatuagem.`)}">Contar minha ideia</a></div></div></section>`,
    `Oi, Marcos! Vi o catálogo ${c.nome} e quero fazer uma tatuagem.`, c.id);
  },
  privacidade() {
    const msg = 'Oi, Marcos! Quero apagar meus dados da sua página.';
    return moldura(`<article class="faixa leitura"><a class="voltar" href="#inicio">${seta('M15 5l-7 7 7 7')}Voltar</a><h1 tabindex="-1">Como uso seus dados</h1>
      <h2>O que guardo</h2><p>Seu nome, seu WhatsApp, as seções, os catálogos e as tattoos que você abriu, o tempo em cada tela, suas curtidas, o dia e o horário que você escolheu, os toques nos botões, de qual anúncio ou site você veio e se usou celular ou computador.</p>
      <h2>Quando começa</h2><p>Só depois que você preenche o cadastro. Antes disso, a página apenas soma uma visita anônima no total do dia.</p>
      <h2>Para que uso</h2><p>Para entender do que você gosta e te atender. Mensagens com desconto só vão para quem marcou essa opção.</p>
      <h2>Quem vê</h2><p>Só eu, ${estudio.nome}. Não vendo nem repasso seus dados para outras empresas. Eles ficam no serviço de hospedagem que mantém esta página no ar.</p>
      <h2>Como sair</h2><p>Peça pelo WhatsApp e eu apago tudo. Também dá para pedir uma cópia, corrigir algo ou parar de receber ofertas.</p>
      <a class="botao" ${externo} href="${zap(msg)}">Pedir para apagar meus dados</a></article>`, OI);
  },
};
function seta(d) { return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`; }

/* ---------- Navegação ---------- */
const SECOES = ['portfolio', 'depoimentos', 'catalogos', 'duvidas'];
const vistas = new Set();
const olheiro = new IntersectionObserver((lista) => {
  for (const x of lista) if (x.isIntersecting) {
    if (x.target.id === 'duvidas') comecarPapo();
    if (!dentro || vistas.has(x.target.id)) continue;
    vistas.add(x.target.id);
    rastreio.marcar('secao', { valor: x.target.id });
  }
}, { rootMargin: '-45% 0px -45% 0px' });

let telaAtual = null;
function mostrar() {
  const rota = location.hash.slice(1) || 'inicio';
  const [, tipo, id] = /^(catalogo|tattoo)-(.+)$/.exec(rota) || [];
  const item = tipo && achar(tipo === 'catalogo' ? catalogos : tattoos, id);
  if (item && !dentro) {
    // Ver catálogo pede cadastro. Quem fecha o pop-up continua na página inicial.
    if (telaAtual !== 'inicio') desenhar('inicio');
    history.replaceState(null, '', '#catalogos');
    return pedirCadastro(rota);
  }
  // O link de uma tattoo abre o catálogo dela, já parado nesse card.
  const t = tipo === 'tattoo' ? item : null;
  const c = t ? achar(catalogos, t.catalogo) : item;
  const nome = c ? 'catalogo' : rota === 'privacidade' ? 'privacidade' : 'inicio';
  const primeira = telaAtual === null;
  const chave = c ? `catalogo-${c.id}` : nome;
  if (telaAtual !== chave) {
    desenhar(nome, c);
    telaAtual = chave;
    rastreio.abrir(nome, { catalogo: c?.id });
    if (!primeira) app.querySelector('h1')?.focus({ preventScroll: true });
  }
  if (nome === 'inicio' && SECOES.includes(rota)) document.getElementById(rota)?.scrollIntoView();
  else scrollTo(0, 0);
  if (c) {
    const slide = t && app.querySelector(`[data-slide="${t.id}"]`);
    if (slide) irPara(slide, 'instant');
    acompanharSlides();
  }
}
function desenhar(nome, item) {
  olheiro.disconnect();
  olhaSlide?.disconnect();
  clearTimeout(parado);
  app.innerHTML = telas[nome](item);
  telaAtual = nome;
  for (const s of app.querySelectorAll('[data-secao]')) olheiro.observe(s);
}

/* ---------- Carrossel ---------- */
let parado, olhaSlide, slideAtual = null;
const irPara = (slide, behavior) => slide.parentElement.scrollTo({ left: slide.offsetLeft - slide.parentElement.firstElementChild.offsetLeft, behavior });
const aoPassar = (lista) => {
  for (const x of lista) if (x.isIntersecting) {
    const s = x.target, irmaos = [...s.parentElement.children], i = irmaos.indexOf(s);
    slideAtual = s;
    document.getElementById('posicao').textContent = i + 1;
    app.querySelector('[data-rolar="-1"]').disabled = i === 0;
    app.querySelector('[data-rolar="1"]').disabled = i === irmaos.length - 1;
    // Só conta como "viu" quem para no card, não quem passa por ele.
    clearTimeout(parado);
    parado = setTimeout(() => {
      const t = achar(tattoos, s.dataset.slide);
      if (vendo !== t.id) { vendo = t.id; rastreio.abrir('tattoo', { catalogo: t.catalogo, tattoo: t.id }); }
    }, 700);
  }
};
let vendo = null;
function acompanharSlides() {
  olhaSlide?.disconnect();
  vendo = null;
  // Mede dentro do carrossel: em tela baixa o card nunca caberia 60% na janela.
  olhaSlide = new IntersectionObserver(aoPassar, { root: document.getElementById('carrossel'), threshold: .6 });
  for (const s of app.querySelectorAll('[data-slide]')) olhaSlide.observe(s);
}

app.addEventListener('click', (ev) => {
  const alvo = (s) => ev.target.closest(s);
  // Tocar de novo no mesmo link (mesmo hash) também precisa funcionar.
  const a = alvo('a[href^="#"]');
  if (a && a.getAttribute('href') === location.hash) { ev.preventDefault(); return mostrar(); }
  const z = alvo('[data-zap]');
  if (z && dentro) rastreio.marcar('whatsapp', { catalogo: z.dataset.c || null, tattoo: z.dataset.t || null, valor: z.dataset.zap });
  if (alvo('[data-insta]') && dentro) rastreio.marcar('instagram');
  if (alvo('[data-fechar-dica]') || z) mudarDica(false);
  const ag = alvo('[data-agendar]');
  if (ag) return agendar(ag.dataset.agendar);
  const r = alvo('[data-rolar]');
  if (r) {
    const trilho = document.getElementById(r.dataset.alvo);
    if (r.dataset.alvo === 'carrossel') {
      const prox = slideAtual?.[r.dataset.rolar > 0 ? 'nextElementSibling' : 'previousElementSibling'];
      if (prox) irPara(prox);
    } else trilho.scrollBy({ left: r.dataset.rolar * trilho.clientWidth * .8 });
  }
  const curtir = alvo('[data-curtir]');
  if (curtir) {
    const t = achar(tattoos, curtir.dataset.curtir);
    const sim = !curtidas.has(t.id);
    curtidas[sim ? 'add' : 'delete'](t.id);
    memoria.gravar('curtidas', [...curtidas]);
    curtir.setAttribute('aria-pressed', sim);
    curtir.textContent = sim ? 'Curtida' : 'Curtir';
    rastreio.marcar(sim ? 'curtiu' : 'descurtiu', { catalogo: t.catalogo, tattoo: t.id });
  }
  const dv = alvo('[data-duvida]');
  if (dv) { if (dentro) rastreio.marcar('duvida', { valor: dv.dataset.duvida }); perguntar(dv.dataset.duvida); }
});
addEventListener('hashchange', mostrar);

function visitanteNovo() {
  mostrar();
  // Um respiro para a pessoa ver de quem é a página antes do pop-up.
  if (telaAtual === 'inicio') setTimeout(() => { if (!dentro && telaAtual === 'inicio' && !calendario.aberta) pedirCadastro(destino); }, 1500);
}
if (memoria.ler('visitante')) {
  pedirSessao().then((s) => entrar(s), (e) => {
    // Cadastro apagado: pede de novo. Falha de rede: deixa ver o catálogo sem rastrear.
    if (e.status === 404 || e.status === 400) { memoria.apagar('visitante'); visitanteNovo(); }
    else { dentro = true; mostrar(); }
  });
} else {
  visitanteNovo();
  api.abertura({ origem: contexto.origem || '' }).catch(() => {});
}
