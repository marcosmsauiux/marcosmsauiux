import { q } from '../lib/banco.js';
import { rota, corpo, texto, whatsappBr, limitar, Erro } from '../lib/http.js';
import { abrirSessao } from '../lib/sessao.js';

export default rota({
  async POST(req) {
    const b = corpo(req);
    const nome = texto(b.nome, 60);
    const whatsapp = whatsappBr(b.whatsapp);
    if (!nome || nome.length < 2) throw new Erro(400, 'Escreva seu nome.');
    if (!whatsapp) throw new Erro(400, 'Confira o WhatsApp: DDD e 9 números.');
    await limitar(req, 'entrar', 20, 60);
    // Mesmo número é a mesma pessoa. A escolha mais recente sobre ofertas vale.
    const [lead] = await q(
      `insert into leads (nome, whatsapp, aceita_ofertas) values ($1,$2,$3)
       on conflict (whatsapp) do update
         set nome = excluded.nome, aceita_ofertas = excluded.aceita_ofertas, aceite_em = now()
       returning id`, [nome, whatsapp, b.ofertas === true]);
    return { visitante: lead.id, sessao: await abrirSessao(lead.id, b) };
  },
});
