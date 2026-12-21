// Starts a new comparison in its own folder: a copy of the engine, which is
// a complete static site, with a scene file to fill in.
//   node tools/new.mjs <folder> <scene-name>
// Then write <folder>/scenes/<scene-name>.js (docs/scene-format.md), and run
//   node tools/check.mjs <scene-name> --dir <folder>
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const [folder, name] = process.argv.slice(2);
if (!folder || !name) {
  console.error('usage: node tools/new.mjs <folder> <scene-name>');
  process.exit(1);
}
if (!/^[a-z0-9][\w-]*$/i.test(name)) {
  console.error('the scene name may use letters, numbers, - and _ only');
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engine = path.join(root, 'engine');
const dest = path.resolve(folder);
if (fs.existsSync(path.join(dest, 'index.html'))) {
  console.error(`${dest} already holds a page; pick an empty folder`);
  process.exit(1);
}
fs.mkdirSync(dest, { recursive: true });
// Everything but the example scenes and test files.
fs.cpSync(engine, dest, {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(engine, src);
    if (rel.startsWith('scenes' + path.sep)) return false;
    if (path.basename(src).startsWith('_test')) return false;
    return true;
  },
});
fs.mkdirSync(path.join(dest, 'scenes'), { recursive: true });
fs.mkdirSync(path.join(dest, 'models', 'custom'), { recursive: true });
fs.writeFileSync(path.join(dest, 'scenes', `${name}.js`), fs.readFileSync(path.join(root, 'docs', 'template.js'), 'utf8').replaceAll('TRUE_SCALE', root));
// The folder opens on its own scene, so it can be put on any static host.
const index = path.join(dest, 'index.html');
fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace('<html lang="en">', `<html lang="en" data-scene="${name}">`));
// Short paths when they read well from here, full ones otherwise.
const show = (p) => {
  const r = path.relative(process.cwd(), p);
  return !r ? '.' : r.startsWith('..') ? p : r;
};
console.log(`Made ${dest}
  scene file:  ${path.join(dest, 'scenes', `${name}.js`)}
  your models: ${path.join(dest, 'models', 'custom')}/
  check:       node ${show(path.join(root, 'tools', 'check.mjs'))} ${name} --dir ${show(dest)}
  open:        node ${show(path.join(root, 'tools', 'serve.mjs'))} --dir ${show(dest)}`);
