// Draws the pixel-art room of the profile README.
// Everything in it is real: the weather in Pittsburgh, my latest public commits and the languages I use.
// No dependencies. Usage: node scripts/room.mjs <output.svg> [weather code] [day|night]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const USER = 'SebastianLeonCa';
const REPOS = ['ledger-ios', 'ledger-api', 'MyBasics-iOS', 'SebastianLeonCa.github.io'];
const CITY = { name: 'PITTSBURGH', latitude: 40.44, longitude: -79.99 };
const BOOKS = {
  Swift: '#f05138', Java: '#e0a03a', TypeScript: '#3f7fd0', JavaScript: '#ecd24a', PLpgSQL: '#4f8f86', Kotlin: '#9a6bd6', Python: '#5fa05a', Astro: '#d8622f',
};
const P = 4; // size of one "pixel"

const esc = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const r = (x, y, w, h, fill, extra = '') => `<rect x="${x * P}" y="${y * P}" width="${w * P}" height="${h * P}" fill="${fill}"${extra && ' ' + extra}/>`;

// ---------- data ----------

async function json(url) {
  const headers = { accept: 'application/json', 'user-agent': USER };
  if (url.includes('api.github.com') && process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).hostname}`);
  return response.json();
}

async function commits() {
  const lists = await Promise.all(REPOS.map(async (repo) => {
    const list = await json(`https://api.github.com/repos/${USER}/${repo}/commits?author=${USER}&per_page=12`);
    return list.map(({ commit }) => ({ repo: repo.replace('SebastianLeonCa.github.io', 'portfolio').replace('-iOS', ''), date: commit.author.date, text: commit.message.split('\n')[0] }));
  }));
  // A few from each repo, so one busy project does not fill the screen.
  return lists.flatMap((list) => list.filter(({ text }) => !text.startsWith('Merge ')).slice(0, 4)).sort((a, b) => b.date.localeCompare(a.date));
}

async function languages() {
  const bytes = {};
  for (const found of await Promise.all(REPOS.map((repo) => json(`https://api.github.com/repos/${USER}/${repo}/languages`)))) {
    for (const [name, size] of Object.entries(found)) if (BOOKS[name]) bytes[name] = (bytes[name] ?? 0) + size;
  }
  return Object.keys(bytes).sort((a, b) => bytes[b] - bytes[a]).slice(0, 7);
}

async function weather() {
  const { current } = await json(`https://api.open-meteo.com/v1/forecast?latitude=${CITY.latitude}&longitude=${CITY.longitude}&current=temperature_2m,weather_code,is_day`);
  return { code: current.weather_code, day: current.is_day === 1, celsius: Math.round(current.temperature_2m) };
}

// ---------- drawing ----------

const GLYPHS = {
  S: '01111 10000 10000 01110 00001 00001 11110', E: '11111 10000 10000 11110 10000 10000 11111', B: '11110 10001 10001 11110 10001 10001 11110',
  A: '01110 10001 10001 11111 10001 10001 10001', T: '11111 00100 00100 00100 00100 00100 00100', I: '111 010 010 010 010 010 111', N: '10001 11001 10101 10011 10001 10001 10001',
};

function word(text, x, y, fill) {
  let out = '';
  for (const letter of text) {
    const rows = GLYPHS[letter].split(' ');
    rows.forEach((row, j) => [...row].forEach((bit, i) => { if (bit === '1') out += r(x + i, y + j, 1, 1, fill); }));
    x += rows[0].length + 1;
  }
  return out;
}

/** Rows of characters, one per pixel. Dots are empty. */
const sprite = (x, y, rows, colors) => rows.flatMap((row, j) => {
  const runs = [];
  for (let i = 0; i < row.length;) {
    let end = i + 1;
    while (row[end] === row[i]) end++;
    if (row[i] !== '.') runs.push(r(x + i, y + j, end - i, 1, colors[row[i]]));
    i = end;
  }
  return runs;
}).join('');

const kind = (code) => code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : code >= 51 ? 'rain' : code >= 45 ? 'fog' : code >= 2 ? 'clouds' : 'clear';

