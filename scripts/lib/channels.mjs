// Læser kanallisten i iptv-org/epg's format (data/channels.xml).
// Kun de felter, vi bruger: xmltv_id (vores id) og navnet.

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };

function decode(text) {
  return text.replace(/&(amp|lt|gt|quot|apos);/g, (m) => ENTITIES[m]);
}

export function parseChannels(xml) {
  const withoutComments = xml.replace(/<!--[\s\S]*?-->/g, '');
  const channels = [];
  for (const match of withoutComments.matchAll(/<channel\b([^>]*)>([^<]*)<\/channel>/g)) {
    const id = /\bxmltv_id="([^"]*)"/.exec(match[1])?.[1];
    if (!id) continue;
    channels.push({ id: decode(id), name: decode(match[2].trim()) });
  }
  return channels;
}
