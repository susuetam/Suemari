'use strict';
/** CDI anual do Banco Central (SGS 4389), com cache de 24 h e último valor salvo em db.fun.cdi. */
const URL_BCB = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json';
const TTL = 24 * 3600_000;
let cache = null; // { at, value }

function _resetCache() { cache = null; }

async function fetchCdi(fetchImpl) {
  const res = await fetchImpl(URL_BCB, { signal: AbortSignal.timeout(5000), headers: { Accept: 'application/json' } });
  if (!res || !res.ok) throw new Error('CDI indisponível');
  const rows = await res.json();
  const row = Array.isArray(rows) ? rows[rows.length - 1] : null;
  const pct = Number(String(row?.valor ?? '').replace(',', '.'));
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(row?.data || ''));
  if (!Number.isFinite(pct) || pct <= 0 || pct > 100 || !m) throw new Error('CDI inválido');
  return { annualPct: pct, asOf: `${m[3]}-${m[2]}-${m[1]}`, stale: false };
}

/** `fun` (opcional) é o objeto db.fun do espaço, onde o último valor fica guardado. */
async function getCdi(fetchImpl = fetch, now = Date.now(), fun = null) {
  if (cache && now - cache.at < TTL && now >= cache.at) return cache.value;
  try {
    const value = await fetchCdi(fetchImpl);
    cache = { at: now, value };
    if (fun) fun.cdi = { annualPct: value.annualPct, asOf: value.asOf };
    return value;
  } catch {
    const s = fun?.cdi;
    if (s && Number.isFinite(s.annualPct) && s.annualPct > 0) return { annualPct: s.annualPct, asOf: String(s.asOf || ''), stale: true };
    throw new Error('Não consegui buscar o CDI agora.');
  }
}

module.exports = { getCdi, _resetCache };
