// Indlæser config.json og data/guide.json (contracts/config.md, contracts/guide.schema.json).
// Felter: data-model.md Kanalliste.theme, .textScale, .channels, .favorites

const STANDARD_KONFIG = { version: 1, favorites: [], channels: [], theme: 'light', textScale: 1, layout: 'list', readOnChange: false };

async function hentJson(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return { data: await res.json(), fraCache: res.headers.get('x-fra-cache') === '1' };
}

export function anvendTema(config) {
  const root = document.documentElement;
  root.dataset.tema = config.theme === 'dark' ? 'dark' : 'light';
  const skala = Number(config.textScale);
  root.style.setProperty('--skala', Number.isFinite(skala) && skala >= 0.8 && skala <= 3 ? skala : 1);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = config.theme === 'dark' ? '#000000' : '#FFFFF5';
}

/**
 * Returnerer { config, kanaler, generatedAt, fraCache, fejl }.
 * kanaler: alle kanaler i config.channels' rækkefølge; kanaler uden data får en tom programliste.
 */
export async function hentData() {
  let config = STANDARD_KONFIG;
  let fraCache = false;
  try {
    const r = await hentJson('config.json');
    config = { ...STANDARD_KONFIG, ...r.data };
    fraCache ||= r.fraCache;
  } catch {
    // Uden konfiguration vises alle kanaler fra guiden.
  }
  anvendTema(config);
  document.documentElement.dataset.visning = config.layout === 'big' ? 'stor' : 'liste';

  let guide = null;
  let fejl = null;
  try {
    const r = await hentJson('data/guide.json');
    guide = r.data;
    fraCache ||= r.fraCache;
  } catch (err) {
    fejl = err;
  }

  const iGuide = new Map((guide?.channels ?? []).map((c) => [c.id, c]));
  const ids = config.channels.length ? config.channels : [...iGuide.keys()];
  const kanaler = ids.map((id) => {
    const k = iGuide.get(id);
    return { id, name: k?.name ?? id, programs: k?.programs ?? [] };
  });

  const favorites = config.favorites.filter((id) => ids.includes(id));
  return {
    config: { ...config, favorites: favorites.length ? favorites : ids.slice(0, 5) },
    kanaler,
    generatedAt: guide?.generatedAt ?? null,
    fraCache: fraCache || (typeof navigator !== 'undefined' && navigator.onLine === false && !!guide),
    fejl,
  };
}
