// Só para a demonstração: mesmo contrato da API, guardado neste navegador.
import { tattoos, achar } from './catalogo.js';

const K = 'vitrine-demo-3';
let mem;
const ler = () => { if (mem) return mem; try { mem = JSON.parse(localStorage.getItem(K)); } catch { /* sem armazenamento */ } return mem ||= semente(); };
const gravar = () => { try { localStorage.setItem(K, JSON.stringify(mem)); } catch { /* idem */ } };
const id = () => crypto.randomUUID();
const erro = (status, m) => Object.assign(new Error(m), { status });

function semente() {
  const agora = Date.now();
  const daqui = new Date(agora + 6 * 864e5);
  const pedido = `${daqui.getFullYear()}-${String(daqui.getMonth() + 1).padStart(2, '0')}-${String(daqui.getDate()).padStart(2, '0')}_1400`;
  // [nome, número, ofertas, horas atrás, origem, anúncio, passos [tipo, alvo, segundos]]
  const base = [
    ['Exemplo Ana', '5537900000001', true, 3, 'instagram', 'video-1', [['inicio', null, 9], ['secao', 'depoimentos', 0], ['catalogo', 'antebraco', 38], ['tattoo', 'beija-flor', 71], ['curtiu', 'beija-flor', 0], ['agenda', 'beija-flor', 0], ['horario', 'beija-flor', 0], ['tattoo', 'buque', 26], ['whatsapp', 'beija-flor', 0]]],
    ['Exemplo Bruno', '5537900000002', true, 20, 'instagram', 'video-1', [['inicio', null, 14], ['catalogo', 'antebraco', 52], ['tattoo', 'lobo-geometrico', 64], ['curtiu', 'lobo-geometrico', 0], ['tattoo', 'olho-geometrico', 33], ['curtiu', 'olho-geometrico', 0], ['agenda', 'olho-geometrico', 0]]],
    ['Exemplo Carla', '5537900000003', false, 30, 'facebook', 'foto-2', [['inicio', null, 6], ['catalogo', 'costas-mao-pescoco', 21], ['tattoo', 'fases-da-lua', 45], ['curtiu', 'fases-da-lua', 0]]],
    ['Exemplo Diego', '5537900000004', true, 52, 'google', null, [['inicio', null, 11], ['catalogo', 'fechamento', 17]]],
  ];
  return {
    aberturas: 9,
    leads: base.map(([nome, whatsapp, ofertas, h, origem, anuncio, passos]) => {
      let t = agora - h * 36e5;
      const inicio = t;
      const eventos = passos.map(([tipo, alvo, s]) => {
        const e = { id: id(), tipo, catalogo: tipo === 'catalogo' ? alvo : achar(tattoos, alvo)?.catalogo || null,
          tattoo: achar(tattoos, alvo) ? alvo : null, valor: tipo === 'secao' ? alvo : tipo === 'horario' ? pedido : null, ms: s * 1000, em: new Date(t).toISOString() };
        t += s * 1000 + 1000;
        return e;
      });
      return { id: id(), nome, whatsapp, aceita_ofertas: ofertas, status: 'novo', criado_em: new Date(inicio).toISOString(),
        sessoes: [{ id: id(), inicio: new Date(inicio).toISOString(), fim: new Date(t).toISOString(), origem, campanha: null, anuncio, dispositivo: 'celular', eventos }] };
    }),
  };
}

function abrir(lead, b) {
  const s = lead.sessoes.at(-1);
  const agora = new Date().toISOString();
  if (s && Date.now() - new Date(s.fim) < 18e5) { s.fim = agora; return s.id; }
  const nova = { id: id(), inicio: agora, fim: agora, origem: b.origem, campanha: b.campanha, anuncio: b.anuncio, dispositivo: b.dispositivo, eventos: [] };
  lead.sessoes.push(nova);
  return nova.id;
}
function receber({ sessao, eventos }) {
  const s = ler().leads.flatMap((l) => l.sessoes).find((x) => x.id === sessao);
  if (!s) throw erro(404, 'Sessão não encontrada');
  s.fim = new Date().toISOString();
  for (const e of eventos) {
    const ja = s.eventos.find((x) => x.id === e.id);
    if (ja) ja.ms = Math.max(ja.ms, e.ms); else s.eventos.push({ ...e, em: s.fim });
  }
  gravar();
}

export const api = {
  async abertura() { ler().aberturas++; gravar(); },
  async entrar(b) {
    let w = b.whatsapp.replace(/\D/g, '');
    if (w.length === 13 && w.startsWith('55')) w = w.slice(2);
    const nome = b.nome.trim();
    if (nome.length < 2) throw erro(400, 'Escreva seu nome.');
    if (!/^[1-9][1-9]9\d{8}$/.test(w)) throw erro(400, 'Confira o WhatsApp: DDD e 9 números.');
    let l = ler().leads.find((x) => x.whatsapp === '55' + w);
    if (!l) ler().leads.push(l = { id: id(), whatsapp: '55' + w, status: 'novo', criado_em: new Date().toISOString(), sessoes: [] });
    Object.assign(l, { nome, aceita_ofertas: b.ofertas });
    const sessao = abrir(l, b);
    gravar();
    return { visitante: l.id, sessao };
  },
  async sessao(b) {
    const l = ler().leads.find((x) => x.id === b.visitante);
    if (!l) throw erro(404, 'Cadastro não encontrado');
    return { sessao: abrir(l, b) };
  },
  async eventos(b) { receber(b); },
  despedida(b) { try { receber(b); } catch { /* sessão apagada */ } },
  async painel(dias) { return structuredClone({ dias, aberturas: ler().aberturas, leads: ler().leads }); },
  async mudar({ lead, acao, status }) {
    const d = ler();
    if (acao === 'apagar') d.leads = d.leads.filter((l) => l.id !== lead);
    else d.leads.find((l) => l.id === lead).status = status;
    gravar();
  },
};
