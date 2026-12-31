// Gera demo/saida: a vitrine e o painel numa página só, sem servidor.
import { cp, rm, readFile, writeFile } from 'node:fs/promises';

const raiz = new URL('..', import.meta.url), saida = new URL('saida/', import.meta.url);
await rm(saida, { recursive: true, force: true });
await cp(new URL('public/', raiz), saida, { recursive: true });
for (const f of ['painel.html', 'js/painel-entrada.js']) await rm(new URL(f, saida));
for (const f of ['api.js', 'barra.js']) await cp(new URL(f, import.meta.url), new URL('js/' + f, saida));
let html = await readFile(new URL('index.html', saida), 'utf8');
html = html
  .replace(/<title>.*<\/title>/, `<title>Vitrine tattoo com rastreio</title>
<meta name="claude:search" content="Demonstração de um catálogo de tatuagens com cadastro por nome e WhatsApp e um painel de interesses. A pessoa navega como cliente, curte tattoos e depois abre o painel para ver tempo, passos e mensagem de follow-up. Visual de cartaz em preto, papel claro e verde-limão.">`)
  .replace('</head>', `<link rel="stylesheet" href="css/painel.css">
<style>
#demo{position:sticky;top:0;z-index:5;background:var(--lima);padding:6px 16px;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;font-size:14px}
#demo div{display:flex;gap:6px}
#demo button{min-height:44px;border:2px solid var(--tinta);background:transparent;font-weight:700;padding:2px 12px}
#demo button[aria-pressed=true]{background:var(--tinta);color:#fff}
[hidden]{display:none!important}
</style>
</head>`)
  .replace('<div id="app"></div>', `<div id="demo"><div><button data-ver="app" aria-pressed="true">Página do cliente</button><button data-ver="painel" aria-pressed="false">Seu painel</button></div><span>Demonstração: as pessoas "Exemplo" são fictícias e nada sai deste navegador.</span></div>
<div id="app"></div>
<div id="painel" hidden></div>`)
  .replace('</body>', '<script type="module" src="js/barra.js"></script>\n</body>');
await writeFile(new URL('index.html', saida), html);
