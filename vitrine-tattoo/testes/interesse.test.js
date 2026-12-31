import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { analisar } from '../public/js/interesse.js';
import { catalogos, tattoos, achar } from '../public/js/catalogo.js';
import { mensagem } from '../public/js/painel.js';

const lead = (...eventos) => ({ nome: 'Ana Souza', criado_em: '2027-01-01', sessoes: [{ fim: '2027-01-01', eventos: eventos.map((e) => ({ ms: 0, ...e })) }] });

test('tempo longo sozinho não deixa ninguém quente', () => {
  const a = analisar(lead({ tipo: 'tattoo', tattoo: 'buque', ms: 3_600_000 }));
  assert.equal(a.pontos, 20);
  assert.equal(a.temperatura, 'Frio');
});

test('pedido e curtida pesam mais que tempo na preferência', () => {
  const a = analisar(lead(
    { tipo: 'tattoo', tattoo: 'gnomo', ms: 40_000 },
    { tipo: 'tattoo', tattoo: 'buque', ms: 5000 }, { tipo: 'curtiu', tattoo: 'buque' },
    { tipo: 'quando', valor: 'este-mes' }, { tipo: 'whatsapp', tattoo: 'buque', catalogo: 'antebraco' }));
  assert.equal(a.pecas[0].id, 'buque');
  assert.equal(a.catalogos[0].id, 'antebraco');
  assert.equal(a.temperatura, 'Quente');
});

test('descurtir desfaz a curtida', () => {
  const a = analisar(lead({ tipo: 'curtiu', tattoo: 'buque' }, { tipo: 'descurtiu', tattoo: 'buque' }));
  assert.equal(a.curtidas.length, 0);
  assert.equal(a.pontos, 0);
});

test('mensagem cita só o que a pessoa curtiu, nunca o tempo', () => {
  const l = lead({ tipo: 'tattoo', tattoo: 'gnomo', ms: 90_000 });
  const m = mensagem(l, analisar(l), 10, 7, new Date('2027-01-01T15:00:00Z'));
  assert.match(m, /^Oi, Ana!/);
  assert.match(m, /10% de desconto para você, fechando até 08\/01/);
  assert.doesNotMatch(m, /Gnomo|min|segundos/);
});

test('todo item do catálogo tem foto e catálogo válidos', () => {
  for (const t of tattoos) {
    assert.ok(achar(catalogos, t.catalogo), t.id);
    assert.ok(existsSync(new URL(`../public/fotos/${t.id}.webp`, import.meta.url)), t.id);
    assert.match(t.id, /^[a-z0-9_-]{1,60}$/);
  }
  assert.equal(new Set(tattoos.map((t) => t.id)).size, tattoos.length);
});
