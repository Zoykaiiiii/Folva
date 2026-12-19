const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: (process.argv[2] ? 1280 : 1360), height: 900 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + __dirname + '/' + (process.argv[2] || 'themes') + '.html'); await p.waitForTimeout(500);
  await p.screenshot({ path: __dirname + '/' + (process.argv[2] || 'themes') + '.png', fullPage: true }); await b.close(); })();
