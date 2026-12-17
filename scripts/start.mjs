import './build.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const server = createServer(async (req, res) => {
  const files = { '/': 'dist/index.html', '/index.html': 'dist/index.html', '/circuits': 'docs/circuits.html' };
  const key = req.url.split('?')[0];
  if (!Object.hasOwn(files, key)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(await readFile(files[key]));
});
const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => console.log('中大飞车  http://127.0.0.1:' + server.address().port));
