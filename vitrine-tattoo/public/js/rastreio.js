// Conta tempo de atenção real: para quando a aba some ou a pessoa larga o celular.
const PARADO = 45_000;
const ENVIO = 10_000;
const NOVA_VISITA = 30 * 60_000;

export function criarRastreio(api, renovar) {
  let sessao = null, tela = null, fila = [], ultimoToque = 0, antes = 0, sumiuEm = 0, enviando = false, ligado = false;

  const novoId = () => crypto.randomUUID();
  const pendentes = () => {
    const t = tela && tela.ms - tela.enviado > 500 || tela && tela.enviado < 0 ? [tela] : [];
    return [...fila, ...t].slice(0, 50).map(({ enviado, ...e }) => ({ ...e, ms: Math.round(e.ms || 0) }));
  };
  function confirmar(lote) {
    const idade = new Map(lote.map((e) => [e.id, e.ms]));
    fila = fila.filter((e) => idade.get(e.id) !== Math.round(e.ms || 0));
    if (tela && idade.has(tela.id)) tela.enviado = idade.get(tela.id);
  }
  async function enviar() {
    const lote = pendentes();
    if (!sessao || !lote.length || enviando) return;
    enviando = true;
    try { await api.eventos({ sessao, eventos: lote }); confirmar(lote); }
    catch (e) { if (e.status === 400 || e.status === 404) confirmar(lote); }
    finally { enviando = false; }
  }
  function medir() {
    const agora = performance.now();
    if (tela && document.visibilityState === 'visible' && agora - ultimoToque < PARADO)
      tela.ms += Math.min(agora - antes, 2000);
    antes = agora;
  }
  function despedir() {
    medir();
    const lote = pendentes();
    // Não tira da fila: se o navegador voltar, reenvia. O id repetido não duplica.
    if (sessao && lote.length) api.despedida({ sessao, eventos: lote });
  }

  for (const ev of ['pointerdown', 'keydown', 'scroll', 'touchmove'])
    addEventListener(ev, () => { ultimoToque = performance.now(); }, { passive: true, capture: true });
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') { sumiuEm = Date.now(); return despedir(); }
    antes = ultimoToque = performance.now();
    if (sessao && sumiuEm && Date.now() - sumiuEm > NOVA_VISITA) {
      const { tipo, catalogo, tattoo } = tela || {};
      const nova = await renovar().catch(() => null);
      if (nova) { fila = []; tela = null; sessao = nova; if (tipo) abrir(tipo, { catalogo, tattoo }); }
    }
  });
  addEventListener('pagehide', despedir);
  setInterval(medir, 1000);
  setInterval(enviar, ENVIO);

  function abrir(tipo, { catalogo = null, tattoo = null } = {}) {
    if (!ligado) return;
    medir();
    if (tela) fila.push(tela);
    antes = ultimoToque = performance.now();
    tela = { id: novoId(), tipo, catalogo, tattoo, ms: 0, enviado: -1 };
    enviar();
  }
  return {
    ligar() { ligado = true; },
    desligar() { ligado = false; sessao = tela = null; fila = []; },
    iniciar(id) { ligado = true; sessao = id; enviar(); },
    abrir,
    marcar(tipo, { catalogo = null, tattoo = null, valor = null } = {}) {
      if (!ligado) return;
      fila.push({ id: novoId(), tipo, catalogo, tattoo, valor, ms: 0 });
      // O toque no WhatsApp tira a pessoa da página: manda já, pelo caminho que sobrevive à saída.
      if (tipo === 'whatsapp' || tipo === 'instagram') despedir(); else enviar();
    },
  };
}