function windowView({ code, day, celsius }) {
  const [x, y, w, h] = [10, 13, 50, 36];
  const sort = kind(code), grey = sort !== 'clear';
  const sky = day ? (grey ? '#9fb2bf' : '#7cc0ee') : (grey ? '#1b2333' : '#101b3c');
  let out = r(x, y, w, h, sky);
  if (!grey || code === 2) {
    out += day ? r(x + 29, y + 4, 7, 5, '#ffd65a') + r(x + 30, y + 3, 5, 7, '#ffd65a')
      : sprite(x + 36, y + 4, ['..aa...', '.aa....', 'aa.....', 'aa.....', 'aaa...a', '.aaaaa.', '..aaa..'], { a: '#f4ecd0' });
  }
  if (!day && !grey) for (const [i, j, d] of [[5, 5, 0], [14, 9, 1.2], [22, 4, 2], [30, 12, 0.6], [45, 15, 1.7], [9, 15, 2.4]]) out += r(x + i, y + j, 1, 1, '#fff', `class="star" style="animation-delay:-${d}s"`);
  if (grey && sort !== 'fog') {
    const cloud = day ? '#eef2f4' : '#47536a';
    const puff = (i, j) => r(x + i + 2, y + j, 7, 2, cloud) + r(x + i, y + j + 2, 13, 3, cloud);
    out += `<g class="drift">${puff(4, 4)}${puff(25, 8)}${puff(-26, 7)}</g>`;
  }
  // The yellow bridges of Pittsburgh.
  const hill = day ? '#5d7a63' : '#141a22', city = day ? '#6e8290' : '#232c3d', steel = day ? '#f2b62c' : '#b98a22';
  out += r(x, y + 25, w, 11, hill);
  for (const [i, j, width] of [[2, 18, 5], [8, 14, 4], [13, 20, 6], [30, 16, 5], [36, 11, 4], [41, 19, 6]]) out += r(x + i, y + j, width, 36 - j - 7, city) + (day ? '' : r(x + i + 1, y + j + 2, 1, 1, '#ffd98a') + r(x + i + 3, y + j + 4, 1, 1, '#ffd98a'));
  out += r(x, y + 29, w, 7, day ? '#4f88a8' : '#16263f') + r(x, y + 28, w, 1, steel);
  for (let i = 0; i <= 48; i += 2) { const sag = Math.round(7 * ((i % 24) - 12) ** 2 / 144); out += r(x + i, y + 27 - sag, 2, 1, steel) + r(x + i, y + 28 - sag, 1, sag, steel, 'opacity=".55"'); }
  out += r(x + 1, y + 34, 9, 1, '#fff', 'opacity=".18"') + r(x + 27, y + 32, 12, 1, '#fff', 'opacity=".18"');
  if (sort === 'rain' || sort === 'storm') for (let i = 0; i < 26; i++) out += r(x + (i * 7) % 50, y - 4 + (i * 11) % 36, 0.5, 3, '#cfe6f5', `class="rain" style="animation-delay:-${(i * 0.13) % 0.9}s"`);
  if (sort === 'snow') for (let i = 0; i < 26; i++) out += r(x + (i * 7) % 50, y - 2 + (i * 11) % 36, 1, 1, '#fff', `class="snow" style="animation-delay:-${(i * 0.7) % 5}s"`);
  if (sort === 'storm') out += r(x, y, w, h, '#fff', 'class="flash"');
  if (sort === 'fog') out += r(x, y + 8, w, 6, '#dfe5e8', 'opacity=".35"') + r(x, y + 17, w, 8, '#dfe5e8', 'opacity=".45"') + r(x, y + 28, w, 5, '#dfe5e8', 'opacity=".3"');
  const frame = '#4a3526';
  return `<clipPath id="w"><rect x="${x * P}" y="${y * P}" width="${w * P}" height="${h * P}"/></clipPath><g clip-path="url(#w)">${out}</g>`
    + r(x - 2, y - 2, w + 4, 2, frame) + r(x - 2, y, 2, h, frame) + r(x + w, y, 2, h, frame) + r(x + w / 2 - 1, y, 2, h, frame) + r(x, y + 17, w, 2, frame)
    + r(x - 4, y + h, w + 8, 3, '#6b4a31')
    + `<text x="${(x + w / 2) * P}" y="${(y + h + 6.5) * P}" class="label" text-anchor="middle">${CITY.name} ${celsius}°C</text>`;
}

function monitor(log) {
  const [x, y, w, h] = [86, 29, 62, 31], line = 13;
  const rows = ['<tspan fill="#f3ead9">$ git log --oneline</tspan>', ...log.map(({ repo, text }) => {
    const room = 40 - repo.length - 2;
    return `<tspan fill="#e8a33d">${esc(repo)}:</tspan> ${esc(text.length > room ? text.slice(0, room - 1) + '…' : text)}`;
  })];
  const column = (offset) => rows.map((row, i) => `<text x="${(x + 3) * P}" y="${(y + 3) * P + 10 + (i + offset) * line}" class="code">${row}</text>`).join('');
  const travel = rows.length * line;
  return r(x + 26, y + h, 10, 3, '#2b2a2e') + r(x, y, w, h, '#3b3a40') + r(x + 2, y + 2, w - 4, h - 4, '#14120f')
    + `<clipPath id="m"><rect x="${(x + 2) * P}" y="${(y + 2) * P}" width="${(w - 4) * P}" height="${(h - 4) * P}"/></clipPath>`
    + `<g clip-path="url(#m)"><g class="scroll" style="--travel:-${travel}px;animation-duration:${rows.length * 2.2}s">${column(0)}${column(rows.length)}</g></g>`;
}

