// Transforma os passos de um lead em temperatura e preferência. Função pura, sem tela.
import { tattoos, achar } from './catalogo.js';

export function analisar(lead) {
  const pecas = new Map(), cats = new Map();
  const soma = (mapa, id, campo, n) => {
    if (!id) return;
    const x = mapa.get(id) || { id, ms: 0, vezes: 0, curtiu: false, whats: false };
    if (typeof n === 'number') x[campo] += n; else x[campo] = n;
    mapa.set(id, x);
  };
  let ms = 0, whats = 0, horario = null, abriuAgenda = false;
  const sessoes = lead.sessoes || [];
  for (const s of sessoes) for (const e of s.eventos) {
    ms += e.ms;
    const cat = e.catalogo || achar(tattoos, e.tattoo)?.catalogo;
    if (e.tipo === 'tattoo') { soma(pecas, e.tattoo, 'ms', e.ms); soma(pecas, e.tattoo, 'vezes', 1); }
    if (e.tipo === 'catalogo') soma(cats, cat, 'vezes', 1);
    if (e.tipo === 'catalogo' || e.tipo === 'tattoo') soma(cats, cat, 'ms', e.ms);
    if (e.tipo === 'curtiu' || e.tipo === 'descurtiu') soma(pecas, e.tattoo, 'curtiu', e.tipo === 'curtiu');
    if (e.tipo === 'agenda') abriuAgenda = true;
    if (e.tipo === 'horario') horario = e.valor;
    if (e.tipo === 'whatsapp') { whats++; soma(pecas, e.tattoo, 'whats', true); soma(cats, cat, 'whats', true); }
  }
  const curtidas = [...pecas.values()].filter((p) => p.curtiu);
  for (const p of curtidas) soma(cats, achar(tattoos, p.id)?.catalogo, 'curtiu', true);

  // Peso: pedir contato > curtir > tempo olhando.
  const peso = (x) => x.ms / 1000 + (x.curtiu ? 30 : 0) + (x.whats ? 60 : 0);
  const ordenar = (m) => [...m.values()].sort((a, b) => peso(b) - peso(a));
  const listaPecas = ordenar(pecas), listaCats = ordenar(cats);
  const msPecas = listaPecas.reduce((t, p) => t + p.ms, 0);

  const pontos = Math.min(100, Math.round(
    (whats ? 40 : 0) +
    Math.min(30, curtidas.length * 15) +
    (horario ? 25 : abriuAgenda ? 12 : 0) +
    Math.min(20, msPecas / 5000) +
    (sessoes.length > 1 ? 10 : 0)));
  return {
    pontos,
    temperatura: pontos >= 60 ? 'Quente' : pontos >= 25 ? 'Morno' : 'Frio',
    ms, whats, horario, abriuAgenda, curtidas, visitas: sessoes.length,
    pecas: listaPecas, catalogos: listaCats,
    ultima: sessoes.at(-1)?.fim || lead.criado_em,
  };
}

export function resumir({ leads, aberturas, dias }, agora = Date.now()) {
  const desde = agora - dias * 864e5;
  const novos = leads.filter((l) => +new Date(l.criado_em) >= desde);
  const fez = (l, tipo) => l.sessoes.some((s) => s.eventos.some((e) => e.tipo === tipo));
  const conta = (tipo) => novos.filter((l) => fez(l, tipo)).length;
  const juntar = (chave) => {
    const m = new Map();
    for (const l of leads) for (const x of l.analise[chave]) {
      const y = m.get(x.id) || { id: x.id, ms: 0, pessoas: 0, curtidas: 0, whats: 0 };
      y.ms += x.ms; y.pessoas++; y.curtidas += x.curtiu ? 1 : 0; y.whats += x.whats ? 1 : 0;
      m.set(x.id, y);
    }
    return [...m.values()].sort((a, b) => b.ms - a.ms);
  };
  return {
    funil: [
      ['Abriram a página', aberturas],
      ['Deixaram nome e WhatsApp', novos.length],
      ['Entraram num catálogo', conta('catalogo')],
      ['Abriram a agenda', conta('agenda')],
      ['Foram para o WhatsApp', conta('whatsapp')],
    ],
    pecas: juntar('pecas'), catalogos: juntar('catalogos'),
  };
}
