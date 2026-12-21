// Serves a scene folder (default: this repo's engine/) on
// http://127.0.0.1:<port> (default 5197). No dependencies.
//   node tools/serve.mjs [--dir <folder>] [port]
// Then open http://127.0.0.1:5197/ (the folder's own scene) or ?scene=<name>.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'engine');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
  '.stl': 'model/stl', '.webp': 'image/webp',
};

export function serve(port = 5197, dir = ENGINE) {
  const ROOT = path.resolve(dir);
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) {
      res.writeHead(403).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, buf) => {
      if (err) {
        res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
        return;
      }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(buf);
    });
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => ok(server));
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--dir');
  const dir = i < 0 ? ENGINE : path.resolve(args[i + 1]);
  const port = Number(args.find((a, k) => /^\d+$/.test(a) && args[k - 1] !== '--dir') ?? 5197);
  await serve(port, dir);
  console.log(`true-scale: serving ${dir} at http://127.0.0.1:${port}/`);
}