function shelf(books) {
  let out = r(166, 36, 46, 2, '#6b4a31') + r(166, 61, 46, 2, '#6b4a31');
  let x = 168;
  books.forEach((name, i) => {
    const width = 5, height = Math.max(15 + (i * 3) % 4, Math.ceil(name.length * 5.5 / P) + 4), top = 36 - height;
    out += r(x, top, width, height, BOOKS[name]) + r(x, top + 2, width, 1, '#000', 'opacity=".25"')
      + `<text transform="translate(${(x + width / 2) * P + 3} ${35 * P}) rotate(-90)" class="spine">${name === 'PLpgSQL' ? 'SQL' : name}</text>`;
    x += width + 1;
  });
  // The two papers: a life ring for drowning detection and, on the floor, a potato plant for leaf disease.
  out += sprite(169, 48, ['....rrwww....', '..rrrrwwwww..', '.rrr.....www.', '.rr.......ww.', 'ww.........rr', 'ww.........rr', 'ww.........rr', 'ww.........rr', '.ww.......rr.', '.www.....rrr.', '..wwwwwrrrr..', '....wwwrr....', '.............'], { r: '#d8452e', w: '#f3ead9' });
  // Phone with an app on screen.
  out += r(188, 45, 9, 16, '#0d0c0b') + r(189, 47, 7, 12, '#2f6f5e') + r(190, 48, 5, 3, '#f3ead9') + r(190, 53, 2, 4, '#e8a33d') + r(193, 52, 2, 5, '#f05138');
  // Little flag of Peru.
  return out + r(202, 46, 1, 15, '#b9a88c') + r(203, 46, 3, 6, '#d8282f') + r(206, 46, 2, 6, '#fff') + r(208, 46, 3, 6, '#d8282f');
}

const ALPACA = [
  '..a.a...................................',
  '..aaaa..................................',
  '.aaaaaa.................................',
  '.aaaaaaa................................',
  'bbkkaaaa................................',
  'bbbaaaaa......aaaaaaaaaaaaa.............',
  '.bbaaaaaa..aaaaaaaaaaaaaaaaaaa..........',
  '...aaaaaaaaaaaaaaaaaaaaaaaaaaaaa........',
  '...aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa......',
  '...aaaaaaaaacaaaaaaacaaaaaaacaaaaaa.....',
  '....aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa....',
  '....aaaaaacaaaaaaacaaaaaaacaaaaaaaa.....',
  '.....aaaaaaaaaaaaaaaaaaaaaaaaaaaaa......',
  '......ccccccccccccccccccccccccccc.......',
];

