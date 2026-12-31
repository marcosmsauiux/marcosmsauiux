import { q } from './banco.js';
import { texto } from './http.js';

// Recarregar a página ou voltar em menos de 30 minutos continua a mesma visita.
export async function abrirSessao(leadId, b) {
  const [atual] = await q(
    `update sessoes set fim = now() where id = (
       select id from sessoes where lead_id = $1 and fim > now() - interval '30 minutes'
       order by fim desc limit 1) returning id`, [leadId]);
  if (atual) return atual.id;
  const [s] = await q(
    `insert into sessoes (lead_id, origem, campanha, anuncio, dispositivo)
     values ($1,$2,$3,$4,$5) returning id`,
    [leadId, texto(b.origem, 80), texto(b.campanha, 120), texto(b.anuncio, 120), texto(b.dispositivo, 20)]);
  return s.id;
}
