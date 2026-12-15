// usage: node stills.mjs <projectDir> <entry> <compId> <outDir> <frames comma>
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

const [dir, entry, id, out, frames] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true});

let webpackOverride;
const wpFile = path.join(dir, 'webpack.mjs');
if (fs.existsSync(wpFile)) {
  webpackOverride = (await import(pathToFileURL(wpFile).href)).default;
}

const serveUrl = await bundle({
  entryPoint: path.join(dir, entry),
  ...(webpackOverride ? {webpackOverride} : {}),
});
const opts = {
  chromiumOptions: {gl: process.env.GL || 'angle'},
  timeoutInMilliseconds: 600000,
};
const composition = await selectComposition({serveUrl, id, ...opts});
for (const f of frames.split(',').map(Number).filter(Number.isFinite)) {
  const t = Date.now();
  await renderStill({
    composition,
    serveUrl,
    output: path.join(out, `f${String(f).padStart(4, '0')}.png`),
    frame: f,
    ...opts,
  });
  console.log('frame', f, ((Date.now() - t) / 1000).toFixed(1) + 's');
}
