# The bow, drawn over the one in the store's own logo as flat shapes in the letters' colour: two open loops, a small knot, two swallow tails, tied round the stem of the R.
# Thin gaps show what passes in front of what. Reads letters.json (the letters whole), writes logo.json (the letters opened for the bow, and the bow), and `small`, the same with
# wider gaps for the header and the icons. pip install skia-pathops svgpathtools; then node spread.mjs, node icons.mjs.
# The numbers are places in the original picture (6000 px), less 2300 and 2150; `at` turns them into the drawing's units.
import json, re, pathops, os
from pathops import Path, op, PathOp, LineCap, LineJoin
from svgpathtools import parse_path, Line, CubicBezier, QuadraticBezier
here = os.path.dirname(os.path.abspath(__file__)) + '/'
at = lambda z: ((z.real + 1600) / 3.325, (z.imag + 1849) / 3.326)
def read(d, to=lambda z: (z.real, z.imag)):
    p = Path(fillType=pathops.FillType.EVEN_ODD)
    for sub in parse_path(d).continuous_subpaths():
        p.moveTo(*to(sub[0].start))
        for s in sub:
            if isinstance(s, CubicBezier): p.cubicTo(*to(s.control1), *to(s.control2), *to(s.end))
            elif isinstance(s, QuadraticBezier): p.quadTo(*to(s.control), *to(s.end))
            else: p.lineTo(*to(s.end))
        p.close()
    return p
def write(p):
    f = lambda pts: ' '.join(f'{v:.1f}'.rstrip('0').rstrip('.') for q in pts for v in q); out = ''
    q = Path(p); q.convertConicsToQuads()
    for verb, pts in q.segments:
        if verb == 'moveTo': out += 'M' + f(pts)
        elif verb == 'lineTo': out += 'L' + f(pts)
        elif verb == 'curveTo': out += 'C' + f(pts)
        elif verb == 'qCurveTo':
            for i in range(len(pts) - 1): # points between two controls are implied
                a = pts[i]; b = pts[i + 1] if i == len(pts) - 2 else ((a[0] + pts[i + 1][0]) / 2, (a[1] + pts[i + 1][1]) / 2)
                out += 'Q' + f([a, b])
        else: out += 'Z'
    return out
SHAPES = {
 'knot': 'M822 318C874 316 914 350 914 412C914 474 878 511 822 512C766 511 730 474 730 412C730 350 770 316 822 318Z',
 'fold': 'M806 318C836 368 842 440 812 512L824 512C860 440 856 368 822 318Z', # the gather in the knot
 'left': 'M742 366C650 240 500 82 312 78C205 76 150 135 157 215C161 262 178 280 175 335C170 430 195 488 268 524C225 485 203 455 203 412C203 330 300 262 405 264C520 264 640 340 736 392Z',
 'left back': 'M276 332C325 385 390 404 465 402C560 394 650 396 740 416L740 440C635 455 535 538 410 540C290 538 214 480 214 412C218 380 245 350 276 332Z',
 'right': 'M902 366C1000 232 1160 78 1345 73C1450 72 1506 130 1505 210C1504 260 1498 290 1498 330C1494 424 1466 490 1394 526C1440 485 1463 440 1462 390C1455 315 1380 258 1285 258C1160 262 1030 342 908 392Z',
 'right back': 'M1410 326C1366 382 1290 402 1200 402C1100 394 1010 398 904 416L904 440C1020 455 1120 543 1250 545C1370 543 1452 480 1452 400C1448 368 1430 342 1410 326Z',
 'left tail': 'M744 462C605 505 500 590 400 680C290 772 180 850 65 885C140 890 205 912 268 933C270 1000 262 1080 235 1155C370 1050 440 960 510 830C562 730 645 585 752 492Z',
 'right tail': 'M898 462C1040 505 1100 610 1200 700C1310 806 1420 880 1542 908C1480 920 1410 940 1340 958C1350 1040 1385 1120 1428 1190C1300 1130 1200 1040 1130 900C1075 790 1010 640 890 492Z'}
letters = json.load(open(here + 'letters.json'))
def draw(gap):
    S = {k: read(d, at) for k, d in SHAPES.items()}
    def round_(p): # the shape and the gap round it
        q = Path(p); q.stroke(2 * gap, LineCap.ROUND_CAP, LineJoin.ROUND_JOIN, 4); q.convertConicsToQuads(); return op(q, p, PathOp.UNION)
    less = lambda p, *qs: [p := op(p, round_(q), PathOp.DIFFERENCE) for q in qs][-1]
    bow = {'knot': op(S['knot'], S['fold'], PathOp.DIFFERENCE)}
    for side in 'left', 'right':
        bow[side] = less(S[side], S['knot']); bow[side + ' back'] = less(S[side + ' back'], S['knot'], S[side])
    for side in 'left', 'right': bow[side + ' tail'] = less(S[side + ' tail'], S['knot'], S[side + ' back'], S[side])
    front = [v for k, v in S.items() if k != 'fold']
    crosses = lambda p: any(len(list(op(p, q, PathOp.INTERSECTION).segments)) for q in front) # the letters the bow is tied over; the others keep their own ends
    mark = [write(less(p, *front)) if gap > 8 or crosses(p) else d for d in letters['mark'].values() for p in [read(d)]]
    return mark, [write(bow[k]) for k in ('left tail', 'right tail', 'left back', 'left', 'right back', 'right', 'knot')]
if __name__ == '__main__':
    mark, bow = draw(6.5); sm, sb = draw(11)
    json.dump({'mark': dict(zip(letters['mark'], mark)), 'name': letters['name'], 'bow': bow, 'small': ''.join(sm + sb)}, open(here + 'logo.json', 'w'))
    print([len(x) for x in mark], [len(x) for x in bow], len(''.join(sm + sb)))
