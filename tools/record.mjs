// Records a scene's tour as a video: the climb from the bottom of the slider
// to the top, the finale if the scene has one, then the end card. Frame by
// frame on the page's own clock, so every frame is drawn in full whatever
// the machine. Needs ffmpeg on the PATH.
//   node tools/record.mjs <scene> [out.mp4] [--dir <folder>] [--size 540x675] [--scale 2] [--fps 60]
//   node tools/record.mjs <scene> --stills 0,4.5,12   (single frames at those seconds)
// Default size: 1080x1350 (540x675 at 2x), a 4:5 phone feed video.
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { openScene } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i < 0 ? d : args[i + 1];
};
const pos = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const name = pos[0];
if (!name) {
  console.error('usage: node tools/record.mjs <scene> [out.mp4] [--size 540x675] [--scale 2] [--fps 60] [--stills 0,4.5]');
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The scene folder: one made with tools/new.mjs, or this repo's engine/.
const dir = opt('dir', null) ? path.resolve(opt('dir')) : path.join(root, 'engine');
const outBase = opt('dir', null) ? path.join(dir, 'out') : path.join(root, 'out');
const [width, height] = opt('size', '540x675').split('x').map(Number);
const scale = Number(opt('scale', 2));
const FPS = Number(opt('fps', 60));
const stills = opt('stills', null);
const out = path.resolve(pos[1] ?? path.join(outBase, name, stills ? 'stills' : `${name}.mp4`));
fs.mkdirSync(stills ? out : path.dirname(out), { recursive: true });

const v = await openScene(name, { width, height, scale, mode: 'film', dir });
// Settle at the bottom of the slider before the take starts.
await v.page.evaluate(() => window.TRUESCALE.set(0));
await v.steps(3, FPS);
await v.page.evaluate(() => FILMCTL.start());
const step = () => v.step(1000 / FPS);
const shot = () => v.page.screenshot({ type: 'jpeg', quality: 94 });

if (stills) {
  const times = stills.split(',').map(Number).sort((a, b) => a - b);
  let frame = 0;
  for (const t of times) {
    while (frame <= Math.round(t * FPS)) {
      await step();
      frame++;
    }
    fs.writeFileSync(path.join(out, `t${t.toFixed(2).padStart(6, '0')}.jpg`), await shot());
  }
  console.log('stills in', out);
} else {
  const ff = spawn(process.env.FFMPEG ?? 'ffmpeg', [
    '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-crf', '15', '-preset', 'slow', '-pix_fmt', 'yuv420p',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-color_primaries', 'bt709', '-colorspace', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  ff.on('error', (e) => {
    console.error('true-scale: could not run ffmpeg (' + e.message + '). Install it, or set FFMPEG to its path.');
    process.exit(1);
  });
  let frame = 0;
  for (;;) {
    await step();
    const buf = await shot();
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    frame++;
    if (frame % (FPS * 2) === 0) console.log(`${(frame / FPS).toFixed(1)} s`);
    const end = await v.page.evaluate(() => FILMCTL.end);
    if (end !== null && frame / FPS >= end) break;
    if (frame > FPS * 120) throw new Error('the film never ended');
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`${out}: ${frame} frames, ${(frame / FPS).toFixed(2)} s`);
}
if (v.errors.length) console.log('errors:\n' + v.errors.join('\n'));
await v.close();
