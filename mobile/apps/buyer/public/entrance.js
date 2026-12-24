/* The entrance. The logo is solid gold, modelled from the store's drawing, and it stands in a dark room with an arch: its shadow is on
   the wall and its reflection in the floor. Gold and room were photographed once with each lamp alone. The logo never moves; what
   moves is the light: this file mixes those photographs, so a lamp really travels over the gold and round the room while the store
   loads. When the store is ready, a shaft of light falls through the bow, widens, and shows it. It is painted by a worker, away from
   the app, so nothing the app is busy with can make it stumble. This file is both the worker and the page's side. */
(function(){
var LIT=1.45,FALL=.40,LONG=.95; // the lamps' first round; then, once the store is ready: the shaft falls, and opens

function gold(cv,o,say){ // o: W, H, d (pixels per point), w (width of the photograph, in points), y (its middle), pics, mode, rate
var g2=true,at_={alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'high-performance'},gl=cv.getContext('webgl2',at_);if(!gl){g2=false;gl=cv.getContext('webgl',at_)}if(!gl)return null;
var raf=typeof requestAnimationFrame==='undefined'?function(f){return setTimeout(function(){f(performance.now())},16)}:requestAnimationFrame,live=true,t0=0,away=-1,d=o.d,W=o.W,H=o.H,last=0,slow=0,wrap=o.mode==='wrap',room=o.room;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x}
var p=gl.createProgram(),u={};gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision highp float;uniform sampler2D F,I,L,R,M;uniform vec2 J;uniform vec3 W;uniform vec4 V;uniform vec2 Z;uniform float E,S,G,O,K,T,X,B,N,D;
// V: the photograph's middle and size in pixels; E: how far the edges are lit; S: where the lamp is; G: the glow; O: how far it has opened; D: the shaft before it opens; K: how much gold is left; X: the sparkle
float gs(float x,float w){x/=w;return exp(-x*x);}
float star(vec2 p,float r){p=abs(p)/r;float c=exp(-dot(p,p)*26.)*.9,s=exp(-p.x*3.4)*exp(-p.y*p.y*2600.)+exp(-p.y*3.4)*exp(-p.x*p.x*2600.);return (c+s*.8)*smoothstep(1.,.3,max(p.x,p.y));}
float run_(vec2 k){return dot(k,vec2(.643,.766));}
void main(){vec2 f=vec2(gl_FragCoord.x,Z.y-gl_FragCoord.y),q=(f-V.xy)/V.zw,v=q+.5;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  vec2 k=(v-vec2(.505,.431))*vec2(1.,1.07);float r=length(k);
  float in_=step(abs(q.x),.499)*step(abs(q.y),.499);vec4 b=texture2D(F,v);float a=b.a*in_;
  float s=v.x*.80+v.y*.36,lit=max(N,1.-smoothstep(S-.34,S-.02,s));
  vec3 c=b.rgb*b.rgb*lit;vec3 e=texture2D(I,v).rgb;c+=e*e*(1.-lit)*smoothstep(0.,.35,E*1.5-r)*1.15;
  vec3 l=texture2D(L,v).rgb,m=texture2D(R,v).rgb;c+=l*l*gs(s-S-.06,.15)*1.5+m*m*gs(s-S+.10,.15)*1.1;
  c*=in_;
  vec3 m_=texture2D(M,q*J+.5).rgb;m_*=m_;m_.rg=pow(m_.rg,vec2(1.18));float far=dot(q,q),yu=-q.y*17.548; // yu: height, in the units of the model; the floor starts at -9.3
  vec3 bg=(vec3(.150,.106,.070)*(m_.r*W.x+m_.g*W.y)+vec3(1.,.66,.34)*.62*m_.b*D*smoothstep(-.12,.10,D*3.4-1.7-run_(k)))/(1.+far*.9)+.0009;bg+=vec3(.060,.029,.011)*G*exp(-r*r*5.)*step(-9.3,yu);
  if(yu<-9.3){vec2 p_=vec2(v.x+.006*sin(yu*5.+v.x*9.),.5+(19.6+yu)/17.548);vec4 u_=texture2D(F,p_,3.2);bg+=u_.rgb*u_.rgb*u_.a*step(abs(p_.x-.5),.499)*step(abs(p_.y-.5),.499)*G*.55*smoothstep(-19.,-9.3,yu);}
  c=sqrt(max(c*a+bg*(1.-a),0.));
  c+=vec3(1.,.93,.78)*(star((v-vec2(.7287,.1467))*vec2(1.,1.07),.13)*gs(X-.30,.17)+star((v-vec2(.8335,.515))*vec2(1.,1.07),.11)*gs(X-.55,.17)+star((v-vec2(.497,.425))*vec2(1.,1.07),.17)*gs(X-.95,.20)*.9);
  c+=(n-.5)/160.;
  // the shaft: a slanting beam that comes down through the bow, then widens until it is the whole room
  float w=abs(dot(k,vec2(.766,-.643))),run=run_(k),soft=.012+.10*O,h=O*O*(B+.14)*(1.+.10*run),there=smoothstep(0.,.5,D*3.4-1.7-run);
  float cover=O<=0.?1.:1.-(1.-smoothstep(h-soft*.5,h+soft*.5,w))*there;
  float gone=1.-smoothstep(K-.18,K,1.-v.x*.7-v.y*.3),al=max(cover,a*gone),dust=.86+.14*sin(run*9.+n*.6+w*40.);
  float air=D*(1.-smoothstep(.0,.55,O))*there;
  vec3 ray=vec3(1.,.80,.52)*(gs(w-h,.010+.02*O)*.85+gs(max(w-h,0.),.10+.25*O)*.20*dust)*air+vec3(1.,.86,.64)*(1.-cover)*.55*pow(1.-O,2.2);
  gl_FragColor=vec4(c*al+ray*(1.-a*gone*.6),al);}`));
gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);gl.useProgram(p);'FILRMJWVZESGOKTXBND'.split('').forEach(function(n){u[n]=gl.getUniformLocation(p,n)});
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
function fit(){cv.width=Math.round(W*d);cv.height=Math.round(H*d);gl.viewport(0,0,cv.width,cv.height)}
function ease(x){x=x<0?0:x>1?1:x;return x*x*x*(x*(x*6-15)+10)}
function out(x){x=x<0?0:x>1?1:x;return 1-Math.pow(1-x,2.6)}
function draw(t){var b=away>=0?t-away-FALL:-1,O,D=0,K=2,X,S,E,l,c,z=o.w*d,y=(H/2+o.y)*d;
  if(wrap&&away<0)O=t<.8?1-ease(t/.8):0;else O=b<0?0:ease(b/LONG)*.4+out(b/LONG)*.6;
  if(away>=0){D=ease((t-away)/.42);K=1.2-1.4*ease((b-.40)/.60)}
  if(wrap)t-=.6;E=.85+.15*ease(t/.7);S=-.3+1.9*ease((t-.1)/1.35);X=t-.85;l=.55+.45*ease((t-.1)/.7);c=.45+.55*ease((t-.65)/.8);
  if(t>2.4){var q=(t-2.4)%4.6,w=q<2.2?ease(q/2.2):1;S=-.3+1.9*w;X=q-1.0;l=1-.45*Math.sin(Math.PI*Math.min(1,q/2.6));c=1-.45*Math.sin(Math.PI*Math.min(1,Math.max(0,q-1.1)/2.6))} // she is still waiting: the lamp goes round again
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  var base=t>2.4?1:.30; // once lit it stays lit: later passes of the lamp only add to it
  gl.uniform2f(u.Z,cv.width,cv.height);gl.uniform4f(u.V,cv.width/2,y,z,z*1.07);gl.uniform1f(u.E,E);gl.uniform1f(u.S,S);gl.uniform1f(u.G,Math.max(0,l*.55+c*.45));gl.uniform3f(u.W,(.40+.60*l)*(1-.55*D),(.28+.52*c)*(1-.55*D),0);gl.uniform2f(u.J,16.4/room[0],17.548/room[1]);gl.uniform1f(u.O,O);gl.uniform1f(u.K,K);gl.uniform1f(u.T,t);gl.uniform1f(u.X,X);
  // how far the furthest corner is from the shaft, so that it is just wide enough at the end
  var cx=cv.width/2+z*.005,cy=y-z*1.07*.069,far=0;[0,cv.width].forEach(function(a){[0,cv.height].forEach(function(c){far=Math.max(far,Math.abs((a-cx)*.766-(c-cy)*.643)/z)})});
  gl.uniform1f(u.B,far*1.12);gl.uniform1f(u.D,D);gl.uniform1f(u.N,base);gl.drawArrays(gl.TRIANGLES,0,3)}
function frame(now){if(!live)return;now=performance.now();var t=(now-t0)/1000*o.rate,gap=now-last;last=now;draw(t);
  if(gap>24&&gap<200){if(++slow>=5&&d>1.2){slow=0;d=Math.max(1.2,d*.8);fit();draw(t)}}else if(slow)slow-=.5;
  if(away>=0&&t>away+FALL+LONG+.1)return;raf(frame)}
function load(f,i){return fetch(f).then(function(r){if(!r.ok)throw r.status;return r.blob()}).then(function(b){return createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}).then(function(m){if(!live)return;
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);if(g2)gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,g2?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(u['FILRM'[i]],i);if(m.close)m.close()})}
fit();Promise.all(o.pics.map(load)).then(function(){if(!live)return;draw(0);gl.finish();say('ready')}).catch(function(){say('fail')});
return function(m){if(m.go){t0=last=performance.now();raf(frame)}else if(m.away){away=(performance.now()-t0)/1000*o.rate}else if(m.size){W=m.size[0];H=m.size[1];o.w=m.size[2];o.y=m.size[3];fit();draw(t0?(performance.now()-t0)/1000*o.rate:0)}else if(m.at!=null){away=m.at[1];draw(m.at[0])}else if(m.stop){live=false;var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}}

if(typeof document==='undefined'){var hand=null;onmessage=function(e){var m=e.data;if(m.cv){hand=gold(m.cv,m.o,function(s){postMessage(s)});if(!hand)postMessage('fail')}else if(hand)hand(m)};return}

/* The page's side. o: dir, v, weak, rate, mode ('in', or 'wrap' for an order), place(W,H) → [width, middle], ready(), open(), end(), fail() */
window.remaiEntrance=function(box,o){
var D=document,cv,w=null,hand=null,live=true,told=false,timers=[],rate=o.rate||1,r=box.getBoundingClientRect(),z=o.place(r.width,r.height),dpr=devicePixelRatio||1,big=z[0]*dpr>980?'':'-s',tall=r.width<=r.height,lit=0,going=false;
var opt={W:r.width,H:r.height,w:z[0],y:z[1],d:Math.min(dpr,o.weak?2:3,Math.sqrt(4.2e6/(r.width*r.height))),mode:o.mode||'in',room:tall?[26,47]:[64,27.4],rate:rate,pics:['full'+big,'rim','left','right',tall?'room-tall':'room-wide'].map(function(f){return new URL(o.dir+'gold-'+f+'.webp'+o.v,location.href).href})};
function canvas(){cv=D.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';box.appendChild(cv)}
function say(s){if(!live||told)return;told=true;s==='ready'?o.ready():o.fail()}
function here(){if(cv)cv.remove();canvas();hand=gold(cv,opt,say);if(!hand)say('fail')}
canvas();
if(cv.transferControlToOffscreen&&typeof Worker!=='undefined'&&!o.here){try{var off=cv.transferControlToOffscreen();w=new Worker(o.dir+'entrance.js'+o.v);
  w.onmessage=function(e){if(e.data==='fail'&&live&&!told){w.terminate();w=null;here()}else say(e.data)};w.onerror=function(){if(live&&!told&&w){w.terminate();w=null;here()}};w.postMessage({cv:off,o:opt},[off])}catch(e){w=null;here()}}else here();
function tell(m){if(w)w.postMessage(m);else if(hand)hand(m)}
function size(){var q=box.getBoundingClientRect(),k=o.place(q.width,q.height);tell({size:[q.width,q.height,k[0],k[1]]})}addEventListener('resize',size);
function at(s,f){timers.push(setTimeout(function(){if(live)f()},s*1000/rate))}
function leave(){if(going)return;going=true;var wait=opt.mode==='wrap'?0:Math.max(0,LIT-(performance.now()-lit)/1000*rate);at(wait,function(){tell({away:1});
  at(FALL,function(){box.style.background='none';o.open()});at(FALL+.72,function(){D.documentElement.classList.remove('in')});at(FALL+LONG+.12,o.end)})}
return{go:function(){lit=performance.now();tell({go:1})},leave:leave,
  at:function(t,a){tell({at:[t,a==null?-1:a]})},
  stop:function(){live=false;removeEventListener('resize',size);timers.forEach(clearTimeout);tell({stop:1});if(w){var x=w;setTimeout(function(){x.terminate()},50)}if(cv)cv.remove()}}};
})();
