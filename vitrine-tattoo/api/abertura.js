import { q } from '../lib/banco.js';
import { rota, corpo, texto, limitar } from '../lib/http.js';

// Só soma 1 no dia. Não guarda quem foi.
export default rota({
  async POST(req) {
    const origem = texto(corpo(req).origem, 80) || '';
    await limitar(req, 'abertura', 60, 60);
    await q(`insert into aberturas (dia, origem, total)
             values ((now() at time zone 'America/Sao_Paulo')::date, $1, 1)
             on conflict (dia, origem) do update set total = aberturas.total + 1`, [origem]);
  },
});
