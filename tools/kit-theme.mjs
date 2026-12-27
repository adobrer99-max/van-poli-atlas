/* Turns src/k-theme.json into src/k-theme.css with the Dobrer Kit's theme maker,
   and refuses a palette whose text or controls are too faint to read.

     node tools/kit-theme.mjs ../dobrer-kit

   Only needed after changing the theme file: the stylesheet is committed. */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = process.argv[2];
if (!kit) throw new Error('Give the folder the Dobrer Kit is in: node tools/kit-theme.mjs ../dobrer-kit');
const { theming } = await import(pathToFileURL(resolve(kit, 'packages/dom-ui/theme.js')));
const theme = theming.createTheme(JSON.parse(readFileSync('src/k-theme.json', 'utf8')));
const faint = theming.auditTheme(theme);
if (faint.length) throw new Error(`Too faint to read: ${JSON.stringify(faint, null, 1)}`);
writeFileSync('src/k-theme.css', `/* Made from k-theme.json by tools/kit-theme.mjs. Change that file, not this one. */\n${theming.themeCss(theme)}\n`);
console.log('src/k-theme.css written; every text and control colour passes the contrast check.');
