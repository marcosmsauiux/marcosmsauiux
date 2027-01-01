import { api } from './api.js';
import { criarRastreio } from './rastreio.js';
import { estudio, catalogos, tattoos, portfolio, depoimentos, duvidas, achar, nomeTattoo, linkWhats } from './catalogo.js';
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
let dentro = false;

const foto = (id, alt, extra = 'loading="lazy"') => `<img src="fotos/${id}.webp" alt="${esc(alt)}" width="352" height="352" ${extra}>`;
const zap = (msg) => linkWhats(estudio.whatsapp, msg);
const externo = 'target="_blank" rel="noopener"';
const OI = 'Oi, Marcos! Vi sua página e quero fazer uma tatuagem.';
const reais = (c) => `R$ ${c.preco.toLocaleString('pt-BR')}`;
const valor = (c) => `<p class="preco">${c.de ? `<s><span class="oculto">De </span>R$ ${c.de}</s>` : ''}<b>${reais(c)}</b>${c.vezes
  ? `<small>ou ${c.vezes}x de R$ ${(c.preco / c.vezes).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} no cartão de crédito</small>` : ''}</p>`;
const ZAP = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';
const tattoosDe = (c) => tattoos.filter((t) => t.catalogos?.includes(c.id));

/* ---------- Pop-up de cadastro ---------- */
const popup = document.createElement('dialog');
popup.id = 'cadastro';
popup.className = 'folha';
popup.setAttribute('aria-labelledby', 'cadastro-titulo');
popup.setAttribute('closedby', 'none');
popup.innerHTML = `<h2 id="cadastro-titulo" tabindex="-1" autofocus>Veja os catálogos e valores</h2>
  <form id="entrar" novalidate>
    <label class="campo"><span>Nome <small>(obrigatório)</small></span><input id="nome" name="nome" autocomplete="given-name" required minlength="2" maxlength="60"></label>
    <label class="campo"><span>WhatsApp <small>(obrigatório)</small></span><input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(37) 90000-0000" required></label>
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
// O cadastro é obrigatório: só sai da frente para a pessoa ler a página de privacidade.
popup.querySelector('.aviso a').onclick = () => popup.close();
popup.addEventListener('cancel', (ev) => ev.preventDefault());
popup.addEventListener('close', () => setTimeout(() => {
  if (!dentro && location.hash !== '#privacidade') pedirCadastro(destino);
}, 100));
function conferir() {
  const d = form.whatsapp.value.replace(/\D/g, '').replace(/^55(?=\d{11}$)/, '');
  const erros = [[form.nome, form.nome.value.trim().length < 2, 'Escreva seu nome.'],
    [form.whatsapp, d.length !== 11, 'Escreva seu WhatsApp com DDD e 9 números.']];
  for (const [campo, ruim] of erros) campo.setAttribute('aria-invalid', ruim);
  return erros.find(([, ruim]) => ruim);
}
form.addEventListener('input', (ev) => {
  ev.target.removeAttribute('aria-invalid');
  form.querySelector('.erro').textContent = '';
});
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
  const falta = conferir();
  if (falta) { aviso.textContent = falta[2]; return falta[0].focus(); }
  botao.disabled = true; botao.textContent = 'Abrindo…'; aviso.textContent = '';
  try {
    const r = await api.entrar({ nome: form.nome.value, whatsapp: form.whatsapp.value, ofertas: form.ofertas.checked, ...contexto });
    memoria.gravar('visitante', r.visitante);
    memoria.gravar('nome', form.nome.value);
    popup.close();
    form.reset();
    entrar(r.sessao, destino || 'catalogos');
  } catch (e) {
    aviso.textContent = e.message;
    // Falha nossa ou de internet: ninguém fica preso no cadastro.
    if (!(e.status < 500)) aviso.insertAdjacentHTML('beforeend', ` <a ${externo} href="${zap(OI)}">Chamar no WhatsApp</a>`);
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

/* ---------- Mural de regras ---------- */
const mural = document.createElement('dialog');
mural.id = 'mural';
mural.className = 'folha';
mural.setAttribute('aria-labelledby', 'mural-titulo');
document.body.append(mural);
function abrirMural(c) {
  mural.innerHTML = `<i class="alfinete" aria-hidden="true"></i><h2 id="mural-titulo" tabindex="-1" autofocus>Regras do ${esc(c.nome)}</h2>
    <dl>${c.regras.map(([t, d, classe]) => `<div${classe ? ` class="${classe}"` : ''}><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
    <button class="botao">Ver projetos</button>`;
  mural.showModal();
  mural.scrollTop = 0;
  memoria.gravar(`regras-${c.id}`, true);
  rastreio.marcar('secao', { catalogo: c.id, valor: 'regras' });
}
mural.addEventListener('click', (ev) => { if (ev.target === mural || ev.target.closest('.botao')) mural.close(); });
// Só agora a pessoa começa a ver o primeiro desenho.
mural.addEventListener('close', () => { slideAtual = null; aoPassar(); });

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
  // alvo: '' (horário avulso), 'aura' ou 'aura/<tattoo>'.
  const [catalogo, tattoo] = alvo.split('/');
  const c = achar(catalogos, catalogo), t = achar(tattoos, tattoo);
  calendario.abrir(c
    ? { titulo: `${c.nome}, ${reais(c)}`, assunto: `${t ? `a tattoo ${nomeTattoo(t)},` : 'uma tattoo'} do ${c.nome} (${reais(c)})`,
      foto: t?.id || c.capa, catalogo: c.id, tattoo: t?.id }
    : { titulo: 'Horário para tatuar', assunto: 'uma tatuagem' });
}

