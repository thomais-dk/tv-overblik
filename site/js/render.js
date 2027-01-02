// Tegner kanalrækker og beskeder (contracts/ui.md).
// Felter: data-model.md Kanal.programs, Program.start, Program.stop, Program.description,
// Programoversigt.generatedAt

import { formatTid, formatDato, nuOgSenere, lokalDato, naesteMidnat } from './time.js';

const TIME = 3600 * 1000;

function el(tag, attrs = {}, ...born) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const b of born.flat()) if (b) e.append(b);
  return e;
}

/** Tilstand for åbne beskrivelser: "kanal|start". Bevares mellem gentegninger. */
const aabneBeskrivelser = new Set();

function titelKnap(kanal, program) {
  // Uden beskrivelse er titlen almindelig tekst, så VoiceOver ikke møder en knap, der intet gør.
  if (!program.description) return [el('p', { class: 'titel', text: program.title })];
  const noegle = `${kanal.id}|${program.start}`;
  const aaben = aabneBeskrivelser.has(noegle);
  const knap = el('button', {
    type: 'button', class: 'titel',
    'aria-expanded': String(aaben),
    'aria-label': `${program.title}, ${aaben ? 'skjul' : 'vis'} beskrivelse`,
    'data-noegle': noegle,
    text: program.title,
  });
  return aaben ? [knap, el('p', { class: 'beskrivelse', text: program.description })] : [knap];
}

export function skiftBeskrivelse(noegle) {
  if (aabneBeskrivelser.has(noegle)) aabneBeskrivelser.delete(noegle);
  else aabneBeskrivelser.add(noegle);
}

function laesOpKnap(kanal, { taler, harStemme }) {
  if (!harStemme) {
    return el('button', {
      type: 'button', class: 'laes-op ingen-stemme', disabled: true,
      'aria-label': `Dansk stemme mangler. Læs op: ${kanal.name}`, text: 'Dansk stemme mangler',
    });
  }
  return el('button', {
    type: 'button', class: 'laes-op', 'data-kanal': kanal.id,
    'aria-label': taler ? 'Stop oplæsning' : `Læs op: ${kanal.name}`,
    text: taler ? '⏹' : '🔊',
  });
}

function raekke(kanal, indhold, tale) {
  return el('article', { class: 'kanal', 'data-kanal': kanal.id, 'aria-label': kanal.name },
    el('div', { class: 'indhold' }, el('h2', { class: 'kanal-navn', text: kanal.name }), ...indhold),
    laesOpKnap(kanal, { taler: tale.talerKanal === kanal.id, harStemme: tale.harStemme }),
  );
}

const ingenData = () => el('p', { class: 'ingen-data', text: 'Ingen oplysninger' });

function indholdNu(kanal, tidspunkt) {
  const { nu, stop } = nuOgSenere(kanal.programs, tidspunkt);
  if (!nu) return [ingenData()];
  return [...titelKnap(kanal, nu), stop ? el('p', { class: 'tid', text: `slutter ${formatTid(stop)}` }) : null];
}

/** De næste 3 programmer efter det nuværende (contracts/ui.md "Senere"). */
export function senereProgrammer(kanal, tidspunkt) {
  return nuOgSenere(kanal.programs, tidspunkt).senere.slice(0, 3);
}

/** Programmer med start mellem næste midnat og midnatten efter (P3, "I morgen"). */
export function iMorgenProgrammer(kanal, tidspunkt) {
  const fra = naesteMidnat(tidspunkt);
  const til = naesteMidnat(new Date(fra.getTime() + 60000));
  return kanal.programs.filter((p) => {
    const s = Date.parse(p.start);
    return s >= fra.getTime() && s < til.getTime();
  });
}

function programListe(kanal, programmer) {
  if (!programmer.length) return [ingenData()];
  return [el('ul', { class: 'senere-liste' },
    programmer.map((p) => el('li', {}, el('span', { class: 'klokken', text: formatTid(p.start) }), ' ', p.title)))];
}

