// Builds several scenes into one static site: a folder per scene, each baked
// (tools/bake.mjs), and a front page that links them. This is how the examples
// in engine/scenes are hosted; point it at your own scenes the same way.
//   node tools/site.mjs --url https://you.github.io/repo/ [--out out/site]
//     [--scenes a,b,c] [--from <folder of scene files>] [--title ..] [--intro ..] [--repo <url>]
// --url is where the site will live. Each scene goes to <url><scene>/.
// The folder it writes can go on any static host. For GitHub Pages, push it
// to a gh-pages branch; .nojekyll is included so every file is served as is.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i < 0 ? d : args[i + 1];
};
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = opt('url', null);
if (!url || !/^https?:\/\/.+\/$/.test(url)) {
  console.error('usage: node tools/site.mjs --url https://you.github.io/repo/ [--out out/site] [--scenes a,b] [--from folder]\n(--url must end with /)');
  process.exit(1);
}
const out = path.resolve(opt('out', path.join(root, 'out', 'site')));
const from = path.resolve(opt('from', path.join(root, 'engine', 'scenes')));
const names = (opt('scenes', null) ?? fs.readdirSync(from).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => f.slice(0, -3)).join(',')).split(',').filter(Boolean);
const title = opt('title', 'true-scale');
const intro = opt('intro', 'Show how big a number really is. Each page stacks a quantity at its true size beside things everyone knows. Drag the slider, or press play.');
const repo = opt('repo', null);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const node = (script, ...a) => execFileSync(process.execPath, [path.join(root, 'tools', script), ...a], { stdio: ['ignore', 'pipe', 'inherit'] }).toString();

const pages = [];
for (const name of names) {
  const dir = path.join(out, name);
  node('new.mjs', dir, name);
  fs.copyFileSync(path.join(from, `${name}.js`), path.join(dir, 'scenes', `${name}.js`));
  const custom = path.join(from, '..', 'models', 'custom');
  if (fs.existsSync(custom)) fs.cpSync(custom, path.join(dir, 'models', 'custom'), { recursive: true });
  process.stdout.write(node('bake.mjs', name, '--dir', dir, '--url', `${url}${name}/`));
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const meta = (re) => (html.match(re)?.[1] ?? '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  pages.push({ name, title: meta(/<title>([\s\S]*?)<\/title>/), description: meta(/<meta name="description" content="([^"]*)">/) });
}

// The front page uses the engine's font, copied once.
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
for (const f of ['Geist-Bold.woff2', 'Geist-Medium.woff2', 'OFL.txt']) fs.copyFileSync(path.join(root, 'engine', 'assets', f), path.join(out, 'assets', f));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cards = pages
  .map(
    (p) => `  <li><a href="./${p.name}/">
    <img src="./${p.name}/og.jpg" width="1200" height="630" alt="${esc(p.title)}" loading="lazy">
    <h2>${esc(p.title)}</h2>
    <p>${esc(p.description)}</p>
  </a></li>`,
  )
  .join('\n');
fs.writeFileSync(
  path.join(out, 'index.html'),
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>${esc(title)}</title>
<meta name="description" content="${esc(intro)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(intro)}">
<meta property="og:url" content="${esc(url)}">
${pages[0] ? `<meta property="og:image" content="${esc(`${url}${pages[0].name}/og.jpg`)}">\n<meta name="twitter:image" content="${esc(`${url}${pages[0].name}/og.jpg`)}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<style>
@font-face{font-family:Geist;font-weight:700;font-display:swap;src:url(assets/Geist-Bold.woff2)}
@font-face{font-family:Geist;font-weight:500;font-display:swap;src:url(assets/Geist-Medium.woff2)}
:root{--bg:#050812;--ink:#fff9ed;--mute:#98a0b6;--line:rgba(255,255,255,.09);--gold:#ffcd68}
body{margin:0;background:var(--bg);color:var(--ink);font:500 16px/1.5 Geist,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:1080px;margin:0 auto;padding:56px 24px 40px}
h1{font-size:clamp(34px,5vw,56px);line-height:1.02;letter-spacing:-.045em;margin:0 0 14px;font-weight:700}
.intro{color:var(--mute);font-size:18px;max-width:60ch;margin:0}
.get{display:inline-block;margin-top:22px;color:var(--gold);font-weight:700;text-decoration:none}
ul{list-style:none;padding:0;margin:44px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
li a{display:block;height:100%;color:inherit;text-decoration:none;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:#0a0f1c;transition:border-color .2s}
li a:hover,li a:focus-visible{border-color:rgba(255,205,104,.5)}
img{display:block;width:100%;height:auto;aspect-ratio:1200/630;object-fit:cover;border-bottom:1px solid var(--line)}
h2{font-size:20px;letter-spacing:-.02em;margin:16px 18px 6px;font-weight:700}
li p{color:var(--mute);font-size:14px;margin:0 18px 18px}
footer{border-top:1px solid var(--line);padding:22px 20px;text-align:center;color:var(--mute);font-size:14px}
footer a{color:var(--gold);text-decoration:none;font-weight:700}
</style>
</head>
<body>
<main>
<h1>${esc(title)}</h1>
<p class="intro">${esc(intro)}</p>
${repo ? `<a class="get" href="${esc(repo)}">Make your own with the free Claude skill on GitHub</a>\n` : ''}<ul>
${cards}
</ul>
</main>
${repo ? `<footer>Made with <a href="${esc(repo)}">true-scale</a></footer>\n` : ''}</body>
</html>
`,
);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[url, ...pages.map((p) => `${url}${p.name}/`)].map((u) => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`\nsite in ${out}: front page + ${pages.map((p) => p.name).join(', ')}`);