// O balão do WhatsApp aparece uma vez por visita, por 3 segundos, nunca por cima de um pop-up.
let dica = false;
function mudarDica(sim) {
  dica = sim;
  const el = document.getElementById('dica');
  if (el) el.hidden = !sim;
}
function mostrarDica() {
  // Dentro do catálogo ele cobriria o botão de agendar. Sobre as capas ou com a aba escondida, ninguém o veria.
  if (popup.open || calendario.aberta || telaAtual !== 'inicio' || document.hidden || capasEmbaixo.size) return setTimeout(mostrarDica, 1000);
  mudarDica(true);
  setTimeout(mudarDica, 3000, false);
}
setTimeout(mostrarDica, 5000);

/* ---------- Telas ---------- */
const moldura = (miolo, msg, catalogo = '') => `
  <header class="topo"><div class="faixa"><a class="marca-nome" href="#inicio">${estudio.nome}</a>
    <nav aria-label="Seções"><a href="#portfolio">Portfólio</a><a href="#catalogos">Catálogos</a><a href="#duvidas">Dúvidas</a></nav>
    <button class="botao vazado menor" data-agendar="${catalogo}">Agendar</button></div></header>
  <main>${miolo}</main>
  <footer><div class="faixa"><p>Todos os direitos reservados<br>${estudio.cidade} - MG<br><b>Marcos Junio Ink</b></p>
    <div><a ${externo} data-insta href="https://www.instagram.com/${estudio.instagram}">Instagram</a><a href="#privacidade">Privacidade</a></div></div></footer>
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

const capa = (c, alt = '') => `<img src="fotos/${c.capa}-720.webp" srcset="fotos/${c.capa}-720.webp 720w, fotos/${c.capa}.webp 1080w" sizes="(min-width:680px) 550px, calc(100vw - 40px)" width="1080" height="1350" loading="lazy" decoding="async" alt="${esc(alt)}">`;
// A arte já traz nome e valor: o card é só ela, com o botão por cima.
const cardCatalogo = (c) => `<a class="capa-cat" href="#catalogo-${c.id}">${capa(c, `${c.nome}, ${reais(c)}. ${c.texto}`)}<span class="botao">Ver catálogo</span></a>`;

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
    return moldura(`
      <section class="capa faixa" id="inicio">
        <div class="capa-foto">${estudio.foto ? `<img src="fotos/${esc(estudio.foto)}" alt="${estudio.nome}" width="829" height="900" fetchpriority="high">` : foto(estudio.capa, achar(tattoos, estudio.capa).nome, 'fetchpriority="high"')}</div>
        <div><h1 tabindex="-1">${estudio.nome}</h1><p>Tatuador em ${estudio.cidade}. Blackwork, floral e geometria.</p>
          <div class="acoes"><a class="botao" href="#catalogos">Ver catálogos</a><button class="botao vazado" data-agendar="">Agendar horário</button></div></div>
      </section>
      <section id="portfolio" data-secao><div class="faixa titulo"><h2>Portfólio</h2>${setas('portfolio-fotos')}</div>
        <div class="trilho fotos" id="portfolio-fotos" tabindex="0" aria-label="Fotos do portfólio">${portfolio.map((id) => foto(id, achar(tattoos, id).nome)).join('')}</div></section>
      ${secaoDepoimentos()}
      <section id="catalogos" data-secao><div class="faixa"><h2>Catálogos disponíveis</h2><p class="intro">Escolha pelo valor e marque seu horário.</p>
        </div>
        <div class="lista-cat">${catalogos.map(cardCatalogo).join('')}</div>
        </section>
      ${secaoDuvidas()}
      <section><div class="faixa"><div class="fecho"><h2>Vamos criar sua próxima tattoo?</h2>
        <a class="botao" ${externo} data-zap="fecho" href="${zap(OI)}">Chamar no WhatsApp</a></div></div></section>`, OI);
  },
  catalogo(c) {
    const lista = tattoosDe(c);
    const topo = `<a class="voltar" href="#catalogos">${seta('M15 5l-7 7 7 7')}Catálogos</a><h1 tabindex="-1">${esc(c.nome)}</h1>${valor(c)}`;
    const msg = `Oi, Marcos! Vi o ${c.nome} (${reais(c)}) e quero ver os projetos.`;
    // Enquanto os desenhos não chegam, o catálogo leva para a conversa.
    if (!lista.length) return moldura(`<div class="faixa abre"><div>${topo}<p>${esc(c.texto)} Me chame que eu te mostro.</p>
        <div class="acoes"><a class="botao" ${externo} data-zap="projetos" data-c="${c.id}" href="${zap(msg)}">Ver projetos no WhatsApp</a>
          <button class="botao vazado" data-agendar="${c.id}">Agendar horário</button></div></div></div>
      <div class="lista-cat"><div class="capa-cat">${capa(c)}</div></div>`, msg, c.id);
    return moldura(`<div class="faixa abre curto">${topo}</div>
      <div class="faixa titulo passar"><p aria-live="polite"><span id="posicao">1</span> de ${lista.length}</p>${c.regras ? `<button class="regras" data-regras="${c.id}">Regras</button>` : ''}${setas('carrossel')}</div>
      <div class="carrossel" id="carrossel" tabindex="0" aria-label="Tattoos do ${esc(c.nome)}">${lista.map((t) => `<article data-slide="${t.id}">
        <img src="fotos/${t.id}.webp" alt="${esc(nomeTattoo(t))}" width="720" height="1080" loading="lazy" decoding="async">
        <button class="botao" data-agendar="${c.id}/${t.id}">Agendar esta tattoo</button></article>`).join('')}</div>
      <section><div class="faixa"><div class="fecho"><h2>Não achou a sua?</h2><a class="botao" ${externo} data-zap="fecho" data-c="${c.id}" href="${zap(`Oi, Marcos! Vi o ${c.nome} e tenho uma ideia de tatuagem.`)}">Contar minha ideia</a></div></div></section>`, msg, c.id);
  },
  privacidade() {
    const msg = 'Oi, Marcos! Quero apagar meus dados da sua página.';
    return moldura(`<article class="faixa leitura"><a class="voltar" href="#inicio">${seta('M15 5l-7 7 7 7')}Voltar</a><h1 tabindex="-1">Como uso seus dados</h1>
      <h2>O que guardo</h2><p>Seu nome, seu WhatsApp, as seções, os catálogos e as tattoos que você abriu, o tempo em cada tela, o dia e o horário que você escolheu, os toques nos botões, de qual anúncio ou site você veio e se usou celular ou computador.</p>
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

