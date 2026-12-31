import { api } from './api.js';
import { criarRastreio } from './rastreio.js';
import { estudio, catalogos, tattoos, portfolio, depoimentos, duvidas, quando, achar, linkWhats } from './catalogo.js';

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
const OI = 'Oi, Marcos! Vi sua página e quero fazer uma tatuagem.';
const valor = (c) => (c.preco == null
  ? '<p class="preco"><b>Valor sob consulta</b></p>'
  : `<p class="preco"><span>A partir de${c.exemplo ? ' (exemplo)' : ''}</span><b>${c.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}</b></p>`);
const contar = (c) => tattoos.filter((t) => t.catalogo === c.id).length;

/* ---------- Pop-up de cadastro ---------- */
const popup = document.createElement('dialog');
popup.id = 'cadastro';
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
      curtidas = new Set(); prazo = null; memoria.apagar('curtidas'); memoria.apagar('quando');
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

/* ---------- Telas ---------- */
const moldura = (miolo, msg, catalogo = '', tattoo = '') => `
  <header class="topo"><div class="faixa"><a class="marca-nome" href="#inicio">${estudio.nome}</a>
    <nav aria-label="Seções"><a href="#portfolio">Portfólio</a><a href="#catalogos">Catálogos</a><a href="#sobre">Sobre</a><a href="#duvidas">Dúvidas</a></nav>
    <a class="botao vazado menor" ${externo} data-zap="topo" data-c="${catalogo}" data-t="${tattoo}" href="${zap(msg)}">WhatsApp</a></div></header>
  <main>${miolo}</main>
  <footer><div class="faixa"><span>${estudio.nome}, ${estudio.cidade}, MG</span><a ${externo} data-insta href="https://www.instagram.com/${estudio.instagram}">Instagram</a>
    <a href="#privacidade">Privacidade</a></div></footer>`;

