// Every icon, drawn from the outlines at its own size. node icons.mjs (needs Playwright)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '../../..'), L = JSON.parse(fs.readFileSync(here + '/logo.json')), bow = JSON.parse(fs.readFileSync(here + '/bow.json'));
const paints = bow.map(([, g, s], i) => `<linearGradient id="b${i}" gradientUnits="userSpaceOnUse" x1="${g[0]}" y1="${g[1]}" x2="${g[2]}" y2="${g[3]}">${s.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('');
const b = await chromium.launch(), p = await b.newPage();
async function put(file, n, k, ink, back) {
  const w = n * k, h = w * 1125 / 1500; // the letters and the bow, without the name
  await p.setViewportSize({ width: n, height: n });
  await p.setContent(`<style>body{margin:0;background:${back || 'transparent'}}</style><svg style="position:absolute;left:${(n - w) / 2}px;top:${(n - h) / 2}px" width="${w}" height="${h}" viewBox="-10 -5 1500 1125"><defs>${paints}</defs><path fill="${ink}" d="${Object.values(L.mark).join('')}"/>${bow.map(([d], i) => `<path fill="url(#b${i})" d="${d}"/>`).join('')}</svg>`);
  await p.screenshot({ path: path.join(root, file), omitBackground: !back });
}
for (const [a, ink, back] of [['buyer', '#2A0B17', 'radial-gradient(circle at 40% 30%,#FCEBE8,#F4CDCF 70%,#EDBBC1)'], ['owner', '#FFF1EE', 'radial-gradient(circle at 40% 30%,#4A1A2C,#2A0B17 75%)']]) {
  const A = `apps/${a}/assets/`, P = `apps/${a}/public/`;
  await put(A + 'icon.png', 1024, .8, ink, back); await put(A + 'favicon.png', 96, .86, ink, back); await put(A + 'adaptive.png', 1024, .56, ink); await put(A + 'splash.png', 640, .96, ink);
  await put(P + 'icon-180.png', 180, .8, ink, back); await put(P + 'icon-192.png', 192, .8, ink, back); await put(P + 'icon-512.png', 512, .72, ink, back); await put(P + 'icon-mark.png', 512, .94, a === 'owner' ? '#2A0B17' : ink);
  await put(`/tmp/front-${a}.png`.replace(/^/, '../'.repeat(root.split('/').length)), 432, .56, ink);
}
await b.close();
