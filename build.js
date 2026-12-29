import { context } from 'esbuild';
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { loaders } from 'seeb-widget/build';

await rm('dist', { recursive: true, force: true });
// logo.png fica no repositório só porque o widget 1.0, ainda no ar em outros sites, o busca daqui.
await cp('icons', 'dist/icons', { recursive: true, filter: (file) => !file.endsWith('logo.png') });
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
await writeFile('dist/manifest.json', JSON.stringify({ ...JSON.parse(await readFile('manifest.json', 'utf8')), version }, null, 2));

const builder = await context({ entryPoints: ['src/content.js', 'src/background.js'], outdir: 'dist', bundle: true, minify: true, format: 'iife', target: 'chrome114', loader: loaders, charset: 'utf8' });
if (process.argv.includes('--watch')) await builder.watch();
else {
  await builder.rebuild();
  await builder.dispose();
}