// O WhatsApp flutuante e o balão saem de cima das capas: ali ficam o preço e o "Ver catálogo".
const capasEmbaixo = new Set();
const olheiroCapas = new IntersectionObserver((lista) => {
  for (const x of lista) capasEmbaixo[x.isIntersecting ? 'add' : 'delete'](x.target);
  document.body.classList.toggle('sobre-capa', capasEmbaixo.size > 0);
}, { rootMargin: '-82% 0px 0px 0px' });

let telaAtual = null;
function mostrar() {
  const rota = location.hash.slice(1) || 'inicio';
  const c = rota.startsWith('catalogo-') ? achar(catalogos, rota.slice(9)) : null;
  if (c && !dentro) {
    // Ver catálogo pede cadastro. A página inicial fica atrás do pop-up.
    if (telaAtual !== 'inicio') desenhar('inicio');
    history.replaceState(null, '', '#catalogos');
    return pedirCadastro(rota);
  }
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
    if (c.regras && !memoria.ler(`regras-${c.id}`)) abrirMural(c);
    acompanharSlides(c.id);
  }
  if (!dentro && !primeira && nome === 'inicio') pedirCadastro(destino);
}
function desenhar(nome, item) {
  if (nome !== 'inicio') dica = false;
  if (mural.open) mural.close();
  olheiro.disconnect();
  olheiroCapas.disconnect();
  capasEmbaixo.clear();
  document.body.classList.remove('sobre-capa');
  clearTimeout(parado);
  app.innerHTML = telas[nome](item);
  telaAtual = nome;
  for (const s of app.querySelectorAll('[data-secao]')) olheiro.observe(s);
  for (const c of app.querySelectorAll('.capa-cat')) olheiroCapas.observe(c);
}

