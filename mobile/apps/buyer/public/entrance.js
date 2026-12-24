/* The entrance. The logo itself never moves and is not drawn here: it is the store's own artwork, standing in the page from the
   first paint. Everything happens around it: light crosses the gold, spreads from it over silk, and the silk is drawn open from
   behind it. The silk is painted by a worker, away from the app, and the light moves by transforms the browser runs by itself,
   so nothing the app is busy with can make either of them stumble. This file is both the worker and the page's side. */
(function(){
var OPEN=1.7,LONG=1.15; // when the silk begins to open, and how long it takes

function silk(cv,o,say){ // o: W, H, d (pixels per point), a (the satin), mode, rate, weak
var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'high-performance'});if(!gl)return null;
var raf=typeof requestAnimationFrame==='undefined'?function(f){return setTimeout(function(){f(performance.now())},16)}:requestAnimationFrame,live=true,t0=0,away=-1,d=o.d,A=1,W=o.W,H=o.H,last=0,slow=0;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x}
function prog(v,f){var g=gl.createProgram(),u={g:g};gl.attachShader(g,sh(gl.VERTEX_SHADER,v));gl.attachShader(g,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(g,0,'a');gl.linkProgram(g);for(var i=0,k=gl.getProgramParameter(g,gl.ACTIVE_UNIFORMS);i<k;i++){var n=gl.getActiveUniform(g,i).name;u[n]=gl.getUniformLocation(g,n)}return u}
/* The sheet is woven in rings round the logo. a: the direction, and how far out (below nothing: the shadow it casts inside its hem). */
var sheet=prog(`precision highp float;attribute vec2 a;uniform float A,H,T,Q;varying vec3 N,P;varying vec2 R;varying float S;
float ring(float r,float t){float x=r-t*1.7;return t<0.?0.:exp(-x*x*22.)*sin(x*19.)*exp(-t*1.1);}
vec3 at(float th,float s){float C=length(vec2(A,1.))*1.04,b=min(H*4.,1.),q=max(s,0.);
  float w=.13*sin(3.*th+1.3)+.08*sin(5.*th-2.1+T*1.6)+.045*sin(11.*th+.7+T*2.3);
  float h=H*C*1.62*(1.+w*b),r=h+s*C*(1.-.5*H);
  float p=sin(th*17.+2.6*sin(th*2.+.4)+s*2.2+T*.8)+.45*sin(th*31.-s*3.+T*1.3+1.9*sin(th*3.));
  float z=b*(.032+.05*H)*p*(.35+.65*exp(-q*2.4));
  vec2 e=vec2(cos(th),sin(th)),k=e*q*C;
  z+=.050*ring(q*C,Q)+.038*ring(q*C,Q-.42)+.030*ring(q*C,Q-.84);
  z+=.014*sin(k.x*2.3+k.y*1.1+T*.9)+.010*sin(k.y*3.7-k.x*1.7-T*1.2);
  th+=b*.022*p*exp(-q*2.);return vec3(vec2(cos(th),sin(th))*r,z);}
void main(){float th=a.x*6.2831853,s=a.y;vec3 p=at(th,s),x=at(th+.012,s)-p,y=at(th,s+.01)-p;vec3 n=cross(y,x);n=n.z<0.?-n:n;
  float C=length(vec2(A,1.))*1.04;N=normalize(mix(vec3(0.,0.,1.),n/(length(n)+1e-7),smoothstep(.02,.09,max(s,0.)*C+H)));P=p;S=s;R=vec2(cos(th),sin(th))*max(s,0.)*C;
  gl_Position=vec4(p.xy/vec2(A,1.),0.,1.-p.z*.45);}`,
`precision highp float;varying vec3 N,P;varying vec2 R;varying float S;uniform sampler2D I;uniform float A,L,H;uniform vec2 K;
void main(){if(S<0.){float k=1.+S/.07;gl_FragColor=vec4(.04,0.,.015,1.)*.62*k*k*min(H*6.,1.);return;}
  vec3 n=normalize(N),l=normalize(vec3(-.42,.55,.72));vec3 c=texture2D(I,.5+vec2(R.x/A,-R.y)*.465*K).rgb;c*=c;
  float g=1.+(dot(n,l)-l.z)*2.6,m=dot(P.xy,P.xy)/(1.+A*A),r=length(P.xy);
  vec3 v=c*max(g,.12);float s=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),46.);v+=vec3(1.,.42,.40)*s*.16*smoothstep(.02,.16,length(n.xy));
  float lit=smoothstep(L,L-1.15,r),e=(r-L+.55)/.30;v*=lit*(1.12-.45*m);v+=vec3(1.,.30,.20)*exp(-e*e)*.05*(1.-smoothstep(1.4,2.2,L));
  v+=vec3(.95,.42,.20)*exp(-r*r*5.)*.10*min(L,1.);                       // the gold throws a little of its warmth on the silk round it
  float hem=1.-smoothstep(.007,.010,S);vec3 gold=mix(vec3(.38,.16,.03),vec3(1.,.80,.42),smoothstep(-.35,.55,n.x*.7+n.y+.25*sin(S*900.)));v=mix(v,gold*gold,hem*min(H*20.,1.));
  gl_FragColor=vec4(max(sqrt(v),vec3(.090,.0235,.051)*(1.-hem)),1.);}`);
var dust=prog(`precision highp float;attribute vec4 a;uniform float A,T,B,F,X;varying float V;
void main(){float g=a.z*6.28;vec2 p=vec2((a.x-.5)*min(1.1,A*1.7),(a.y-.5)*1.0);p+=vec2(sin(T*.7+g),cos(T*.6+g*2.))*.03;vec2 e=normalize(p+vec2(.001,.002));float k=1.-exp(-B*(1.2+a.w*2.6));p+=e*k*(.5+a.w*1.9)*max(A,1.)+vec2(0.,-.22*B*B);
  V=(.35+.65*pow(.5+.5*sin(T*(3.+a.w*5.)+g*7.),3.))*F*(1.-smoothstep(.5,1.25,B));gl_Position=vec4(p/vec2(A,1.),0.,1.);gl_PointSize=X*(1.4+a.w*a.w*5.5);}`,
`precision mediump float;varying float V;void main(){float r=length(gl_PointCoord-.5)*2.;float k=exp(-r*r*5.)*smoothstep(1.,.7,r);gl_FragColor=vec4(vec3(1.,.80,.44)*k*V,k*V*.25);}`);
var NT=o.weak?120:200,NS=o.weak?34:56,v=[],ix=[],i,j;
for(j=0;j<=NS;j++){var s=j===0?-.07:j===1?0:j===2?.0085:.0085+Math.pow((j-2)/(NS-2),1.25)*.9915;for(i=0;i<=NT;i++)v.push(i/NT,s)}
for(j=0;j<NS;j++)for(i=0;i<NT;i++){var q=j*(NT+1)+i;ix.push(q,q+NT+1,q+1,q+1,q+NT+1,q+NT+2)}
function buf(k,x){var b=gl.createBuffer();gl.bindBuffer(k,b);gl.bufferData(k,x,gl.STATIC_DRAW);return b}
/* The shadow and the hem need vertices of their own on the line where they meet the silk, or one would run into the other. */
var vb=buf(gl.ARRAY_BUFFER,new Float32Array(v)),eb=buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix)),DN=o.weak?70:150,dv=new Float32Array(DN*4),z=9;for(i=0;i<DN*4;i++){z=z*16807%2147483647;dv[i]=z/2147483647}var db=buf(gl.ARRAY_BUFFER,dv),pic=0,ta=1;
gl.enableVertexAttribArray(0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
function fit(){cv.width=Math.round(W*d);cv.height=Math.round(H*d);gl.viewport(0,0,cv.width,cv.height);A=W/H}
function ease(x){x=x<0?0:x>1?1:x;return x*x*x*(x*(x*6-15)+10)}
function pull(x){x=x<0?0:x>1?1:x;return x<.3?x*x*1.15:.1035+(1-Math.pow(1-(x-.3)/.7,2.4))*.8965}
function draw(t){var wrap=o.mode==='wrap',h=wrap?(away>=0?pull((t-away)/LONG):1-ease(t/1.05)):pull((t-OPEN)/LONG),L=wrap?4:.12+3.4*Math.pow(ease(t/1.75),1.15),Q=wrap?t-.8:t-.35,b=wrap?(away>=0?Math.max(0,t-away):0):Math.max(0,t-OPEN);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  if(h<1){gl.useProgram(sheet.g);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.uniform1f(sheet.A,A);gl.uniform1f(sheet.H,h);gl.uniform1f(sheet.T,t);gl.uniform1f(sheet.Q,Q);gl.uniform1f(sheet.L,L);gl.uniform2f(sheet.K,A>ta?1:A/ta,A>ta?ta/A:1);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)}
  gl.useProgram(dust.g);gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.uniform1f(dust.A,A);gl.uniform1f(dust.T,t);gl.uniform1f(dust.B,b);gl.uniform1f(dust.F,ease((t-(wrap?1:.3))/.9));gl.uniform1f(dust.X,d*Math.max(1,Math.min(W,H)/520));gl.drawArrays(gl.POINTS,0,DN)}
