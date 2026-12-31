import { q } from '../lib/banco.js';
import { rota, corpo, ehUuid, limitar, Erro } from '../lib/http.js';
import { abrirSessao } from '../lib/sessao.js';

// Quem já se cadastrou volta sem preencher nada de novo.
export default rota({
  async POST(req) {
    const b = corpo(req);
    if (!ehUuid(b.visitante)) throw new Erro(400, 'Visitante inválido');
    await limitar(req, 'sessao', 60, 60);
    const [lead] = await q('select id from leads where id = $1', [b.visitante]);
    if (!lead) throw new Erro(404, 'Cadastro não encontrado');
    return { sessao: await abrirSessao(lead.id, b) };
  },
});
