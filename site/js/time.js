// Tid og datoer i Europe/Copenhagen (research.md R6, contracts/ui.md).

const TZ = 'Europe/Copenhagen';
const klokFormat = new Intl.DateTimeFormat('da-DK', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const datoFormat = new Intl.DateTimeFormat('da-DK', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const delFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const CIFRE = ['nul', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni'];
const MAX_TIMER = 5 * 60 * 1000;

export function nu() {
  return new Date();
}

/** "20.00" */
export function formatTid(iso) {
  return klokFormat.format(new Date(iso));
}

/** "lørdag 26. december" */
export function formatDato(iso) {
  return datoFormat.format(new Date(iso));
}

/** Til talesyntesen: "20 nul nul", "20 nul fem", "20 30" (contracts/ui.md "Oplæsning"). */
export function tidSomOrd(iso) {
  const [timer, minutter] = formatTid(iso).split('.');
  const t = String(Number(timer));
  if (minutter[0] === '0') return `${t} nul ${CIFRE[Number(minutter[1])]}`;
  return `${t} ${minutter}`;
}

/** Program.stop, eller næste programs start, når stop mangler (data-model.md Program.stop). */
export function effektivStop(program, naeste) {
  return program.stop ?? naeste?.start ?? null;
}

/** Det program, der vises nu, og de følgende. */
export function nuOgSenere(programs, tidspunkt) {
  const t = tidspunkt.getTime();
  const idx = programs.findIndex((p, i) => {
    const slut = effektivStop(p, programs[i + 1]);
    return Date.parse(p.start) <= t && (slut === null || Date.parse(slut) > t);
  });
  if (idx >= 0) return { nu: programs[idx], stop: effektivStop(programs[idx], programs[idx + 1]), senere: programs.slice(idx + 1) };
  return { nu: null, stop: null, senere: programs.filter((p) => Date.parse(p.start) > t) };
}

function lokaleDele(date) {
  const d = Object.fromEntries(delFormat.formatToParts(date).map((p) => [p.type, p.value]));
  return { dato: `${d.year}-${d.month}-${d.day}`, minutter: Number(d.hour) * 60 + Number(d.minute) };
}

/** Kalenderdag i København, fx "2026-12-26". */
export function lokalDato(date) {
  return lokaleDele(date).dato;
}

/** Næste midnat i København (tager højde for sommertid ved at gå frem i hele minutter). */
export function naesteMidnat(date) {
  const { dato, minutter } = lokaleDele(date);
  let kandidat = new Date(date.getTime() + (24 * 60 - minutter) * 60000);
  kandidat.setSeconds(0, 0);
  // Justér ved sommertidsskift, så vi rammer 00.00 lokal tid.
  for (let i = 0; i < 3 && lokaleDele(kandidat).dato === dato; i++) kandidat = new Date(kandidat.getTime() + 3600000);
  while (lokaleDele(new Date(kandidat.getTime() - 3600000)).dato !== dato) kandidat = new Date(kandidat.getTime() - 3600000);
  return kandidat;
}

/** Hvornår siden skal tegnes igen: næste programslut eller midnat, højst 5 minutter frem (FR-005). */
export function naesteSkift(kanaler, tidspunkt) {
  const t = tidspunkt.getTime();
  let naeste = Math.min(naesteMidnat(tidspunkt).getTime(), t + MAX_TIMER);
  for (const kanal of kanaler) {
    const { stop, senere } = nuOgSenere(kanal.programs, tidspunkt);
    const kandidater = [stop, senere[0]?.start].filter(Boolean).map(Date.parse);
    for (const k of kandidater) if (k > t && k < naeste) naeste = k;
  }
  return Math.max(naeste - t, 1000);
}
