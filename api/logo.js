'use strict';
// Função separada só para os ícones das lojas: buscar o ícone no site da empresa pode
// demorar alguns segundos na primeira vez e não deve ocupar a função que serve os dados do app.
const { logoFor } = require('../server/logo');

module.exports = async (req, res) => {
  let key;
  try {
    const url = new URL(req.url, 'http://x');
    key = url.searchParams.get('d') || decodeURIComponent(url.pathname.replace(/^\/api\/logo\/?/, ''));
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('');
  }
  let r = { status: 404 };
  try { r = await logoFor(key); } catch { /* sem ícone: o app usa o desenho */ }
  if (r.status !== 200) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400, s-maxage=604800' });
    return res.end('');
  }
  res.writeHead(200, {
    'Content-Type': r.type,
    'Cache-Control': 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=604800',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  res.end(req.method === 'HEAD' ? '' : r.buf);
};
