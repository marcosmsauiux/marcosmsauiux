// node render_svg.js lista.json  -> cada item {svg, out, w, h}: grava PNG com fundo transparente
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const itens = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const it of itens) {
    await p.setViewportSize({ width: it.w, height: it.h });
    await p.setContent(`<html><body style="margin:0;background:transparent">${fs.readFileSync(it.svg, 'utf8')}</body></html>`);
    await p.screenshot({ path: it.out, omitBackground: true, clip: { x: 0, y: 0, width: it.w, height: it.h } });
  }
  await b.close();
})();
