// The tied bow of the entrance, flattened into a few outlines: for the header, the icons and the first moment on Android.
import fs from 'fs';
const src=fs.readFileSync('/tmp/v7/entrance.src.js','utf8');const a=src.indexOf('var KNOT='),b=src.indexOf('var COMMON=');
const strip=new Function(src.slice(a,b)+';return strip()');const m=strip(),V=m.V,n=(m.V.length/12-19*19)/13;
const rows=[];for(let i=0;i<n;i++){const o=(i*13+6)*12,p=[...V.slice(o,o+3)],b=[...V.slice(o+3,o+6)],t=[...V.slice(o+6,o+9)],s=V[o+9],g=V[o+11];
 const w=88*(1-g*.6),pr=(q)=>{const k=1/(1-q[2]*.00034);return[722+(q[0]-722)*k,672+(q[1]-672)*k]};const nz=t[0]*b[1]-t[1]*b[0];
 rows.push({s,g,nz,A:pr(p.map((v,j)=>v+b[j]*w)),B:pr(p.map((v,j)=>v-b[j]*w)),C:pr(p),z:p[2]})}
const bow=rows.filter(r=>r.s>=m.from);const f=v=>v.map(x=>+x.toFixed(1)).join(' ');
const ks=[];bow.forEach((r,i)=>{if(i&&i<bow.length-1&&r.g>bow[i-1].g&&r.g>=bow[i+1].g&&r.g>.98)ks.push(i)});console.log(bow.length,ks);
const poly=(r,notch)=>{r=r.filter((_,i)=>i%2==0||i==r.length-1);let A=r.map(x=>x.A),B=r.map(x=>x.B).reverse();let s='M'+f(A[0])+'L'+A.slice(1).map(f).join(' ');if(notch==='end'){const e=r[r.length-7];s+='L'+f(e.C)}s+='L'+B.map(f).join(' ');if(notch==='start')s+='L'+f(r[6].C);return s+'Z'};
const out=[],seg=(i,j)=>bow.slice(i,j+1);
const half=(i,j)=>{let k=i;for(let q=i;q<=j;q++)if(Math.abs(bow[q].C[0]-722)>Math.abs(bow[k].C[0]-722))k=q;return k};
const [k0,k1,k2]=[ks[0],ks[1],ks[ks.length-1]],h1=half(k0,k1),h2=half(k1,k2);
out.push(['far',poly(seg(h1-1,k1))],['far',poly(seg(h2-1,k2))],['tail',poly(seg(0,k0),'start')],['tail',poly(seg(k2,bow.length-1),'end')],['near',poly(seg(k0,h1+1))],['near',poly(seg(k1,h2+1))],['band','M668 611Q724 602 784 611Q774 672 784 732Q724 742 668 732Q678 672 668 611Z']);
fs.writeFileSync('/tmp/v7/bow.json',JSON.stringify(out));const C={far:'#C4577A',tail:'#E58CA1',near:'#EE9FB0',band:'#D9728C'};
const L=JSON.parse(fs.readFileSync('/tmp/v7/logo.json'));
fs.writeFileSync('/tmp/v7/see.html',`<body style="margin:0;background:#FBEFEC"><svg width="1600" height="1754" viewBox="-60 -40 1560 1710" fill="#2A0B17" fill-rule="evenodd">${Object.values(L.mark).map(p=>`<path d="${p}"/>`).join('')}${out.map(([k,p])=>`<path fill="${C[k]}" d="${p}"/>`).join('')}<g transform="translate(-30 1080)">${L.name.map(p=>`<path d="${p}"/>`).join('')}</g></svg>`);console.log(JSON.stringify(out).length)
