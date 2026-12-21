// Writes a scene's words into its page, so search engines and AI assistants
// that do not run JavaScript can still read the heading, the intro, the table,
// the sources and the fine print, and so links to it show a preview card.
// Run it on a scene folder before you put it online; run it again after any
// change to the scene. The 3D page itself works the same either way.
//   node tools/bake.mjs <scene> --dir <folder> [--url https://example.com/page/]
// --url is where the page will live: it adds the canonical link and the
// preview image (og.jpg, written beside the page), which need a full address.
import fs from 'fs';
import path from 'path';
import { openScene } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i < 0 ? d : args[i + 1];
};
const name = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const dirArg = opt('dir', null);
if (!name || !dirArg) {
  console.error('usage: node tools/bake.mjs <scene> --dir <folder> [--url https://example.com/page/]');
  process.exit(1);
}
const dir = path.resolve(dirArg);
const url = opt('url', null);
const file = path.join(dir, 'index.html');
if (!fs.existsSync(file)) {
  console.error(`${file} not found: make the folder with tools/new.mjs first`);
  process.exit(1);
}

// The words, as the page draws them at its starting value.
const v = await openScene(name, { width: 1200, height: 630, scale: 1, dir });
await v.page.evaluate(() => window.TRUESCALE.set(window.TRUESCALE.start()));
await v.steps(4, 30);
const got = await v.page.evaluate(() => {
  const $ = (id) => document.getElementById(id);
  const html = {};
  // null: the page removes the element (a scene with no brand or footer), so
  // the baked copy keeps it empty for the page to remove again.
  for (const id of ['brand', 'heading', 'intro', 'tradeLabel', 'tradeOut', 'play', 'ticks', 'chips', 'live', 'allTitle', 'allHead', 'allRows', 'fine', 'footer']) html[id] = $(id)?.innerHTML ?? null;
  return {
    html,
    title: document.title,
    description: document.querySelector('meta[name=description]').content,
    chipsHidden: $('chips').hidden,
    brandHref: $('brand')?.getAttribute('href'),
    brandLabel: $('brand')?.getAttribute('aria-label'),
  };
});
if (url) fs.writeFileSync(path.join(dir, 'og.jpg'), await v.page.screenshot({ type: 'jpeg', quality: 86 }));
if (v.errors.length) {
  console.error('the scene has errors; fix them first:\n' + v.errors.join('\n'));
  process.exit(1);
}
await v.close();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let s = fs.readFileSync(file, 'utf8');
// Each element's contents, by id. The page replaces them with the same words
// when it runs.
for (const [id, inner] of Object.entries(got.html)) {
  const re = new RegExp(`(<(\\w+)\\b[^>]*\\bid="${id}"[^>]*>)([\\s\\S]*?)(</\\2>)`);
  if (!re.test(s)) {
    console.warn(`no element with id="${id}" in index.html; skipped`);
    continue;
  }
  s = s.replace(re, (_, open, tag, _old, close) => open + (inner ?? '') + close);
}
// Replacements are functions so a $ in the text ("$100 bills") is kept as is.
s = s.replace(/<a class="brand" id="brand" href="[^"]*"/, () => `<a class="brand" id="brand" href="${esc(got.brandHref ?? '#')}"${got.brandLabel ? ` aria-label="${esc(got.brandLabel)}"` : ''}`);
s = s.replace(/(<div class="chips" id="chips"[^>]*?)( hidden)?>/, `$1${got.chipsHidden ? ' hidden' : ''}>`);
s = s.replace(/<html lang="en"[^>]*>/, () => `<html lang="en" data-scene="${esc(name)}">`);
s = s.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(got.title)}</title>`);
s = s.replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(got.description)}">`);
// Link previews (X, Slack, iMessage) and the page's own address. Tags from an
// earlier bake are replaced, not added twice.
s = s.replace(/\n<(meta|link) [^>]*data-bake[^>]*>/g, '');
const tags = [
  ['meta', `property="og:type" content="website"`],
  ['meta', `property="og:title" content="${esc(got.title)}"`],
  ['meta', `property="og:description" content="${esc(got.description)}"`],
  ['meta', `name="twitter:card" content="${url ? 'summary_large_image' : 'summary'}"`],
];
if (url) {
  const abs = (p) => new URL(p, url).href;
  tags.push(['link', `rel="canonical" href="${esc(url)}"`], ['meta', `property="og:url" content="${esc(url)}"`], ['meta', `property="og:image" content="${esc(abs('og.jpg'))}"`], ['meta', `name="twitter:image" content="${esc(abs('og.jpg'))}"`]);
}
s = s.replace(/(<meta name="description" content="[^"]*">)/, (m) => m + tags.map(([t, a]) => `\n<${t} ${a} data-bake>`).join(''));
fs.writeFileSync(file, s);
console.log(`baked ${name} into ${file}${url ? ' (with og.jpg)' : ''}`);
console.log(`  title: ${got.title}\n  table rows: ${(got.html.allRows.match(/<tr/g) || []).length}\n  fine print: ${(got.html.fine.match(/<p>/g) || []).length} paragraphs`);
