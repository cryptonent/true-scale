// Looks at a scene the way a person would, so you can check your work:
// stills at several slider values (including the starting value and just past
// each landmark the scene brought) on a desktop and a phone screen, a still
// after the tour, the numbers the page shows at each, the table and fine
// print, and any errors.
//   node tools/check.mjs <scene> [--dir <folder>] [--at 100,1e4,1e6] [--sizes 1280x800,390x844] [--out dir]
// Stills land in <folder>/out/<scene>/ (or --out).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { openScene } from './browser.mjs';

const args = process.argv.slice(2);
const name = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!name) {
  console.error('usage: node tools/check.mjs <scene> [--dir <folder>] [--at 100,1e4,1e6] [--sizes 1280x800,390x844] [--out dir]');
  process.exit(1);
}
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i < 0 ? d : args[i + 1];
};
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The scene folder: one made with tools/new.mjs, or this repo's engine/.
const dir = opt('dir', null) ? path.resolve(opt('dir')) : path.join(root, 'engine');
const outBase = opt('dir', null) ? path.join(dir, 'out') : path.join(root, 'out');
const out = path.resolve(opt('out', path.join(outBase, name)));
fs.mkdirSync(out, { recursive: true });
// Each run starts clean, so old stills never mix with new ones.
for (const f of fs.readdirSync(out)) if (/\.(jpg|json)$/.test(f)) fs.rmSync(path.join(out, f));
const sizes = opt('sizes', '1280x800,390x844').split(',').map((s) => s.split('x').map(Number));
const report = { scene: name, out, shots: [], errors: [] };

for (const [width, height] of sizes) {
  const v = await openScene(name, { width, height, scale: width < 700 ? 2 : 1, dir });
  // Slider values: given, or five spread from bottom to top, the starting
  // value, and just past each landmark the scene brought.
  let at = opt('at', null)?.split(',').map(Number);
  if (!at) {
    at = await v.page.evaluate(() => {
      const t = window.TRUESCALE;
      const lo = t.set(0.0000001), hi = t.set(1e300);
      const xs = [0, 0.25, 0.5, 0.75, 1].map((k) => lo * (hi / lo) ** k);
      xs.push(t.start(), ...t.passes().map((p) => Math.min(hi, p.x * 1.6)));
      return [...new Set(xs.map((x) => +x.toPrecision(3)))].sort((a, b) => a - b);
    });
  }

  for (const x of at) {
    const shown = await v.page.evaluate((x) => window.TRUESCALE.set(x), x);
    await v.steps(3.5, 30);
    const file = path.join(out, `${width}x${height}-at-${String(shown).replace(/\W/g, '_')}.jpg`);
    fs.writeFileSync(file, await v.page.screenshot({ type: 'jpeg', quality: 88 }));
    report.shots.push({ size: `${width}x${height}`, x: shown, file, ...(await v.page.evaluate(() => window.TRUESCALE.text())) });
  }
  report.page ??= await v.page.evaluate(() => window.TRUESCALE.page());
  // The tour, to its end.
  await v.page.evaluate(() => window.TRUESCALE.play());
  let t = 0;
  while (t < 120) {
    await v.steps(0.5, 30);
    t += 0.5;
    if (!(await v.page.evaluate(() => window.TRUESCALE.playing()))) break;
  }
  await v.steps(3, 30);
  const file = path.join(out, `${width}x${height}-tour-end.jpg`);
  fs.writeFileSync(file, await v.page.screenshot({ type: 'jpeg', quality: 88 }));
  report.shots.push({ size: `${width}x${height}`, x: 'tour end', seconds: t, file, ...(await v.page.evaluate(() => window.TRUESCALE.text())) });
  report.errors.push(...v.errors.map((e) => `${width}x${height}: ${e}`));
  await v.close();
}
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log('Table (at the last value):\n  ' + report.page.table.join('\n  '));
console.log('\nFine print:\n  ' + report.page.fine.split('\n').filter(Boolean).join('\n  ') + '\n');
for (const s of report.shots) console.log(`${s.size}  ${String(s.x).padEnd(10)} ${s.kicker} | ${s.value} ${s.line} | ${s.times} | stack ${s.height}\n    ${s.file}`);
console.log(report.errors.length ? `\n${report.errors.length} errors:\n` + report.errors.join('\n') : '\nno errors');