const cartao = (t) => `<a href="#tattoo-${t.id}" class="${curtidas.has(t.id) ? 'curtida' : ''}">${foto(t.id, t.nome)}<span>${esc(t.nome)}</span></a>`;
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
    const retrato = estudio.foto
      ? `<img src="fotos/${esc(estudio.foto)}" alt="${estudio.nome}">`
      : estudio.rascunho ? espaco('Sua foto', 'De preferência tatuando, na vertical') : '';
    return moldura(`
      <section class="capa faixa" id="inicio">
        <div class="capa-foto">${estudio.foto ? `<img src="fotos/${esc(estudio.foto)}" alt="${estudio.nome}">` : foto(estudio.capa, achar(tattoos, estudio.capa).nome, 'fetchpriority="high"')}</div>
        <div><h1 tabindex="-1">${estudio.nome}</h1><p>Tatuador em ${estudio.cidade}. Blackwork, floral e geometria.</p>
          <div class="acoes"><a class="botao" href="#catalogos">Ver catálogos</a><a class="botao vazado" ${externo} data-zap="capa" href="${zap(OI)}">Agendar pelo WhatsApp</a></div></div>
      </section>
      <section id="portfolio" data-secao><div class="faixa titulo"><h2>Portfólio</h2><div class="setas"><button data-rolar="-1" aria-label="Fotos anteriores">${seta('M15 5l-7 7 7 7')}</button><button data-rolar="1" aria-label="Próximas fotos">${seta('M9 5l7 7-7 7')}</button></div></div>
        <div class="trilho fotos" tabindex="0" aria-label="Fotos do portfólio">${portfolio.map((id) => `<a href="#tattoo-${id}">${foto(id, achar(tattoos, id).nome)}</a>`).join('')}</div></section>
      ${secaoDepoimentos()}
      <section id="catalogos" data-secao><div class="faixa"><h2>Catálogos disponíveis</h2><p class="intro">Escolha pelo valor e pela região. Dentro de cada um estão as tattoos.</p>
        <div class="lista-cat">${catalogos.map((c) => `<article>
          <a class="cat-foto" href="#catalogo-${c.id}" tabindex="-1" aria-hidden="true">${foto(c.capa, '')}</a>
          <div><h3>${esc(c.nome)}</h3><p>${esc(c.texto)}</p>${valor(c)}
          <a class="botao" href="#catalogo-${c.id}">Ver ${contar(c)} tattoos</a>
          <a class="botao simples" ${externo} data-zap="catalogo" data-c="${c.id}" href="${zap(`Oi, Marcos! Quero agendar uma tattoo do catálogo ${c.nome}.`)}">Agendar este catálogo</a></div></article>`).join('')}</div>
        ${minhas.length ? `<h2 class="curtidas-titulo">Suas curtidas</h2><div class="grade">${minhas.map(cartao).join('')}</div>` : ''}</div></section>
      <section class="banda" id="sobre" data-secao><div class="faixa sobre ${retrato ? '' : 'so-texto'}">${retrato}<div><h2>Sobre mim</h2>
        <p>Sou ${estudio.nome}, tatuador em ${estudio.cidade}, Minas Gerais. Trabalho com blackwork, floral e geometria.</p>
        <p>Você escolhe uma referência no catálogo, me conta a região e o tamanho, e eu passo o orçamento pelo WhatsApp.</p>
        <a class="botao vazado" ${externo} data-insta href="https://www.instagram.com/${estudio.instagram}">Ver meu Instagram</a></div></div></section>
      ${secaoDuvidas()}
      <section><div class="faixa"><div class="fecho"><h2>${minhas.length ? 'Peça orçamento das que você curtiu' : 'Vamos criar sua próxima tattoo?'}</h2>
        <a class="botao" ${externo} data-zap="fecho" href="${zap(msg)}">${minhas.length ? 'Enviar minhas curtidas' : 'Chamar no WhatsApp'}</a></div></div></section>`, msg);
  },
  catalogo(c) {
    const msg = `Oi, Marcos! Vi o catálogo ${c.nome} e quero fazer uma tatuagem.`;
    return moldura(`<div class="faixa abre"><a class="voltar" href="#catalogos">${seta('M15 5l-7 7 7 7')}Catálogos</a><h1 tabindex="-1">${esc(c.nome)}</h1><p>${esc(c.texto)}</p>${valor(c)}</div>
      <div class="faixa grade">${tattoos.filter((t) => t.catalogo === c.id).map(cartao).join('')}</div>
      <section><div class="faixa"><div class="fecho"><h2>Não achou a sua?</h2><a class="botao" ${externo} data-zap="fecho" data-c="${c.id}" href="${zap(msg)}">Contar minha ideia</a></div></div></section>`, msg, c.id);
  },
  tattoo(t) {
    const c = achar(catalogos, t.catalogo);
    const irmas = tattoos.filter((x) => x.catalogo === t.catalogo);
    const i = irmas.indexOf(t), prox = irmas[(i + 1) % irmas.length], ant = irmas[(i - 1 + irmas.length) % irmas.length];
    const msg = `Oi, Marcos! Quero a tattoo "${t.nome}", do catálogo ${c.nome}.`;
    return moldura(`<div class="faixa"><a class="voltar" href="#catalogo-${c.id}">${seta('M15 5l-7 7 7 7')}${esc(c.nome)}</a></div>
      <article class="faixa peca">${foto(t.id, t.nome, '')}
      <div class="texto"><h1 tabindex="-1">${esc(t.nome)}</h1>
        ${t.local ? `<p>Feita em: ${esc(t.local.toLowerCase())}</p>` : ''}${valor(c)}
        <a class="botao" ${externo} data-zap="peca" data-c="${c.id}" data-t="${t.id}" href="${zap(msg)}">Quero esta tattoo</a>
        <button class="botao vazado" id="curtir" aria-pressed="${curtidas.has(t.id)}">${curtidas.has(t.id) ? 'Curtida' : 'Curtir'}</button>
        <fieldset class="quando"><legend>Para quando você quer tatuar?</legend>${quando.map((q) =>
          `<button type="button" data-quando="${q.id}" aria-pressed="${prazo === q.id}">${q.nome}</button>`).join('')}</fieldset>
        <div class="par"><a class="voltar" href="#tattoo-${ant.id}">Anterior</a><a class="voltar" href="#tattoo-${prox.id}">Próxima</a></div>
      </div></article>`, msg, c.id, t.id);
  },
  privacidade() {
    const msg = 'Oi, Marcos! Quero apagar meus dados da sua página.';
    return moldura(`<article class="faixa leitura"><a class="voltar" href="#inicio">${seta('M15 5l-7 7 7 7')}Voltar</a><h1 tabindex="-1">Como uso seus dados</h1>
      <h2>O que guardo</h2><p>Seu nome, seu WhatsApp, as seções, os catálogos e as tattoos que você abriu, o tempo em cada tela, suas curtidas, os toques nos botões, de qual anúncio ou site você veio e se usou celular ou computador.</p>
      <h2>Quando começa</h2><p>Só depois que você preenche o cadastro. Antes disso, a página apenas soma uma visita anônima no total do dia.</p>
      <h2>Para que uso</h2><p>Para entender do que você gosta e te atender. Mensagens com desconto só vão para quem marcou essa opção.</p>
      <h2>Quem vê</h2><p>Só eu, ${estudio.nome}. Não vendo nem repasso seus dados para outras empresas. Eles ficam no serviço de hospedagem que mantém esta página no ar.</p>
      <h2>Como sair</h2><p>Peça pelo WhatsApp e eu apago tudo. Também dá para pedir uma cópia, corrigir algo ou parar de receber ofertas.</p>
      <a class="botao" ${externo} href="${zap(msg)}">Pedir para apagar meus dados</a></article>`, OI);
  },
};
function seta(d) { return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`; }

/* ---------- Navegação ---------- */
const SECOES = ['portfolio', 'depoimentos', 'catalogos', 'sobre', 'duvidas'];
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
  const nome = item ? tipo : rota === 'privacidade' ? 'privacidade' : 'inicio';
  const primeira = telaAtual === null;
  const chave = item ? rota : nome;
  if (telaAtual !== chave) {
    desenhar(nome, item);
    telaAtual = chave;
    rastreio.abrir(nome, { catalogo: tipo === 'catalogo' && item ? id : item?.catalogo, tattoo: tipo === 'tattoo' && item ? id : null });
    if (!primeira) app.querySelector('h1')?.focus({ preventScroll: true });
  }
  if (nome === 'inicio' && SECOES.includes(rota)) document.getElementById(rota)?.scrollIntoView();
  else scrollTo(0, 0);
}
function desenhar(nome, item) {
  olheiro.disconnect();
  app.innerHTML = telas[nome](item);
  telaAtual = nome;
  for (const s of app.querySelectorAll('[data-secao]')) olheiro.observe(s);
}

app.addEventListener('click', (ev) => {
  const alvo = (s) => ev.target.closest(s);
  // Tocar de novo no mesmo link (mesmo hash) também precisa funcionar.
  const a = alvo('a[href^="#"]');
  if (a && a.getAttribute('href') === location.hash) { ev.preventDefault(); return mostrar(); }
  const z = alvo('[data-zap]');
  if (z && dentro) rastreio.marcar('whatsapp', { catalogo: z.dataset.c || null, tattoo: z.dataset.t || null, valor: z.dataset.zap });
  if (alvo('[data-insta]') && dentro) rastreio.marcar('instagram');
  const r = alvo('[data-rolar]');
  if (r) { const t = app.querySelector('.fotos'); t.scrollBy({ left: r.dataset.rolar * t.clientWidth * .8 }); }
  const t = achar(tattoos, (telaAtual || '').replace('tattoo-', ''));
  const curtir = alvo('#curtir');
  if (curtir && t) {
    const sim = !curtidas.has(t.id);
    curtidas[sim ? 'add' : 'delete'](t.id);
    memoria.gravar('curtidas', [...curtidas]);
    curtir.setAttribute('aria-pressed', sim);
    curtir.textContent = sim ? 'Curtida' : 'Curtir';
    rastreio.marcar(sim ? 'curtiu' : 'descurtiu', { catalogo: t.catalogo, tattoo: t.id });
  }
  const dv = alvo('[data-duvida]');
  if (dv) { if (dentro) rastreio.marcar('duvida', { valor: dv.dataset.duvida }); perguntar(dv.dataset.duvida); }
  const q = alvo('[data-quando]');
  if (q) {
    prazo = q.dataset.quando;
    memoria.gravar('quando', prazo);
    for (const b of app.querySelectorAll('[data-quando]')) b.setAttribute('aria-pressed', b === q);
    rastreio.marcar('quando', { catalogo: t?.catalogo, tattoo: t?.id, valor: prazo });
  }
});
addEventListener('hashchange', mostrar);

function visitanteNovo() {
  mostrar();
  // Um respiro para a pessoa ver de quem é a página antes do pop-up.
  if (telaAtual === 'inicio') setTimeout(() => { if (!dentro && telaAtual === 'inicio') pedirCadastro(destino); }, 1500);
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
