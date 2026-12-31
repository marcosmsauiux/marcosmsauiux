// Precisa de um Postgres vazio em DATABASE_URL. Apaga e recria as tabelas: nunca aponte para produção.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID as uuid } from 'node:crypto';

if (!/\/teste($|\?)/.test(process.env.DATABASE_URL || ''))
  throw new Error('Os testes só rodam num banco chamado "teste".');
process.env.PAINEL_SENHA = 'senha-de-teste-123';
const { q, fechar } = await import('../lib/banco.js');
const { servidor } = await import('../dev.js');
let base;

const pedir = async (rota, corpo, { metodo = 'POST', cookie, texto } = {}) => {
  const r = await fetch(base + '/api/' + rota, {
    method: metodo,
    headers: { 'Content-Type': texto ? 'text/plain' : 'application/json', ...(cookie && { cookie }) },
    body: metodo === 'GET' ? undefined : JSON.stringify(corpo ?? {}),
  });
  return { status: r.status, corpo: await r.json().catch(() => null), cookie: r.headers.get('set-cookie') };
};
const entrar = async (extra = {}) =>
  (await pedir('entrar', { nome: 'Ana', whatsapp: '(37) 90000-0001', ofertas: true, ...extra })).corpo;
const logar = async () => (await pedir('login', { senha: 'senha-de-teste-123' })).cookie.split(';')[0];

before(async () => {
  const sql = await readFile(new URL('../banco/esquema.sql', import.meta.url), 'utf8');
  await q('drop table if exists eventos, sessoes, leads, aberturas, limites');
  await q(sql);
  await q(sql); // pode rodar duas vezes
  await new Promise((ok) => servidor.listen(0, ok));
  base = 'http://127.0.0.1:' + servidor.address().port;
});
beforeEach(() => q('truncate leads, aberturas, limites cascade'));
after(async () => { servidor.closeAllConnections(); servidor.close(); await fechar(); });

test('recusa nome e WhatsApp inválidos', async () => {
  assert.equal((await pedir('entrar', { nome: 'A', whatsapp: '37900000001' })).status, 400);
  for (const w of ['', '123', '3732210000', '0090000000', '379000000011'])
    assert.equal((await pedir('entrar', { nome: 'Ana', whatsapp: w })).status, 400, w);
});

test('mesmo número em formatos diferentes é a mesma pessoa', async () => {
  const a = await entrar();
  const b = await entrar({ whatsapp: '+55 37 90000-0001', ofertas: false });
  assert.equal(a.visitante, b.visitante);
  assert.equal((await q('select aceita_ofertas from leads'))[0].aceita_ofertas, false);
});

test('voltar logo continua a visita; depois de 30 minutos é outra', async () => {
  const { visitante, sessao } = await entrar();
  assert.equal((await pedir('sessao', { visitante })).corpo.sessao, sessao);
  await q("update sessoes set fim = now() - interval '31 minutes'");
  assert.notEqual((await pedir('sessao', { visitante })).corpo.sessao, sessao);
});

test('reenviar evento não duplica e o tempo nunca diminui', async () => {
  const { sessao } = await entrar();
  const e = { id: uuid(), tipo: 'tattoo', catalogo: 'floral', tattoo: 'buque', ms: 4000 };
  for (const ms of [4000, 9000, 6000])
    assert.equal((await pedir('eventos', { sessao, eventos: [{ ...e, ms }] }, { texto: true })).status, 204);
  assert.deepEqual(await q('select ms, tattoo from eventos'), [{ ms: 9000, tattoo: 'buque' }]);
});

test('uma sessão não altera evento de outra', async () => {
  const a = await entrar(), b = await entrar({ whatsapp: '37900000002' });
  const id = uuid();
  await pedir('eventos', { sessao: a.sessao, eventos: [{ id, tipo: 'inicio', ms: 1000 }] });
  await pedir('eventos', { sessao: b.sessao, eventos: [{ id, tipo: 'inicio', ms: 50000 }] });
  assert.deepEqual(await q('select sessao_id, ms from eventos'), [{ sessao_id: a.sessao, ms: 1000 }]);
});

test('descarta evento malformado, mantém a ordem e recusa sessão inexistente', async () => {
  const { sessao } = await entrar();
  const eventos = [{ id: 'x', tipo: 'inicio' }, { id: uuid(), tipo: 'hack' }, null,
    { id: uuid(), tipo: 'inicio', ms: 1e12 }, { id: uuid(), tipo: 'agenda', tattoo: '<b>' }];
  assert.equal((await pedir('eventos', { sessao, eventos })).status, 204);
  assert.deepEqual(await q('select tipo, tattoo, ms from eventos order by criado_em'),
    [{ tipo: 'inicio', tattoo: null, ms: 3600000 }, { tipo: 'agenda', tattoo: null, ms: 0 }]);
  assert.equal((await pedir('eventos', { sessao: uuid(), eventos: [] })).status, 404);
});

test('painel exige senha; cookie adulterado não entra', async () => {
  assert.equal((await pedir('painel', null, { metodo: 'GET' })).status, 401);
  assert.equal((await pedir('painel', { acao: 'apagar', lead: uuid() })).status, 401);
  assert.equal((await pedir('login', { senha: 'errada' })).status, 401);
  const c = await logar();
  assert.equal((await pedir('painel', null, { metodo: 'GET', cookie: c })).status, 200);
  const futuro = c.replace(/=\d/, (m) => '=' + ((+m[1] + 1) % 10));
  assert.equal((await pedir('painel', null, { metodo: 'GET', cookie: futuro })).status, 401);
});

test('login trava depois de 8 tentativas', async () => {
  for (let i = 0; i < 8; i++) assert.equal((await pedir('login', { senha: 'errada' })).status, 401);
  assert.equal((await pedir('login', { senha: 'senha-de-teste-123' })).status, 429);
});

test('painel mostra passos, conta aberturas, muda situação e apaga tudo', async () => {
  await pedir('abertura', { origem: 'instagram' });
  await pedir('abertura', { origem: 'instagram' });
  const { visitante, sessao } = await entrar({ origem: 'meta', campanha: 'verao' });
  await pedir('eventos', { sessao, eventos: [{ id: uuid(), tipo: 'whatsapp', tattoo: 'buque' }] });
  const cookie = await logar();
  const { corpo } = await pedir('painel?dias=7', null, { metodo: 'GET', cookie });
  assert.equal(corpo.aberturas, 2);
  assert.equal(corpo.leads[0].sessoes[0].campanha, 'verao');
  assert.equal(corpo.leads[0].sessoes[0].eventos[0].tattoo, 'buque');
  assert.equal((await pedir('painel', { lead: visitante, acao: 'status', status: 'chamado' }, { cookie })).status, 200);
  assert.equal((await q('select status from leads'))[0].status, 'chamado');
  assert.equal((await pedir('painel', { lead: visitante, acao: 'apagar' }, { cookie })).status, 200);
  for (const t of ['leads', 'sessoes', 'eventos']) assert.equal((await q(`select 1 from ${t}`)).length, 0, t);
  assert.equal((await pedir('sessao', { visitante })).status, 404);
});
