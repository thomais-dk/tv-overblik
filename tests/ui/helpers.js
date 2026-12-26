// Fælles hjælpere til UI-testene: faste testdata, fast klokkeslæt og en falsk talesyntese.
import { readFileSync } from 'node:fs';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));

/** Lørdag 26.12.2026 kl. 19.40 dansk tid. */
export const NU = new Date('2026-12-26T18:40:00.000Z');

/**
 * Åbner siden med testdata og et fast klokkeslæt (Playwright clock styrer både Date og timere).
 * Valgfrit: guide/config overstyrer testdata, fraCache markerer data som hentet uden net,
 * guideStatus giver en fejlstatus, stemmer styrer den falske talesyntese.
 */
export async function aabn(page, {
  nu = NU, guide = fixture('guide.json'), config = fixture('config.json'),
  fraCache = false, guideStatus = 200, stemmer = [{ name: 'Sara', lang: 'da-DK' }],
} = {}) {
  await page.clock.install({ time: nu });
  await installerFalskTale(page, stemmer);
  const state = { guide, config };
  await page.route('**/config.json', (route) => route.fulfill({ json: state.config }));
  await page.route('**/data/guide.json', (route) => {
    if (guideStatus !== 200) return route.fulfill({ status: guideStatus, body: 'fejl' });
    return route.fulfill({ json: state.guide, headers: fraCache ? { 'x-fra-cache': '1' } : {} });
  });
  await page.goto('/');
  await page.locator('main[aria-busy="false"]').waitFor();
  return state;
}

/** Erstatter window.speechSynthesis med en optager. Udtalelser ligger i window.__tale. */
export async function installerFalskTale(page, stemmer) {
  await page.addInitScript((voices) => {
    window.__tale = [];
    window.__annulleret = 0;
    const kø = [];
    const synth = {
      speaking: false,
      getVoices: () => voices,
      onvoiceschanged: null,
      addEventListener() {},
      removeEventListener() {},
      speak(u) {
        kø.push(u);
        window.__tale.push({ text: u.text, lang: u.lang, voice: u.voice?.name ?? null });
        synth.speaking = true;
      },
      cancel() {
        window.__annulleret++;
        kø.splice(0).forEach((u) => u.onend?.());
        synth.speaking = false;
      },
      /** Testhjælper: afslut den forreste udtalelse. */
      __afslut() {
        const u = kø.shift();
        u?.onend?.();
        synth.speaking = kø.length > 0;
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; this.lang = ''; this.voice = null; this.onend = null; this.onerror = null; }
    };
  }, stemmer);
}

export const tale = (page) => page.evaluate(() => window.__tale);

export function kanalRaekke(page, navn) {
  return page.locator('article.kanal', { has: page.locator('.kanal-navn', { hasText: new RegExp(`^${navn}$`) }) });
}
