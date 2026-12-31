import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { q } from './banco.js';

export class Erro extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}

// Embrulha cada rota: método permitido, JSON, e erro interno sem detalhe para fora.
export function rota(metodos) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const fn = metodos[req.method];
      if (!fn) throw new Erro(405, 'Método não permitido');
      const saida = await fn(req, res);
      res.statusCode = saida === undefined ? 204 : 200;
      if (saida === undefined) return res.end();
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(saida));
    } catch (e) {
      if (!(e instanceof Erro)) console.error(req.url, e);
      res.statusCode = e instanceof Erro ? e.status : 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ erro: e instanceof Erro ? e.message : 'Algo deu errado. Tente de novo.' }));
    }
  };
}

// sendBeacon manda texto puro, então o corpo pode chegar como string.
export function corpo(req) {
  let b;
  try { b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { throw new Erro(400, 'JSON inválido'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Erro(400, 'JSON inválido');
  return b;
}

export const ehUuid = (v) =>
  typeof v === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);

export const texto = (v, max) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) || null : null;

export function whatsappBr(v) {
  let d = String(v ?? '').replace(/\D/g, '');
  if (d.length === 13 && d.startsWith('55')) d = d.slice(2);
  return /^[1-9][1-9]9\d{8}$/.test(d) ? '55' + d : null;
}

export async function limitar(req, nome, max, minutos) {
  // Na Vercel x-real-ip é escrito pela plataforma e não pode ser forjado.
  const ip = req.headers['x-real-ip'] || req.socket?.remoteAddress || '';
  const chave = nome + ':' + createHash('sha256').update(ip).digest('hex').slice(0, 24);
  const janela = new Date(Math.floor(Date.now() / (minutos * 6e4)) * minutos * 6e4);
  const [{ total }] = await q(
    `insert into limites (chave, janela) values ($1, $2)
     on conflict (chave, janela) do update set total = limites.total + 1
     returning total`, [chave, janela]);
  if (total === 1) await q(`delete from limites where janela < now() - interval '1 day'`);
  if (total > max) throw new Erro(429, 'Muitas tentativas. Espere um pouco e tente de novo.');
}

/* Acesso ao painel: cookie assinado. Trocar a senha derruba todos os acessos. */
const DIAS = 30;
const hash = (s) => createHash('sha256').update(s).digest();
function senha() {
  const s = process.env.PAINEL_SENHA;
  if (!s || s.length < 12) throw new Error('PAINEL_SENHA precisa ter 12 caracteres ou mais');
  return s;
}
const assinar = (exp) => createHmac('sha256', hash(senha())).update('painel:' + exp).digest();

export const senhaConfere = (v) =>
  typeof v === 'string' && timingSafeEqual(hash(v), hash(senha()));

export function cookiePainel(req, sair = false) {
  const exp = Date.now() + DIAS * 864e5;
  const valor = sair ? '' : `${exp}.${assinar(exp).toString('hex')}`;
  const seguro = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  return `painel=${valor}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${sair ? 0 : DIAS * 86400}${seguro}`;
}

export function exigirPainel(req) {
  const m = /(?:^|;\s*)painel=(\d{13})\.([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie || '');
  if (!m || +m[1] < Date.now() || !timingSafeEqual(Buffer.from(m[2], 'hex'), assinar(m[1])))
    throw new Erro(401, 'Entre com a senha');
}