function frame(now){if(!live)return;now=performance.now();var t=(now-t0)/1000*o.rate,gap=now-last;last=now;draw(t);
  if(gap>21&&gap<200){if(++slow>=4&&d>.8){slow=0;d=Math.max(.8,d*.75);fit();draw(t)}}else if(slow)slow-=.5;
  if((o.mode!=='wrap'&&t>OPEN+LONG+.5)||(away>=0&&t>away+LONG+.5))return;raf(frame)}
fit();fetch(o.a).then(function(r){if(!r.ok)throw r.status;return r.blob()}).then(function(b){return createImageBitmap(b)}).then(function(m){if(!live)return;pic=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,pic);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,m);ta=m.width/m.height;[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(p){gl.texParameteri(gl.TEXTURE_2D,p[0],p[1])});
  draw(0);gl.finish();say('ready')}).catch(function(e){say('fail')});
return function(m){if(m.go){t0=last=performance.now();raf(frame)}else if(m.away){away=(performance.now()-t0)/1000*o.rate}else if(m.size){W=m.size[0];H=m.size[1];fit();draw(t0?(performance.now()-t0)/1000*o.rate:0)}else if(m.at!=null){draw(m.at)}else if(m.stop){live=false;var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}}

if(typeof document==='undefined'){var hand=null;onmessage=function(e){var m=e.data;if(m.cv){hand=silk(m.cv,m.o,function(s){postMessage(s)});if(!hand)postMessage('fail')}else if(hand)hand(m)};return}

