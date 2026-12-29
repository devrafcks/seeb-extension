import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

/** A página de teste do widget, sem o widget. /com-widget traz os dois; /restrito tem CSP rígida. */
createServer(async (request, response) => {
  if (request.url === '/photo.png') return response.writeHead(200, { 'Content-Type': 'image/png' }).end(await readFile('tests/photo.png'));
  if (!['/', '/com-widget', '/restrito', '/recursos'].includes(request.url)) return response.writeHead(404).end();
  const html = await readFile(request.url === '/recursos' ? 'tests/features.html' : 'tests/site.html', 'utf8');
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    ...(request.url === '/restrito' && { 'Content-Security-Policy': "default-src 'none'; script-src 'nonce-a'; style-src 'nonce-a'; require-trusted-types-for 'script'" }),
  });
  response.end(request.url === '/com-widget' ? html.replace('</body>', '<script>const w = document.createElement("seeb-widget"); w.attachShadow({ mode: "open" }).innerHTML = "<p>do site</p>"; document.body.append(w);</script></body>') : html);
}).listen(4182);
