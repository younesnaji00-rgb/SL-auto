// Render harness/mockups/v2/html/*.html to png/ at 2x, full height.
//   node harness/mockups/v2/render.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const dir = __dirname;
fs.mkdirSync(path.join(dir, 'png'), { recursive: true });
(async () => {
  const b = await chromium.launch();
  for (const f of fs.readdirSync(path.join(dir, 'html')).filter((x) => x.endsWith('.html')).sort()) {
    const phone = f.includes('__390');
    const p = await b.newPage({ viewport: { width: phone ? 390 : 1366, height: phone ? 844 : 768 }, deviceScaleFactor: 2 });
    await p.goto('file://' + path.join(dir, 'html', f));
    await p.evaluate(() => document.fonts.ready);
    const h = await p.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.setViewportSize({ width: phone ? 390 : 1366, height: h });
    await p.screenshot({ path: path.join(dir, 'png', f.replace('.html', '.png')) });
    console.log(f, h, over > 0 ? `OVERFLOW ${over}px` : '');
    await p.close();
  }
  await b.close();
})();
