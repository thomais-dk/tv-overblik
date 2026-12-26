// Opretter, opdaterer eller lukker GitHub-issuet med mærket "datafejl" (research.md R5).
// Læser health.json (fra build-guide) og config-error.txt (fra build-config, hvis den fejlede).
// Kræver GITHUB_TOKEN og GITHUB_REPOSITORY. Valgfrit: RUN_URL, BUILD_RESULT.

import { existsSync, readFileSync } from 'node:fs';

const LABEL = 'datafejl';
const TITEL = 'Tv-overblik: programdata eller konfiguration skal tjekkes';

function læsTilstand() {
  const konfigFejl = existsSync('config-error.txt') ? readFileSync('config-error.txt', 'utf8').trim() : null;
  const health = existsSync('health.json') ? JSON.parse(readFileSync('health.json', 'utf8')) : null;
  const byggetFejlede = process.env.BUILD_RESULT && process.env.BUILD_RESULT !== 'success';
  return { konfigFejl, health, byggetFejlede };
}

function dansk(isoTid) {
  if (!isoTid) return 'aldrig';
  return new Intl.DateTimeFormat('da-DK', {
    timeZone: 'Europe/Copenhagen', dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(isoTid));
}

export function lavRapport({ konfigFejl, health, byggetFejlede }, runUrl) {
  const dele = [];
  if (konfigFejl) {
    dele.push(
      '## Fejl i konfigurationen',
      'Siden er **ikke** opdateret. Ret `config/tv-overblik.yaml`:',
      '```text', konfigFejl, '```',
    );
  }
  if (health && health.state !== 'sund') {
    dele.push(
      '## Kanaler uden friske programdata',
      `${health.freshCount} af ${health.channelCount} kanaler er hentet inden for 24 timer. ` +
        'Disse kanaler viser gamle data eller "Ingen oplysninger":',
      '',
      '| Kanal | Sidst hentet |', '| --- | --- |',
      ...health.staleChannels.map((c) => `| ${c.name} (\`${c.id}\`) | ${dansk(c.fetchedAt)} |`),
      '',
      'Sker det flere dage i træk for de samme kanaler, har kilden sandsynligvis ændret sig. ' +
        'Se research.md R1 for kilderne og plan B.',
    );
  }
  if (byggetFejlede && !konfigFejl && !health) {
    dele.push('## Kørslen fejlede', 'Datahentningen eller udgivelsen fejlede, før der kunne laves en rapport.');
  }
  if (!dele.length) return null;
  if (runUrl) dele.push('', `[Se kørslen](${runUrl})`);
  dele.push('', '_Issuet lukkes automatisk, når en kørsel er i orden._');
  return dele.join('\n');
}

async function gh(path, { method = 'GET', body } = {}) {
  const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok && res.status !== 422) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

async function main() {
  if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_REPOSITORY) {
    console.error('GITHUB_TOKEN og GITHUB_REPOSITORY skal være sat.');
    process.exit(1);
  }
  const rapport = lavRapport(læsTilstand(), process.env.RUN_URL);
  const åbne = await gh(`/issues?labels=${LABEL}&state=open&per_page=1`);
  const åbent = åbne[0];

  if (!rapport) {
    if (åbent) {
      await gh(`/issues/${åbent.number}/comments`, { method: 'POST', body: { body: 'Kørslen er i orden igen. Lukker issuet.' } });
      await gh(`/issues/${åbent.number}`, { method: 'PATCH', body: { state: 'closed', state_reason: 'completed' } });
      console.log(`Alt i orden. Lukkede issue #${åbent.number}.`);
    } else {
      console.log('Alt i orden.');
    }
    return;
  }

  if (åbent) {
    await gh(`/issues/${åbent.number}`, { method: 'PATCH', body: { body: rapport } });
    await gh(`/issues/${åbent.number}/comments`, { method: 'POST', body: { body: `Stadig ikke i orden (${dansk(new Date().toISOString())}).` } });
    console.log(`Opdaterede issue #${åbent.number}.`);
  } else {
    await gh('/labels', { method: 'POST', body: { name: LABEL, color: 'd93f0b', description: 'Programdata eller konfiguration skal tjekkes' } });
    const nyt = await gh('/issues', { method: 'POST', body: { title: TITEL, body: rapport, labels: [LABEL] } });
    console.log(`Oprettede issue #${nyt.number}.`);
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