/* The page's side. o: dir, v, weak, rate, mode ('in', or 'wrap' for an order), ready(), open(), end(), fail() */
window.remaiEntrance=function(box,o){
var D=document,cv,w=null,hand=null,live=true,told=false,anims=[],timers=[],rate=o.rate||1,logo=o.logo,r=box.getBoundingClientRect(),
  opt={W:r.width,H:r.height,d:Math.min(devicePixelRatio||1,o.weak?1:1.6,Math.sqrt(2.6e6/(r.width*r.height))),a:new URL(o.dir+(r.width>r.height?'silk-wide':'silk-tall')+'.webp'+o.v,location.href).href,mode:o.mode||'in',rate:rate,weak:o.weak};
function canvas(){cv=D.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';box.insertBefore(cv,box.firstChild)}
function say(s){if(!live||told)return;told=true;s==='ready'?o.ready():o.fail()}
function here(){if(cv)cv.remove();canvas();hand=silk(cv,opt,say);if(!hand)say('fail')}
canvas();
if(cv.transferControlToOffscreen&&typeof Worker!=='undefined'&&!o.here){try{var off=cv.transferControlToOffscreen();w=new Worker(o.dir+'entrance.js'+o.v);
  w.onmessage=function(e){if(e.data==='fail'&&live&&!told){w.terminate();w=null;here()}else say(e.data)};w.onerror=function(){if(live&&!told&&w){w.terminate();w=null;here()}};w.postMessage({cv:off,o:opt},[off])}catch(e){w=null;here()}}else here();
function tell(m){if(w)w.postMessage(m);else if(hand)hand(m)}
function size(){var q=box.getBoundingClientRect();tell({size:[q.width,q.height]})}addEventListener('resize',size);
function move(el,f,from,long,ease){if(!el||!el.animate)return null;var a=el.animate(f,{delay:from*1000/rate,duration:long*1000/rate,easing:ease||'linear',fill:'both'});anims.push(a);return a}
function at(s,f){timers.push(setTimeout(function(){if(live)f()},s*1000/rate))}
var q=function(s){return logo&&logo.querySelector(s)};
/* A band of light with soft sides crosses the gold: the band and what it shows move against each other, so the picture stays put. */
function beam(from,long){var a=q('.beam'),b=q('.beam>div');move(a,[{transform:'translateX(-105%)',opacity:1},{transform:'translateX(105%)',opacity:1}],from,long,'cubic-bezier(.45,.05,.45,1)');move(b,[{transform:'translateX(105%)'},{transform:'translateX(-105%)'}],from,long,'cubic-bezier(.45,.05,.45,1)')}
function glint(x,y,s,from){var g=D.createElement('i');g.style.cssText='position:absolute;inset:auto;left:'+x*100+'%;top:'+y*100+'%;width:'+s*100+'%;aspect-ratio:1;margin:'+(-s*50)+'% 0 0 '+(-s*50)+'%;opacity:0;background:radial-gradient(closest-side,rgba(255,250,235,.95),rgba(255,226,160,.35) 14%,transparent 42%),radial-gradient(50% 2.2% at 50% 50%,#fffaf0,transparent),radial-gradient(2.2% 50% at 50% 50%,#fffaf0,transparent)';logo.appendChild(g);
  move(g,[{opacity:0,transform:'scale(.2) rotate(-25deg)'},{opacity:1,transform:'scale(1) rotate(0deg)',offset:.4},{opacity:0,transform:'scale(.3) rotate(25deg)'}],from,.75,'ease-in-out')}
function play(){tell({go:1});if(!logo)return;
  if(opt.mode==='wrap'){move(logo,[{opacity:0},{opacity:1}],.95,.45);beam(1.3,1.2);glint(.755,.112,.2,1.6);glint(.874,.517,.18,1.9);return}
  move(q('.glow'),[{opacity:.35},{opacity:1,offset:.35},{opacity:.55,offset:.75},{opacity:0}],0,OPEN+.35);
  beam(.05,1.15);
  move(q('.name'),[{transform:'translateX(-101%)'},{transform:'none'}],.3,.95,'cubic-bezier(.3,0,.2,1)');move(q('.name>img'),[{transform:'translateX(126.25%)'},{transform:'none'}],.3,.95,'cubic-bezier(.3,0,.2,1)');
  glint(.755,.112,.22,.5);glint(.874,.517,.20,.85);glint(.505,.418,.16,1.25);glint(.99,.62,.13,1.45);
  move(q('.nameout'),[{opacity:1},{opacity:0}],OPEN+.12,.3);
  at(OPEN,function(){box.style.background='none';o.open()});
  // It stays where it is until the silk has gone, and then takes its place at the top of the store.
  at(OPEN+.8,function(){var to=D.querySelector('[data-mark]'),m=q('.mark'),f=m&&m.getBoundingClientRect();if(!to||!f)return;var z=to.getBoundingClientRect();if(!z.width)return;var k=Math.min(z.width/264,z.height/199)*264/(f.width*.9484),cx=f.left+f.width*.5214,cy=f.top+f.width*.3876;
    m.style.transformOrigin='52.14% '+(.3876/1.06855*100)+'%';move(m,[{transform:'none',opacity:1},{transform:'translate('+(z.left+z.width/2-cx)+'px,'+(z.top+z.height/2-cy)+'px) scale('+k+')',opacity:1}],0,.62,'cubic-bezier(.6,0,.15,1)')});
  at(OPEN+.8+.64,o.end)}
return{go:play,leave:function(){tell({away:1});if(logo){var a=move(logo,[{opacity:1},{opacity:0}],.15,.45)}at(LONG,o.end)},at:function(t){tell({at:t})},anims:anims,
  stop:function(){live=false;removeEventListener('resize',size);timers.forEach(clearTimeout);anims.forEach(function(a){a.cancel()});tell({stop:1});if(w){var x=w;setTimeout(function(){x.terminate()},50)}if(cv)cv.remove()}}};
})();
