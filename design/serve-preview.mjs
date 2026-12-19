import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const raiz = new URL('./finny-canvas/project/', import.meta.url);
const paginas = new Map([
  ['/', 'Main.dc.html'],
  ['/Main.html', 'Main.dc.html'],
  ['/Finny-3b-Proxima-Fatura.html', 'Finny-3b-Proxima-Fatura.dc.html']
]);
createServer(async (req, res) => {
  try {
    const nome = paginas.get(new URL(req.url, 'http://x').pathname);
    if (!nome) return res.writeHead(404).end();
    const conteudo = await readFile(new URL(nome, raiz));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(conteudo);
  } catch { res.writeHead(404).end(); }
}).listen(4190, '127.0.0.1');
