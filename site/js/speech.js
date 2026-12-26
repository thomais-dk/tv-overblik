// Oplæsning på dansk med Web Speech API (research.md R8, contracts/ui.md "Oplæsning").
// Tale skal altid startes direkte fra et tryk, fordi iOS ellers blokerer den.

import { tidSomOrd, nuOgSenere, formatDato, naesteMidnat } from './time.js';
import { senereProgrammer, iMorgenProgrammer } from './render.js';

let stemme = null;
let aktivId = 0;

function synth() {
  return typeof window !== 'undefined' ? window.speechSynthesis : undefined;
}

function vaelgStemme() {
  const stemmer = synth()?.getVoices?.() ?? [];
  return stemmer.find((v) => v.lang?.toLowerCase().startsWith('da')) ?? null;
}

/** Finder en dansk stemme. iOS indlæser stemmerne forsinket, så vi venter kort på "voiceschanged". */
export function findDanskStemme(ventMs = 1500) {
  const s = synth();
  if (!s) return Promise.resolve(null);
  stemme = vaelgStemme();
  if (stemme) return Promise.resolve(stemme);
  return new Promise((resolve) => {
    const faerdig = () => {
      stemme = vaelgStemme();
      resolve(stemme);
    };
    const timer = setTimeout(faerdig, ventMs);
    const handler = () => {
      clearTimeout(timer);
      faerdig();
    };
    if (s.addEventListener) s.addEventListener('voiceschanged', handler, { once: true });
    else s.onvoiceschanged = handler;
  });
}

export function harDanskStemme() {
  return !!stemme;
}

/** Læser teksterne op efter hinanden. onSlut kaldes, når alt er læst op eller stoppet. */
export function laesOp(tekster, onSlut) {
  const s = synth();
  if (!s || !stemme) return;
  s.cancel();
  const id = ++aktivId;
  let tilbage = tekster.length;
  const slut = () => {
    if (id !== aktivId) return;
    tilbage--;
    if (tilbage <= 0) onSlut?.();
  };
  for (const tekst of tekster) {
    const u = new SpeechSynthesisUtterance(tekst);
    u.lang = 'da-DK';
    u.voice = stemme;
    u.rate = 0.9;
    u.onend = slut;
    u.onerror = slut;
    s.speak(u);
  }
}

export function stop() {
  aktivId++;
  synth()?.cancel();
}

/** Teksten for én række i den aktuelle visning. */
export function tekstForRaekke(kanal, { tid, tidspunkt }) {
  if (tid === 'senere' || tid === 'i-morgen') {
    const programmer = tid === 'senere' ? senereProgrammer(kanal, tidspunkt) : iMorgenProgrammer(kanal, tidspunkt);
    if (!programmer.length) return `${kanal.name}. Ingen oplysninger.`;
    const intro = tid === 'senere' ? 'Senere' : `I morgen, ${formatDato(naesteMidnat(tidspunkt).toISOString())}`;
    return `${kanal.name}. ${intro}: ${programmer.map((p) => `Klokken ${tidSomOrd(p.start)}: ${p.title}.`).join(' ')}`;
  }
  const { nu, stop: slut } = nuOgSenere(kanal.programs, tidspunkt);
  if (!nu) return `${kanal.name}. Ingen oplysninger.`;
  return `${kanal.name}. Nu: ${nu.title}.${slut ? ` Slutter klokken ${tidSomOrd(slut)}.` : ''}`;
}
