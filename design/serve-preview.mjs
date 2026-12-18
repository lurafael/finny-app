import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const raiz = new URL('./preview/', import.meta.url);
createServer(async (req, res) => {
  try {
    const nome = decodeURIComponent(new URL(req.url, 'http://x').pathname.slice(1)) || 'Main.html';
    if (!/^[\w-]+\.html$/.test(nome)) throw new Error();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(await readFile(new URL(nome, raiz)));
  } catch { res.writeHead(404).end(); }
}).listen(4190, '127.0.0.1');
