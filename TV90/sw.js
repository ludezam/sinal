// A programação depende do YouTube. Não interceptar downloads nem outros sites.
self.addEventListener('fetch', event => {
  const request = event.request;
  const base = self.registration.scope;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      ![base, base + 'index.html'].includes(url.href)) return;
  event.respondWith(fetch(request).catch(() => new Response(`<!doctype html>
<html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TV Retrô LDZ</title><body style="background:#131522;color:#fff2d9;text-align:center;font:18px system-ui;padding:15vh 1em">
<h1>TV Retrô LDZ</h1><p>Sem sinal. Confira sua conexão com a internet.</p>
<a style="color:#92ff55" href="./">Tentar novamente</a></body></html>`, {
    headers: {'Content-Type':'text/html; charset=utf-8'}
  })));
});
