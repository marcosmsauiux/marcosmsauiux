import { q } from '../lib/banco.js';
import { rota, corpo, ehUuid, exigirPainel, Erro } from '../lib/http.js';

const STATUS = ['novo', 'chamado', 'agendou', 'sem_interesse'];

export default rota({
  async GET(req) {
    exigirPainel(req);
    const pedido = Number(new URL(req.url, 'http://x').searchParams.get('dias'));
    const dias = [7, 30, 90].includes(pedido) ? pedido : 30;
    const [leads, [{ total }]] = await Promise.all([
      q(`select l.id, l.nome, l.whatsapp, l.aceita_ofertas, l.status, l.criado_em,
           (select jsonb_agg(jsonb_build_object(
              'id', s.id, 'inicio', s.inicio, 'fim', s.fim, 'origem', s.origem,
              'campanha', s.campanha, 'anuncio', s.anuncio, 'dispositivo', s.dispositivo,
              'eventos', coalesce((select jsonb_agg(jsonb_build_object(
                  'tipo', e.tipo, 'catalogo', e.catalogo, 'tattoo', e.tattoo,
                  'valor', e.valor, 'ms', e.ms, 'em', e.criado_em) order by e.criado_em)
                from eventos e where e.sessao_id = s.id), '[]')) order by s.inicio)
            from sessoes s where s.lead_id = l.id) as sessoes
         from leads l
         where exists (select 1 from sessoes s
                       where s.lead_id = l.id and s.fim > now() - $1 * interval '1 day')
         order by (select max(fim) from sessoes s where s.lead_id = l.id) desc
         limit 500`, [dias]),
      q(`select coalesce(sum(total), 0)::int as total from aberturas
         where dia > (now() at time zone 'America/Sao_Paulo')::date - $1::int`, [dias]),
    ]);
    return { dias, aberturas: total, leads };
  },

  async POST(req) {
    exigirPainel(req);
    const b = corpo(req);
    if (!ehUuid(b.lead)) throw new Erro(400, 'Lead inválido');
    let r;
    if (b.acao === 'apagar') r = await q('delete from leads where id = $1 returning id', [b.lead]);
    else if (b.acao === 'status' && STATUS.includes(b.status))
      r = await q('update leads set status = $2 where id = $1 returning id', [b.lead, b.status]);
    else throw new Erro(400, 'Ação inválida');
    if (!r.length) throw new Erro(404, 'Lead não encontrado');
    return { ok: true };
  },
});
