// Opstart, tilstand og gentegning (contracts/ui.md "Tilstande", data-model.md "Visningens tilstand").
// Tilstanden gemmes kun i hukommelsen, så siden altid åbner i "Mine kanaler" + "Nu" (FR-007, FR-018).

import { hentData } from './data.js';
import { nu, naesteSkift } from './time.js';
import { tegnKanaler, tegnBesked, skiftBeskrivelse } from './render.js';
import { findDanskStemme, harDanskStemme, laesOp, stop, tekstForRaekke } from './speech.js';

const tilstand = {
  udvalg: 'mine',     // 'mine' | 'alle'
  tid: 'nu',          // 'nu' | 'senere' | 'i-morgen'
  talerKanal: null,   // id på kanalen, der læses op, eller 'alle'
};

let data = null;
let timer = null;

const $ = (sel) => document.querySelector(sel);

/** Kanalerne i den valgte visning (data-model.md Kanalliste.favorites / Kanalliste.channels). */
function synligeKanaler() {
  if (!data) return [];
  if (tilstand.udvalg === 'alle') return data.kanaler;
  const efterId = new Map(data.kanaler.map((k) => [k.id, k]));
  return data.config.favorites.map((id) => efterId.get(id)).filter(Boolean);
}

function opdaterKnapper() {
  const nuKnap = $('#knap-nu');
  const senereKnap = $('#knap-senere');
  const iMorgenKnap = $('#knap-i-morgen');
  const udvalgKnap = $('#knap-udvalg');
  nuKnap.setAttribute('aria-pressed', String(tilstand.tid === 'nu'));
  senereKnap.setAttribute('aria-pressed', String(tilstand.tid === 'senere'));
  iMorgenKnap.hidden = tilstand.tid === 'nu';
  iMorgenKnap.setAttribute('aria-pressed', String(tilstand.tid === 'i-morgen'));
  const alle = tilstand.udvalg === 'alle';
  udvalgKnap.textContent = alle ? 'Mine kanaler' : 'Alle kanaler';
  udvalgKnap.setAttribute('aria-label', alle ? 'Vis kun mine kanaler' : 'Vis alle kanaler');
  const laesAlle = $('#knap-laes-alle');
  laesAlle.disabled = !harDanskStemme();
  laesAlle.textContent = !harDanskStemme() ? 'Dansk stemme mangler' : tilstand.talerKanal === 'alle' ? 'Stop oplæsning' : 'Læs alle op';
  laesAlle.setAttribute('aria-label', !harDanskStemme() ? 'Dansk stemme mangler'
    : tilstand.talerKanal === 'alle' ? 'Stop oplæsning' : 'Læs alle op, alle programmer på skærmen');
}

function tegn() {
  const tidspunkt = nu();
  const main = $('#kanaler');
  tegnBesked($('#besked'), { ...data, tidspunkt });
  tegnKanaler(main, synligeKanaler(), {
    tid: tilstand.tid,
    tidspunkt,
    tale: { talerKanal: tilstand.talerKanal, harStemme: harDanskStemme() },
  });
  main.setAttribute('aria-busy', 'false');
  opdaterKnapper();
  planlaegNaeste(tidspunkt);
}

function planlaegNaeste(tidspunkt) {
  clearTimeout(timer);
  timer = setTimeout(tegn, naesteSkift(data?.kanaler ?? [], tidspunkt));
}

function stopTale() {
  stop();
  tilstand.talerKanal = null;
}

function laesKanal(id) {
  if (tilstand.talerKanal === id) {
    stopTale();
    tegn();
    return;
  }
  const kanal = synligeKanaler().find((k) => k.id === id);
  if (!kanal) return;
  tilstand.talerKanal = id;
  laesOp([tekstForRaekke(kanal, { tid: tilstand.tid, tidspunkt: nu() })], () => {
    tilstand.talerKanal = null;
    tegn();
  });
  tegn();
}

function laesAlle() {
  if (tilstand.talerKanal === 'alle') {
    stopTale();
    tegn();
    return;
  }
  const tidspunkt = nu();
  const tekster = synligeKanaler().map((k) => tekstForRaekke(k, { tid: tilstand.tid, tidspunkt }));
  const besked = $('#besked').textContent.trim();
  if (besked) tekster.unshift(besked);
  tilstand.talerKanal = 'alle';
  laesOp(tekster, () => {
    tilstand.talerKanal = null;
    tegn();
  });
  tegn();
}

function skift(aendring) {
  stopTale();
  Object.assign(tilstand, aendring);
  tegn();
  window.scrollTo({ top: 0 });
}

function forbind() {
  $('#knap-nu').addEventListener('click', () => skift({ tid: 'nu' }));
  $('#knap-senere').addEventListener('click', () => skift({ tid: 'senere' }));
  $('#knap-i-morgen').addEventListener('click', () => skift({ tid: 'i-morgen' }));
  $('#knap-udvalg').addEventListener('click', () => skift({ udvalg: tilstand.udvalg === 'alle' ? 'mine' : 'alle' }));
  $('#knap-laes-alle').addEventListener('click', laesAlle);

  $('#kanaler').addEventListener('click', (e) => {
    const laes = e.target.closest('button.laes-op');
    if (laes && !laes.disabled) {
      laesKanal(laes.dataset.kanal);
      return;
    }
    const titel = e.target.closest('button.titel');
    if (titel) {
      skiftBeskrivelse(titel.dataset.noegle);
      tegn();
      document.querySelector(`button.titel[data-noegle="${CSS.escape(titel.dataset.noegle)}"]`)?.focus();
    }
  });

  // Når iPad'en vågner, kan timeren være forsinket: tegn med det samme.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && data) tegn();
  });
}

async function start() {
  forbind();
  const [d] = await Promise.all([hentData(), findDanskStemme()]);
  data = d;
  tegn();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

start();
