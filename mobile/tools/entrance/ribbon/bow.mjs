// The bow, drawn by hand over the store's own logo: two loops, a round knot, two tails. Writes bow.json: [outline, [x1, y1, x2, y2], [[stop, colour], ...]].
// The numbers are places in the original picture (6000 px), less 2300 and 2150; `at` turns them into the drawing's units.
import fs from 'fs';
const at = (x, y) => [(x + 1600) / 3.325, (y + 1849) / 3.326].map((v) => +v.toFixed(1)), MID = 822;
const move = (d, flip) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => at(flip ? 2 * MID - x : +x, +y).join(' '));
const S = { deep: '#7C1E41', shade: '#AC3860', rose: '#D05C7E', soft: '#E4869D', light: '#F6BCC6', shine: '#FFE4E4' };
const out = [];
const put = (d, x1, y1, x2, y2, stops, flip) => out.push([move(d, flip), [...at(flip ? 2 * MID - x1 : x1, y1), ...at(flip ? 2 * MID - x2 : x2, y2)], stops.map(([k, c]) => [k, S[c]])]);
// tails first, they hang behind the knot
const tail = [[0, 'deep'], [.13, 'shade'], [.36, 'rose'], [.55, 'light'], [.64, 'shine'], [.76, 'soft'], [1, 'rose']];
put('M738,462C650,500 560,585 470,648C350,735 215,825 65,885C140,893 205,912 268,935C272,1010 260,1090 235,1155C405,1035 500,880 575,745C628,645 680,560 752,496Z', 760, 470, 190, 1010, tail);
put('M892,486C935,555 985,640 1035,770C1105,950 1225,1100 1428,1190C1390,1120 1355,1040 1345,960C1405,938 1470,922 1540,908C1385,868 1255,780 1130,665C1050,592 985,505 906,462Z', 884, 470, 1400, 1040, tail);
for (const flip of [false, true]) {
  // the inside of the loop, then the band that comes round in front of it
  put('M262,322C322,384 395,408 470,406C560,401 640,392 735,403L735,436C640,462 545,530 420,538C330,538 235,500 200,425C205,385 235,345 262,322Z', 200, 420, 735, 420, [[0, 'deep'], [.16, 'shade'], [.42, 'soft'], [.55, 'light'], [.72, 'rose'], [1, 'deep']], flip);
  put('M740,356C655,225 505,90 318,80C215,76 156,132 155,200C155,240 174,262 173,325C168,430 215,540 400,541C465,541 530,528 580,505C520,519 460,528 400,524C290,516 219,470 219,415C222,335 300,268 405,268C520,268 625,345 735,398Z', 150, 250, 745, 330, [[0, 'shade'], [.07, 'rose'], [.18, 'soft'], [.27, 'shine'], [.36, 'light'], [.56, 'rose'], [.72, 'soft'], [.88, 'shade'], [1, 'deep']], flip);
  // the gathers, where the knot holds the satin
  put('M738,372C680,325 610,275 520,232C600,290 670,345 737,387Z', 737, 380, 520, 235, [[0, 'deep'], [.45, 'shade'], [1, 'rose']], flip);
  put('M735,424C680,420 620,425 560,440C620,436 680,432 735,432Z', 735, 428, 560, 440, [[0, 'deep'], [.5, 'shade'], [1, 'rose']], flip);
}
put('M822,318C872,316 912,345 914,400C917,462 885,508 822,512C760,508 728,462 730,404C733,345 772,316 822,318Z', 728, 380, 916, 450, [[0, 'rose'], [.24, 'light'], [.36, 'shine'], [.52, 'soft'], [.8, 'rose'], [1, 'shade']]);
put('M800,321C826,362 832,420 812,509C842,448 846,378 812,319Z', 800, 330, 838, 505, [[0, 'soft'], [.45, 'rose'], [1, 'shade']]);
fs.writeFileSync(new URL('bow.json', import.meta.url), JSON.stringify(out));