/* ---------- Carrossel ---------- */
let parado, slideAtual = null, vendo = null, noCatalogo = null;
const inicioDe = (slide) => slide.offsetLeft - slide.parentElement.firstElementChild.offsetLeft;
const irPara = (slide) => slide.parentElement.scrollTo({ left: inicioDe(slide) });
function aoPassar() {
  const trilho = document.getElementById('carrossel');
  if (!trilho) return;
  const cards = [...trilho.children];
  const longe = (c) => Math.abs(inicioDe(c) - trilho.scrollLeft);
  const s = cards.reduce((a, b) => (longe(b) < longe(a) ? b : a)), i = cards.indexOf(s);
  if (s === slideAtual) return;
  slideAtual = s;
  document.getElementById('posicao').textContent = i + 1;
  app.querySelector('[data-rolar="-1"]').disabled = i === 0;
  app.querySelector('[data-rolar="1"]').disabled = i === cards.length - 1;
  // Só conta como "viu" quem para no card, não quem passa por ele.
  clearTimeout(parado);
  if (mural.open) return;
  parado = setTimeout(() => {
    const id = s.dataset.slide;
    if (vendo !== id) { vendo = id; rastreio.abrir('tattoo', { catalogo: noCatalogo, tattoo: id }); }
  }, 700);
}
function acompanharSlides(id) {
  noCatalogo = id;
  slideAtual = vendo = null;
  const trilho = document.getElementById('carrossel');
  if (!trilho) return;
  trilho.onscroll = aoPassar;
  aoPassar();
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
  const rg = alvo('[data-regras]');
  if (rg) return abrirMural(achar(catalogos, rg.dataset.regras));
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
  const dv = alvo('[data-duvida]');
  if (dv) { if (dentro) rastreio.marcar('duvida', { valor: dv.dataset.duvida }); perguntar(dv.dataset.duvida); }
});
addEventListener('hashchange', mostrar);

function visitanteNovo() {
  mostrar();
  // Um respiro para a pessoa ver de quem é a página antes do pop-up.
  if (telaAtual === 'inicio') setTimeout(function pedir() {
    if (dentro || telaAtual !== 'inicio') return;
    if (calendario.aberta) setTimeout(pedir, 1000); else pedirCadastro(destino);
  }, 1500);
}
if (memoria.ler('visitante')) {
  // Quem volta vê a página na hora; os passos ficam na fila até a sessão chegar.
  dentro = true;
  rastreio.ligar();
  mostrar();
  pedirSessao().then(rastreio.iniciar, (e) => {
    // Cadastro apagado: pede de novo. Falha de rede: segue sem rastrear.
    rastreio.desligar();
    if (e.status === 404 || e.status === 400) { memoria.apagar('visitante'); dentro = false; visitanteNovo(); }
  });
} else {
  visitanteNovo();
  api.abertura({ origem: contexto.origem || '' }).catch(() => {});
}