/** Tegner rækkerne for den valgte visning ("nu", "senere" eller "i-morgen"). */
export function tegnKanaler(container, kanaler, { tid, tidspunkt, tale }) {
  const raekker = kanaler.map((kanal) => {
    if (tid === 'senere') return raekke(kanal, programListe(kanal, senereProgrammer(kanal, tidspunkt)), tale);
    if (tid === 'i-morgen') return raekke(kanal, programListe(kanal, iMorgenProgrammer(kanal, tidspunkt)), tale);
    return raekke(kanal, indholdNu(kanal, tidspunkt), tale);
  });
  if (tid === 'i-morgen') {
    const dag = formatDato(naesteMidnat(tidspunkt).toISOString());
    raekker.unshift(el('h1', { class: 'dag-overskrift', text: `I morgen, ${dag}` }));
  }
  container.replaceChildren(...raekker);
}

/**
 * Stor visning (User Story 6, contracts/ui.md "Stor visning"): én kanal, hvor hele fladen er én
 * knap, der læser kanalen op. Indholdet er tekst-elementer, fordi en knap ikke må indeholde
 * andre knapper eller lister.
 */
export function tegnStor(container, kanal, { tid, tidspunkt, tale, nr, antal }) {
  if (!kanal) {
    container.replaceChildren(el('p', { class: 'ingen-data', text: 'Ingen kanaler valgt.' }));
    return;
  }
  const linje = (cls, text) => el('span', { class: cls, text });
  const indhold = [];
  if (tid === 'nu') {
    const { nu: program, stop } = nuOgSenere(kanal.programs, tidspunkt);
    if (program) {
      indhold.push(linje('titel', program.title));
      if (stop) indhold.push(linje('tid', `slutter ${formatTid(stop)}`));
    } else {
      indhold.push(linje('ingen-data', 'Ingen oplysninger'));
    }
  } else {
    const programmer = tid === 'senere' ? senereProgrammer(kanal, tidspunkt) : iMorgenProgrammer(kanal, tidspunkt);
    if (tid === 'i-morgen') indhold.push(linje('dag', `I morgen, ${formatDato(naesteMidnat(tidspunkt).toISOString())}`));
    indhold.push(programmer.length
      ? el('span', { class: 'senere-liste' }, programmer.map((p) =>
        el('span', { class: 'linje' }, el('span', { class: 'klokken', text: formatTid(p.start) }), ' ', p.title)))
      : linje('ingen-data', 'Ingen oplysninger'));
  }
  const taler = tale.talerKanal === kanal.id;
  const knap = el('button', {
    type: 'button', class: 'stor-flade', 'data-kanal': kanal.id,
    'aria-label': !tale.harStemme ? `${kanal.name}. Dansk stemme mangler` : taler ? 'Stop oplæsning' : `Læs op: ${kanal.name}`,
  },
  el('span', { class: 'stor-top' },
    linje('kanal-navn', kanal.name),
    el('span', { class: 'stor-fod' },
      linje('laes-op-ikon', !tale.harStemme ? 'Dansk stemme mangler' : taler ? '⏹' : '🔊'),
      linje('placering', `${nr} / ${antal}`))),
  ...indhold,
  );
  container.replaceChildren(knap);
}

/** Beskeder øverst (contracts/ui.md "Beskeder"). Returnerer teksten, så den kan læses op. */
export function tegnBesked(container, { generatedAt, fraCache, fejl, tidspunkt }) {
  let tekst = '';
  if (!generatedAt) {
    tekst = 'Programoversigten kunne ikke hentes. Prøv igen senere.';
  } else if (fraCache || fejl) {
    tekst = 'Ingen forbindelse. Viser de senest hentede programmer.';
  } else if (tidspunkt.getTime() - Date.parse(generatedAt) > 24 * TIME) {
    const dag = lokalDato(new Date(generatedAt)) === lokalDato(tidspunkt) ? 'i dag' : formatDato(generatedAt);
    tekst = `Oplysningerne kan være forældede. Senest opdateret ${dag} kl. ${formatTid(generatedAt)}.`;
  }
  container.replaceChildren(...(tekst ? [el('p', { text: tekst })] : []));
  return tekst;
}
