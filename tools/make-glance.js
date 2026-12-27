/* Asks a finished atlas who won in every city, and saves its answers for
   build.py --glance to carry, so the first screen has them at once.

     node tools/make-glance.js share/atlas.html share/glance.json

   Make them again whenever a result changes. tests/test-glance.js style checks
   are not needed: --check compares a build's ready answers with its own live
   ones and fails if they differ.

     node tools/make-glance.js share/atlas.html --check */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const [file, out] = process.argv.slice(2);
  if (!file || !out) throw new Error('node tools/make-glance.js ATLAS.html (GLANCE.json | --check)');
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const all = {}, wrong = [];
  let cities = ['vancouver'];
  for (let i = 0; i < cities.length; i++) {
    const page = await browser.newPage();
    await page.route(/^https?:/, (r) => r.abort());
    await page.goto(`file://${path.resolve(file)}#city=${cities[i]}`);
    if (!i) cities = await page.$$eval('#city-picker option', (o) => o.map((x) => x.value));
    await page.waitForFunction(() => window.vanPoliAtlas && window.vanPoliAtlas.glance(), null, { timeout: 180000 });
    const { live, ready } = await page.evaluate(() => ({ live: window.vanPoliAtlas.glance(), ready: window.atlasGlance.ready }));
    if (live.tiles.length) all[cities[i]] = live;
    if (JSON.stringify(live) !== JSON.stringify(ready)) wrong.push(cities[i]);
    console.log(`${cities[i]}: ${live.tiles.map((t) => t.winner).join(', ')}${live.council ? `; council of ${live.council.seats}` : ''}`);
    await page.close();
  }
  await browser.close();
  if (out === '--check') {
    if (wrong.length) throw new Error(`The ready answers don't match the results for: ${wrong.join(', ')}`);
    console.log('The ready answers match the results in every city.');
  } else fs.writeFileSync(out, `${JSON.stringify(all, null, 1)}\n`);
})().catch((e) => { console.error(e.message); process.exit(1); });
