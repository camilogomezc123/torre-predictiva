import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const host = '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const files = {
  '/': ['index.html', 'text/html'],
  '/index.html': ['index.html', 'text/html'],
  '/src/styles.css': ['src/styles.css', 'text/css'],
  '/src/app.js': ['src/app.js', 'text/javascript'],
  '/src/round-queue.js': ['src/round-queue.js', 'text/javascript'],
  '/src/round-queue.css': ['src/round-queue.css', 'text/css'],
};
const server = createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const route = (req.url || '/').split('?')[0];
  if (!Object.hasOwn(files, route)) { res.writeHead(404).end(); return; }
  try {
    const [file, type] = files[route];
    const data = await readFile(new URL('../' + file, import.meta.url));
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(500).end();
  }
});
server.on('error', err => { console.error(err.message); process.exitCode = 1; });
server.listen(port, host, () => console.log('Torre UCI lista en http://' + host + ':' + server.address().port));
