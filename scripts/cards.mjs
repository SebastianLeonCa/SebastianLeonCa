// Draws the project cards of the profile README. Run it only when a project changes: node scripts/cards.mjs
import { writeFileSync } from 'node:fs';

const mono = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
const sans = '-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif';
const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const colors = { k: '#14120f', w: '#f3ead9', o: '#e8a33d', r: '#f05138', g: '#4f8f86', b: '#3f7fd0', s: '#55535c' };

const cards = {
  'ledger-api': {
    lines: ['Payments API with a double-entry ledger.', 'Retrying a transfer never charges twice.'], stack: 'Java · Spring Boot · PostgreSQL · Redis',
    icon: ['............', '.oooooooooo.', '.okkkkkkoko.', '.oooooooooo.', '............', '.wwwwwwwwww.', '.wkkkkkkwkw.', '.wwwwwwwwww.', '............', '.gggggggggg.', '.gkkkkkkgkg.', '.gggggggggg.'],
  },
  'ledger-ios': {
    lines: ['SwiftUI app for ledger-api, with two-factor', 'transfers and no third-party code.'], stack: 'Swift · SwiftUI · Swift Concurrency',
    icon: ['..ssssssss..', '..skkkkkks..', '..skkkkkks..', '..skkookks..', '..skokkoks..', '..skokkoks..', '..soooooos..', '..soookoos..', '..soookoos..', '..soooooos..', '..skkkkkks..', '..ssssssss..'],
  },
  MyBasics: {
    lines: ['Everyday spending on iPhone: monthly charts,', 'shared expenses and subscriptions.'], stack: 'Swift · SwiftUI · Supabase',
    icon: ['....rrroo...', '..rrrrrooo..', '.rrrrrroooo.', '.rrr....ooo.', 'rrr......ooo', 'rrr......ooo', 'ggg......www', 'ggg......www', '.ggg....www.', '.gggggwwwww.', '..ggggwwww..', '....ggww....'],
  },
  portfolio: {
    lines: ['My site: the projects above, explained with', 'small demos you can play with.'], stack: 'Astro · TypeScript · CSS',
    icon: ['............', 'ssssssssssss', 'srksoskgssss', 'ssssssssssss', 'swwwwwwwwwws', 'swkkkkwwwwws', 'swwwwwwwoows', 'swkkkwwooows', 'swwwwwwoooos', 'swbbwwwwwwws', 'swwwwwwwwwws', 'ssssssssssss'],
  },
};

for (const [name, { lines, stack, icon }] of Object.entries(cards)) {
  const pixels = icon.flatMap((row, y) => [...row].map((c, x) => (colors[c] ? `<rect x="${24 + x * 5}" y="${30 + y * 5}" width="5" height="5" fill="${colors[c]}"/>` : ''))).join('');
  const label = `${name}: ${lines.join(' ')} ${stack}`;
  writeFileSync(new URL(`../assets/card-${name.toLowerCase()}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 130" width="420" height="130" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><rect x=".5" y=".5" width="419" height="129" rx="10" fill="#1f1b16" stroke="#4a3526"/><g shape-rendering="crispEdges">${pixels}</g><text x="104" y="42" font-family="${mono}" font-size="17" font-weight="700" fill="#f3ead9">${esc(name)}</text>${lines.map((line, i) => `<text x="104" y="${65 + i * 18}" font-family="${sans}" font-size="13" fill="#d9ccb4">${esc(line)}</text>`).join('')}<text x="104" y="109" font-family="${mono}" font-size="11" fill="#e8a33d">${esc(stack)}</text></svg>\n`);
}
