import { q } from '../lib/banco.js';
import { rota, corpo, ehUuid, Erro } from '../lib/http.js';

const TIPOS = new Set(['inicio', 'catalogo', 'tattoo', 'privacidade',
  'curtiu', 'descurtiu', 'agenda', 'horario', 'whatsapp', 'instagram', 'secao', 'duvida']);
const slug = (v) => (typeof v === 'string' && /^[a-z0-9_-]{1,60}$/.test(v) ? v : null);
const MAX_MS = 60 * 60 * 1000;
const MAX_POR_SESSAO = 1000;

export default rota({
  async POST(req) {
    const b = corpo(req);
    if (!ehUuid(b.sessao) || !Array.isArray(b.eventos)) throw new Erro(400, 'Eventos inválidos');
    const vistos = new Map();
    for (const e of b.eventos.slice(0, 50)) {
      if (!e || !ehUuid(e.id) || !TIPOS.has(e.tipo)) continue;
      vistos.set(e.id.toLowerCase(), {
        id: e.id, tipo: e.tipo, catalogo: slug(e.catalogo), tattoo: slug(e.tattoo), valor: slug(e.valor),
        ms: Math.min(MAX_MS, Math.max(0, Math.round(Number(e.ms)) || 0)),
      });
    }
    const [s] = await q(
      `update sessoes set fim = now() where id = $1
       returning (select count(*)::int from eventos where sessao_id = $1) as total`, [b.sessao]);
    if (!s) throw new Erro(404, 'Sessão não encontrada');
    if (!vistos.size || s.total >= MAX_POR_SESSAO) return;
    // clock_timestamp + ordem mantém a sequência dos eventos do mesmo lote.
    await q(
      `insert into eventos (id, sessao_id, tipo, catalogo, tattoo, valor, ms, criado_em)
       select e.id, $1, e.tipo, e.catalogo, e.tattoo, e.valor, e.ms,
              now() + e.ordem * interval '1 millisecond'
       from rows from (jsonb_to_recordset($2::jsonb)
              as (id uuid, tipo text, catalogo text, tattoo text, valor text, ms int))
            with ordinality as e(id, tipo, catalogo, tattoo, valor, ms, ordem)
       on conflict (id) do update set ms = greatest(eventos.ms, excluded.ms)
         where eventos.sessao_id = excluded.sessao_id`,
      [b.sessao, JSON.stringify([...vistos.values()])]);
  },
});
