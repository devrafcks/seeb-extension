import { zipSync } from 'fflate';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const { version } = JSON.parse(await readFile('dist/manifest.json', 'utf8'));
const files = {};
for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/');
  files[path.replace(/^dist\//, '')] = await readFile(path);
}
await writeFile(`seeb-extension-${version}.zip`, zipSync(files, { level: 9 }));
console.log(`seeb-extension-${version}.zip`, Object.keys(files).join(', '));
