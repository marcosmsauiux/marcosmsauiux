// Transforma os passos de um lead em temperatura e preferência. Função pura, sem tela.
import { tattoos, achar } from './catalogo.js';

export function analisar(lead) {
  const pecas = new Map(), cats = new Map();
  const soma = (mapa, id, campo, n) => {
    if (!id) return;
    const x = mapa.get(id) || { id, ms: 0, vezes: 0, agenda: false, whats: false };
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
    if (e.tipo === 'agenda') { abriuAgenda = true; soma(pecas, e.tattoo, 'agenda', true); soma(cats, cat, 'agenda', true); }
    if (e.tipo === 'horario') horario = e.valor;
    if (e.tipo === 'whatsapp') { whats++; soma(pecas, e.tattoo, 'whats', true); soma(cats, cat, 'whats', true); }
  }

  // Peso: ir para o WhatsApp > abrir a agenda > tempo olhando.
  const peso = (x) => x.ms / 1000 + (x.agenda ? 30 : 0) + (x.whats ? 60 : 0);
  const ordenar = (m) => [...m.values()].sort((a, b) => peso(b) - peso(a));
  const listaPecas = ordenar(pecas), listaCats = ordenar(cats);
  const msPecas = listaPecas.reduce((t, p) => t + p.ms, 0);

  const pontos = Math.min(100, Math.round(
    (whats ? 40 : 0) +
    (horario ? 30 : abriuAgenda ? 15 : 0) +
    Math.min(20, msPecas / 5000) +
    (sessoes.length > 1 ? 10 : 0)));
  return {
    pontos,
    temperatura: pontos >= 60 ? 'Quente' : pontos >= 25 ? 'Morno' : 'Frio',
    ms, whats, horario, abriuAgenda, visitas: sessoes.length,
    pecas: listaPecas, catalogos: listaCats,
    ultima: sessoes.at(-1)?.fim || lead.criado_em,
  };
}

export function resumir({ leads, aberturas, dias }, agora = Date.now()) {
  const desde = agora - dias * 864e5;
  const novos = leads.filter((l) => +new Date(l.criado_em) >= desde);
  const fez = (l, tipo) => l.sessoes.some((s) => s.eventos.some((e) => e.tipo === tipo));
  const quem = (l) => ({ lead: l, ms: l.analise.ms, agenda: l.analise.abriuAgenda, whats: l.analise.whats > 0 });
  const etapa = (nome, lista) => ({ nome, total: lista.length, quem: lista.map(quem) });
  const juntar = (chave) => {
    const m = new Map();
    for (const l of leads) for (const x of l.analise[chave]) {
      const y = m.get(x.id) || { id: x.id, ms: 0, quem: [] };
      y.ms += x.ms;
      y.quem.push({ lead: l, ms: x.ms, agenda: x.agenda, whats: x.whats });
      m.set(x.id, y);
    }
    // Dentro de cada linha, quem demonstrou mais interesse vem primeiro.
    for (const y of m.values()) y.quem.sort((a, b) => b.whats - a.whats || b.agenda - a.agenda || b.ms - a.ms);
    return [...m.values()].sort((a, b) => b.ms - a.ms);
  };
  return {
    funil: [
      { nome: 'Abriram a página', total: aberturas, quem: [] },
      etapa('Deixaram nome e WhatsApp', novos),
      etapa('Entraram num catálogo', novos.filter((l) => fez(l, 'catalogo'))),
      etapa('Abriram a agenda', novos.filter((l) => fez(l, 'agenda'))),
      etapa('Foram para o WhatsApp', novos.filter((l) => fez(l, 'whatsapp'))),
    ],
    pecas: juntar('pecas'), catalogos: juntar('catalogos'),
  };
}
