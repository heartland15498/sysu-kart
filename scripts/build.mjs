import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const text = (name) => readFile(name, 'utf8');
const testing = process.argv.includes('--qa');
const [template, css, license, bundle] = await Promise.all([
  text('index.html'),
  Promise.all([text('src/ui.css'), text('src/atlas.css')]).then((parts) => parts.join('\n')),
  text('THREE-LICENSE.txt'),
  build({
    entryPoints: ['src/main.js'],
    loader: { '.webp': 'dataurl' },
    bundle: true,
    platform: 'browser',
    write: false,
    target: 'es2020',
    minify: true,
    legalComments: 'none',
    charset: 'utf8',
    define: {
      __TEST_BUILD__: String(testing),
      __GAME_VERSION__: JSON.stringify(JSON.parse(await text('package.json')).version),
    },
  }),
]);
const html = template
  .replace('/*STYLE*/', () => css)
  .replace('/*GAME*/', () => bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace('</body>', () => '<script type="text/plain" id="threeLicense">' + license + '</script>\n</body>');
const targets = testing ? ['artifacts/qa.html'] : ['dist/index.html', 'dist/中大飞车.html', '中大飞车.html'];
await mkdir(testing ? 'artifacts' : 'dist', { recursive: true });
await Promise.all(targets.map((name) => writeFile(name, html)));
console.log(targets.at(-1) + ' · ' + (Buffer.byteLength(html) / 1024).toFixed(1) + ' KiB');

// Keep the offline guide on the very same map and fork geometry as the game.
if (!testing) {
  const [page, style, guide] = await Promise.all([
    text('src/guide.html'),
    text('src/atlas.css'),
    build({
      entryPoints: ['src/guide.js'],
      bundle: true,
      write: false,
      platform: 'browser',
      target: 'es2020',
      minify: true,
      charset: 'utf8',
      legalComments: 'none',
    }),
  ]);
  const result = page
    .replace('/*ATLAS_CSS*/', () => style)
    .replace('/*GUIDE*/', () => guide.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
  await writeFile('docs/circuits.html', result);
  await writeFile('dist/circuits.html', result);
}
