// Writes the logo from logo.json and bow.json into every place that draws it: the apps, the entrance, the preview's front page, Android. Then icons.mjs.
import fs from 'fs';
const here = new URL('.', import.meta.url).pathname, root = here + '../../../', read = (f) => fs.readFileSync(f, 'utf8');
const L = JSON.parse(read(here + 'logo.json')), bow = JSON.parse(read(here + 'bow.json')), J = JSON.stringify;
const swap = (file, re, to) => { const s = read(root + file); if (!re.test(s)) throw new Error('nothing to replace in ' + file); fs.writeFileSync(root + file, s.replace(re, () => to)); };
swap('packages/core/src/logo.ts', /export const BOW[^\n]*/, `export const BOW: { d: string; from: number[]; stops: [number, string][] }[] = ${J(bow.map(([d, from, stops]) => ({ d, from, stops })))};`);
swap('apps/buyer/public/index.html', /var LOGO=[^\n]*/, `var LOGO=${J({ mark: Object.values(L.mark), name: L.name, bow })};`);
const round = (d) => d.replace(/-?\d+\.\d+/g, (x) => String(Math.round(x)));
swap('demo/index.html', /<svg class="logo"[\s\S]*?<\/svg>/, `<svg class="logo" viewBox="-60 -30 1560 1700" role="img" aria-label="ريماي"><defs>${bow.map(([, g, s], i) => `<linearGradient id="b${i}" gradientUnits="userSpaceOnUse" x1="${g[0]}" y1="${g[1]}" x2="${g[2]}" y2="${g[3]}">${s.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')}</defs><path fill="#2A0B17" d="${round(Object.values(L.mark).join(''))}"/>${bow.map(([d], i) => `<path fill="url(#b${i})" d="${d}"/>`).join('')}<path fill="#2A0B17" fill-rule="evenodd" transform="translate(-30 1080)" d="${round(L.name.join(''))}"/></svg>`);
// Android: paint, x, y, outline. A paint is one colour, or x1,y1,x2,y2 and the stops of a gradient.
const ink = [`#2A0B17 0 0 ${Object.values(L.mark).join('')}`, `#2A0B17 -30 1080 ${L.name.join('')}`];
fs.writeFileSync(root + 'shell/app/src/buyer/assets/first.txt', `#6B1A3E 0 0 ${Object.values(L.mark).join('')}\n`); // the large monogram behind the entrance
fs.writeFileSync(root + 'shell/app/src/owner/assets/first.txt', [...ink, ...bow.map(([d, g, s]) => `${g.join(',')},${s.map(([o, c]) => o + '=' + c).join(',')} 0 0 ${d}`)].join('\n') + '\n');