function room(data) {
  let out = r(0, 0, 220, 88, '#26211b');
  for (let x = 0; x < 220; x += 12) out += r(x, 0, 6, 88, '#2a251e');
  out += r(0, 86, 220, 2, '#1a1612') + r(0, 88, 220, 24, '#4a3323');
  for (const [y, shift] of [[93, 0], [99, 30], [105, 12]]) { out += r(0, y, 220, 1, '#3d2a1d'); for (let x = shift; x < 220; x += 55) out += r(x, y - 5, 1, 5, '#3d2a1d'); }
  out += windowView(data.weather);
  // Name sign.
  out += r(89, 8, 57, 13, '#14120f') + r(90, 9, 55, 11, '#f3ead9') + word('SEBASTIAN', 92, 11, '#26211b');
  out += monitor(data.commits);
  // Desk, lamp, keyboard and mug.
  out += r(70, 67, 94, 4, '#7a5437') + r(70, 71, 94, 1, '#5b3e29') + r(74, 72, 4, 21, '#5b3e29') + r(156, 72, 4, 21, '#5b3e29');
  out += `<polygon points="${[[70, 46], [80, 46], [88, 67], [64, 67]].map(([x, y]) => `${x * P},${y * P}`).join(' ')}" fill="#ffd98a" opacity=".13"/>`
    + r(74, 46, 2, 19, '#2b2a2e') + r(70, 41, 10, 5, '#e8a33d') + r(71, 65, 8, 2, '#2b2a2e');
  out += r(104, 63, 26, 4, '#2b2a2e') + r(106, 64, 22, 1, '#55535c') + r(106, 66, 22, 0.5, '#55535c');
  out += r(151, 60, 7, 7, '#f3ead9') + r(158, 62, 2, 3, '#f3ead9') + r(153, 62, 3, 3, '#d8452e');
  for (const [x, delay] of [[153, 0], [155, 1.1]]) out += r(x, 56, 1, 3, '#f3ead9', `class="steam" style="animation-delay:-${delay}s"`);
  out += shelf(data.books);
  // Potato plant.
  out += sprite(23, 58, ['.......ggg.........', '......ggggg........', '......ggggg..fff...', '..ff...ggg..fffff..', '.ffff...s...fffff..', 'ffffff..s....fff...', '.fffff..s....s.....', '...ffs..s...s..ggg.', '.....ss.s..s..ggggg', '.ggg...ss.s...ggggg', 'ggggg...ss...ssggg.', 'gggggss.s..ss......', '.ggg...ss.s........', '........ss.........', '........s..........', '........s..........', '........s..........', '........s..........', '........s..........', '........s..........', '........s..........', '........s..........', '........s..........', '........s..........'], { g: '#5f9a48', f: '#74b558', s: '#4f7d3c' })
    + r(25, 80, 16, 3, '#a55b3a') + r(26, 83, 14, 11, '#8f4c30') + r(29, 91, 4, 2, '#c99a5b') + r(35, 89, 3, 2, '#c99a5b');
  // Woven rug and the alpaca.
  out += r(160, 97, 56, 8, '#9c2f2a');
  for (let x = 162; x < 214; x += 6) out += r(x, 100, 3, 2, '#e8a33d') + r(x + 3, 101, 1, 1, '#f3ead9');
  out += r(160, 98, 56, 1, '#2f6f5e') + r(160, 103, 56, 1, '#2f6f5e');
  out += `<g class="breathe">${sprite(170, 84, ALPACA, { a: '#ead9bb', b: '#d3bd97', c: '#d3bd97', k: '#4a3526' })}</g>`;
  for (const [i, delay] of [0, 1.3, 2.6].entries()) out += `<text x="${172 * P}" y="${82 * P}" class="z" style="animation-delay:-${delay}s">z</text>`;
  return out;
}

const style = `
.label{font:700 11px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;fill:#b9a88c;letter-spacing:1px}
.code{font:9.5px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;fill:#a9d18e;white-space:pre}
.spine{font:700 8.5px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;fill:#14120f}
.z{font:700 18px ui-monospace,Menlo,monospace;fill:#b9a88c;opacity:0;animation:z 3.9s linear infinite}
.scroll{animation:scroll linear infinite}
.star{animation:star 3s steps(2) infinite}.drift{animation:drift 60s linear infinite}
.rain{animation:rain .9s linear infinite}.snow{animation:snow 5s linear infinite}
.flash{opacity:0;animation:flash 7s linear infinite}
.steam{opacity:0;animation:steam 2.2s linear infinite}
.breathe{transform-box:fill-box;transform-origin:bottom;animation:breathe 4s ease-in-out infinite}
@keyframes scroll{to{transform:translateY(var(--travel))}}
@keyframes star{50%{opacity:.25}}@keyframes drift{to{transform:translateX(104px)}}
@keyframes rain{from{transform:translateY(-40px)}to{transform:translateY(60px)}}
@keyframes snow{from{transform:translate(0,-40px)}50%{transform:translate(8px,10px)}to{transform:translate(0,60px)}}
@keyframes flash{0%,94%,97%{opacity:0}95%,98%{opacity:.7}100%{opacity:0}}
@keyframes steam{0%{opacity:0}40%{opacity:.6}to{opacity:0;transform:translateY(-16px)}}
@keyframes breathe{50%{transform:scaleY(1.035)}}
@keyframes z{0%{opacity:0;transform:translate(0,0)}30%{opacity:.9}to{opacity:0;transform:translate(-10px,-44px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const [output = 'assets/room.svg', code, light] = process.argv.slice(2);
const [log, books, now] = await Promise.all([commits(), languages(), weather()]);
if (!log.length) throw new Error('No commits found');
if (code) Object.assign(now, { code: Number(code), day: light !== 'night' });
const title = `Pixel-art room: a window with the weather in Pittsburgh (${kind(now.code)}, ${now.celsius}°C), a monitor scrolling my latest commits, a shelf with a book per language, and a sleeping alpaca`;
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 440" width="880" height="440" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>${style}</style><clipPath id="c"><rect width="880" height="440" rx="12"/></clipPath><g clip-path="url(#c)" shape-rendering="crispEdges">${room({ commits: log, books, weather: now })}</g></svg>\n`);
console.log(`${output}: ${kind(now.code)}, ${now.day ? 'day' : 'night'}, ${now.celsius}°C, ${log.length} commits, books: ${books.join(', ')}`);
