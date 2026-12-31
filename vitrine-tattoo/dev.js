// Servidor local: imita a Vercel (public/ + api/) sem precisar de conta.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url));
if (existsSync(raiz + '.env')) process.loadEnvFile(raiz + '.env');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const { headers } = JSON.parse(await readFile(raiz + 'vercel.json', 'utf8'));

export const servidor = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  const api = /^\/api\/([a-z]+)$/.exec(pathname);
  if (api && existsSync(join(raiz, 'api', api[1] + '.js'))) {
    const partes = [];
    for await (const p of req) partes.push(p);
    req.body = Buffer.concat(partes).toString();
    return (await import(`./api/${api[1]}.js`)).default(req, res);
  }
  let arq = pathname === '/' ? '/index.html' : pathname;
  if (!extname(arq)) arq += '.html';
  try {
    const dados = await readFile(join(raiz, 'public', normalize(arq)));
    for (const h of headers[0].headers) res.setHeader(h.key, h.value);
    res.setHeader('Content-Type', MIME[extname(arq)] || 'application/octet-stream');
    res.end(dados);
  } catch { res.statusCode = 404; res.end('Não encontrado'); }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const porta = process.env.PORT || 3000;
  servidor.listen(porta, () => console.log(`Página: http://localhost:${porta}  Painel: http://localhost:${porta}/painel`));
}
