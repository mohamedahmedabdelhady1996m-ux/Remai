// Writes the logo from logo.json into every place that draws it: the apps, the entrance, the preview's front page, Android. Then icons.mjs.
import fs from 'fs';
const here = new URL('.', import.meta.url).pathname, root = here + '../../../', read = (f) => fs.readFileSync(f, 'utf8');
const L = JSON.parse(read(here + 'logo.json')), mark = Object.values(L.mark), J = JSON.stringify;
const swap = (file, re, to) => { const s = read(root + file); if (!re.test(s)) throw new Error('nothing to replace in ' + file); fs.writeFileSync(root + file, s.replace(re, () => to)); };
swap('packages/core/src/logo.ts', /export const LETTERS[^\n]*/, `export const LETTERS = ${J(mark.concat(L.bow).join(''))};`);
swap('packages/core/src/logo.ts', /export const SMALL[^\n]*/, `export const SMALL = ${J(L.small)};`);
swap('apps/buyer/public/index.html', /var LOGO=[^\n]*/, `var LOGO=${J({ mark, name: L.name, bow: L.bow })};`);
const round = (d) => d.replace(/-?\d+\.\d+/g, (x) => String(Math.round(x)));
swap('demo/index.html', /<svg class="logo"[\s\S]*?<\/svg>/, `<svg class="logo" viewBox="-60 -30 1560 1700" role="img" aria-label="ريماي" fill="#2A0B17" fill-rule="evenodd"><path d="${mark.concat(L.bow).join('')}"/><path transform="translate(-30 1080)" d="${round(L.name.join(''))}"/></svg>`);
// Android: colour, x, y, outline.
fs.writeFileSync(root + 'shell/app/src/buyer/assets/first.txt', `#F6A9BA 0 0 ${mark.slice(0, 6).join('')}\n`); // the page the entrance starts on
fs.writeFileSync(root + 'shell/app/src/owner/assets/first.txt', `#2A0B17 0 0 ${mark.concat(L.bow).join('')}\n#2A0B17 -30 1080 ${L.name.join('')}\n`);
