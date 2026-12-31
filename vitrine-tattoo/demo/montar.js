// Gera demo/saida: a vitrine e o painel numa página só, sem servidor.
import { cp, rm, readFile, writeFile } from 'node:fs/promises';

const raiz = new URL('..', import.meta.url), saida = new URL('saida/', import.meta.url);
await rm(saida, { recursive: true, force: true });
await cp(new URL('public/', raiz), saida, { recursive: true });
for (const f of ['painel.html', 'js/painel-entrada.js']) await rm(new URL(f, saida));
for (const f of ['api.js', 'barra.js']) await cp(new URL(f, import.meta.url), new URL('js/' + f, saida));
// Valores fictícios e espaços vazios só existem na demonstração.
const cat = new URL('js/catalogo.js', saida);
await writeFile(cat, await readFile(cat, 'utf8') + `
estudio.rascunho = true;
[150, 350, 450, 900].forEach((preco, i) => Object.assign(catalogos[i], { preco, exemplo: true }));
`);
let html = await readFile(new URL('index.html', saida), 'utf8');
html = html
  .replace(/<title>.*<\/title>/, `<title>Vitrine tattoo com rastreio</title>
<meta name="claude:search" content="Demonstração de um catálogo de tatuagens com cadastro por nome e WhatsApp e um painel de interesses. A pessoa navega como cliente, vê portfólio, catálogos com valores e tattoos, e depois abre o painel com tempo, passos e mensagem de follow-up. Visual claro em branco gelo, arredondado, com verde-limão nos destaques.">`)
  .replace('</head>', `<link rel="stylesheet" href="css/painel.css">
<style>
:root{--topo:52px}html{scroll-padding-top:128px}
#demo{position:sticky;top:0;z-index:5;min-height:52px;background:var(--apoio-2);padding:4px 16px;display:flex;gap:8px;align-items:center;justify-content:center}
#demo button{min-height:44px;border:0;border-radius:999px;background:transparent;font-weight:700;padding:2px 16px}
#demo button[aria-pressed=true]{background:var(--texto);color:var(--fundo)}
#nota{padding:8px 20px;text-align:center;font-size:14px;color:var(--suave)}
[hidden]{display:none!important}
</style>
</head>`)
  .replace('<div id="app"></div>', `<div id="demo"><button data-ver="app" aria-pressed="true">Página do cliente</button><button data-ver="painel" aria-pressed="false">Seu painel</button></div>
<p id="nota">Demonstração: valores e pessoas "Exemplo" são fictícios.</p>
<div id="app"></div>
<div id="painel" hidden></div>`)
  .replace('</body>', '<script type="module" src="js/barra.js"></script>\n</body>');
await writeFile(new URL('index.html', saida), html);
