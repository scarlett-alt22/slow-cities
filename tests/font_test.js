// Every page must use only the fonts in this repository, and every character on a page must be in them.
const fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..');
const pages = ['index.html', ...fs.readdirSync(path.join(root, 'cities')).filter(f => f.endsWith('.html')).map(f => 'cities/' + f)];
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const have = new Set(read('fonts/chars.txt').split('\n')[0]), missing = new Map();
for (const f of [...pages, 'shared.js', 'shared.css']) {
  for (const c of read(f)) if (c.codePointAt(0) >= 32 && !have.has(c)) missing.set(c, f);
  const out = read(f).match(/<(?:link|script|img|iframe)[^>]*(?:https?:)?\/\/[^>]*>|url\(["']?(?:https?:)?\/\/|@import/g);
  assert(!out, f + ' fetches from outside: ' + out);
}
assert.strictEqual(missing.size, 0, 'not in the font, run tools/subset-font.py: ' + [...missing].map(([c, f]) => c + ' (' + f + ')').join(', '));
const css = read('shared.css');
for (const w of [400, 700]) { const b = fs.readFileSync(path.join(root, `fonts/noto-serif-sc-${w}.woff2`)); assert.strictEqual(b.toString('latin1', 0, 4), 'wOF2'); assert(css.includes(`noto-serif-sc-${w}.woff2`)); }
for (const f of pages) assert(/<link rel="stylesheet" href="(\.\.\/)?shared\.css">/.test(read(f)), f + ' does not load shared.css');
console.log(`fonts: ${pages.length} pages, ${have.size} characters, nothing fetched from outside`);
