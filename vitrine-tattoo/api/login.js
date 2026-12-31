import { rota, corpo, limitar, senhaConfere, cookiePainel, Erro } from '../lib/http.js';

export default rota({
  async POST(req, res) {
    const { senha } = corpo(req);
    await limitar(req, 'login', 8, 15);
    if (!senhaConfere(senha)) throw new Erro(401, 'Senha incorreta.');
    res.setHeader('Set-Cookie', cookiePainel(req));
    return { ok: true };
  },
  async DELETE(req, res) {
    res.setHeader('Set-Cookie', cookiePainel(req, true));
    return { ok: true };
  },
});
