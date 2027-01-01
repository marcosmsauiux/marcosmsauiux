import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { analisar, resumir } from '../public/js/interesse.js';
import { estudio, catalogos, tattoos, achar } from '../public/js/catalogo.js';
import { horariosDe, mensagemPedido } from '../public/js/agenda.js';
import { mensagem } from '../public/js/painel.js';

const lead = (...eventos) => ({ nome: 'Ana Souza', criado_em: '2027-01-01', sessoes: [{ fim: '2027-01-01', eventos: eventos.map((e) => ({ ms: 0, ...e })) }] });

test('tempo longo sozinho não deixa ninguém quente', () => {
  const a = analisar(lead({ tipo: 'tattoo', tattoo: 'buque', ms: 3_600_000 }));
  assert.equal(a.pontos, 20);
  assert.equal(a.temperatura, 'Frio');
});

test('pedido e agenda pesam mais que tempo na preferência', () => {
  const a = analisar(lead(
    { tipo: 'tattoo', tattoo: 'gnomo', ms: 40_000 },
    { tipo: 'tattoo', tattoo: 'buque', ms: 5000 }, { tipo: 'agenda', tattoo: 'buque' },
    { tipo: 'horario', valor: '2027-01-05_1400' }, { tipo: 'whatsapp', tattoo: 'buque', catalogo: 'combo-3' }));
  assert.equal(a.pecas[0].id, 'buque');
  assert.equal(a.catalogos[0].id, 'combo-3');
  assert.equal(a.temperatura, 'Quente');
  assert.match(mensagem({ nome: 'Ana' }, a, 0, 7), /Você pediu 05\/01 às 14:00/);
});

test('agenda só oferece dia aberto e o pedido sai com data por extenso', () => {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  assert.deepEqual(horariosDe(d), [], 'hoje fica fora pela antecedência');
  d.setDate(d.getDate() + 7 - d.getDay() + 7);
  assert.deepEqual(horariosDe(d), [], 'domingo fechado');
  d.setDate(d.getDate() + 1);
  assert.ok(horariosDe(d).length, 'segunda aberta');
  assert.deepEqual(horariosDe(new Date(d.getFullYear() + 1, 5, 1)), [], 'longe demais');
  const m = mensagemPedido({ assunto: 'a tattoo "Buquê"', dia: '2027-01-05', hora: '14:00', nome: 'Ana' });
  assert.match(m, /Aqui é Ana\. Quero agendar a tattoo "Buquê"\./);
  assert.match(m, /Dia: terça-feira, 5 de janeiro de 2027\nHorário: 14:00/);
});

test('cada linha do resumo diz quem são as pessoas, com quem chamou primeiro', () => {
  const agora = +new Date('2027-01-02');
  const a = { ...lead({ tipo: 'tattoo', tattoo: 'buque', ms: 60_000 }), id: 'a' };
  const b = { ...lead({ tipo: 'tattoo', tattoo: 'buque', ms: 5000 }, { tipo: 'whatsapp', tattoo: 'buque' }), id: 'b' };
  for (const l of [a, b]) l.analise = analisar(l);
  const r = resumir({ leads: [a, b], aberturas: 5, dias: 30 }, agora);
  assert.deepEqual(r.pecas[0].quem.map((q) => [q.lead.id, q.ms]), [['b', 5000], ['a', 60_000]]);
  assert.deepEqual(r.funil.map((e) => [e.total, e.quem.length]), [[5, 0], [2, 2], [0, 0], [0, 0], [1, 1]]);
});

test('mensagem cita só o que a pessoa pediu, nunca o tempo', () => {
  const l = lead({ tipo: 'tattoo', tattoo: 'gnomo', ms: 90_000 });
  const m = mensagem(l, analisar(l), 10, 7, new Date('2027-01-01T15:00:00Z'));
  assert.match(m, /^Oi, Ana!/);
  assert.match(m, /10% de desconto para você, fechando até 08\/01/);
  assert.doesNotMatch(m, /Gnomo|\d ?min\b|segundos/);
});

test('todo item do catálogo tem foto e catálogo válidos', () => {
  for (const t of tattoos) {
    for (const c of t.catalogos || []) assert.ok(achar(catalogos, c), t.id);
    assert.ok(existsSync(new URL(`../public/fotos/${t.id}.webp`, import.meta.url)), t.id);
    assert.match(t.id, /^[a-z0-9_-]{1,60}$/);
  }
  for (const c of catalogos) {
    assert.ok(c.preco > 0, c.id);
    for (const f of c.inteira ? [c.capa, c.capa + '-720'] : [c.capa]) assert.ok(existsSync(new URL(`../public/fotos/${f}.webp`, import.meta.url)), f);
  }
  assert.equal(new Set(tattoos.map((t) => t.id)).size, tattoos.length);
});

test('a foto de capa é pré-carregada no index', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(`href="fotos/${estudio.foto || estudio.capa + '.webp'}"`));
});
