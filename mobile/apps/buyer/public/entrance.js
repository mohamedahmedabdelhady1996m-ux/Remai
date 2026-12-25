/* The entrance. The store's monogram stands in ink on a powder page, drawn as outlines, so it is as sharp as the screen can be. A satin
   ribbon flies in round the letters and ties the bow of the logo. When the store is ready the same satin sweeps up over the page and
   shows it. Nothing here is a picture or a film: every pixel is worked out for the screen it is on. It is painted by a worker, away
   from the app, so nothing the app is busy with can make it stumble. This file is both the worker and the page's side. */
(function(){
var TIE=1.95,SWEEP=1.05; // seconds: until the bow is tied and has been seen; then the sweep that opens the store

/* The ribbon's way, in the drawing's own units (x right, y down, z to her), and which way it lies at each point. */
var KNOT=[722,672,0];
function way(){
  var P=[],B=[],K=[],a;
  function p(x,y,z,bx,by,bz){P.push([x,y,z]);B.push([bx,by,bz])}
  // in from above, across the top, behind the M, out past the edge, round in front of the name, and up to the middle
  p(1500,-2300,500,.5,.6,.6);p(1050,-1500,460,.6,.6,.5);p(300,-800,330,.5,.8,.3);p(-240,-330,60,.8,.5,.4);p(-150,120,-190,.9,-.1,.5);p(420,330,-230,.2,.9,.4);p(1180,250,-170,-.2,.9,.4);p(1720,520,40,-.7,.6,.4);
  p(1780,1300,300,.8,.3,.5);p(1330,2020,420,.4,.85,.3);p(640,2130,430,-.1,.95,.3);p(60,1800,360,-.6,.7,.4);p(20,1370,240,-.8,.3,.5);
  var k=KNOT;function q(x,y,z,b){P.push([k[0]+x,k[1]+y,k[2]+z]);B.push(b)}
  // the first tail
  q(-330,395,96,[.8,.55,.2]);q(-215,250,74,[.8,.58,-.1]);q(-85,95,64,[.78,.6,.15]);
  // a loop lies in a plane that leans towards her: its near side is above, its far side below
  function loop(m){var ax=[m*.20,.60,.775],n=Math.hypot(ax[0],ax[1],ax[2]);ax=[ax[0]/n,ax[1]/n,ax[2]/n];
    [[-14,-4],[-120,-74],[-240,-112],[-338,-92],[-392,-18],[-352,58],[-240,74],[-120,34],[-14,4]].forEach(function(e){q(m*-e[0]*-1,e[1]*.80,104-e[1]*.62,ax)})}
  K.push(P.length);loop(1);K.push(P.length);loop(-1);K.push(P.length-1);
  q(70,88,70,[-.78,.6,.15]);q(205,232,86,[-.8,.58,-.1]);q(330,372,104,[-.8,.55,.2]);
  return{P:P,B:B,K:K}}
function cr(a,b,c,d,t,i){var e=a[i],f=b[i],g=c[i],h=d[i];return .5*(2*f+(g-e)*t+(2*e-5*f+4*g-h)*t*t+(3*f-e-3*g+h)*t*t*t)}
function norm(v){var l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
/* A strip of triangles along the whole way; the ribbon is the part of it between two moving ends. */
function strip(){
  var w=way(),P=w.P,B=w.B,n=P.length,D=[],i,j,S=26;
  for(i=0;i<n-1;i++)for(j=0;j<S;j++){var t=j/S,A=[P[Math.max(0,i-1)],P[i],P[i+1],P[Math.min(n-1,i+2)]],G=[B[Math.max(0,i-1)],B[i],B[i+1],B[Math.min(n-1,i+2)]];
    D.push({p:[0,1,2].map(function(c){return cr(A[0],A[1],A[2],A[3],t,c)}),b:[0,1,2].map(function(c){return cr(G[0],G[1],G[2],G[3],t,c)}),i:i+t})}
  // the flight is evened out until no bend in it is sudden
  var free=(w.K[0]-3)*S;for(var e=0;e<90;e++){var old=D.map(function(d){return d.p});for(i=1;i<free;i++)D[i].p=[0,1,2].map(function(c){return(old[i-1][c]+old[i][c]*2+old[i+1][c])/4})}
  var s=0;D.forEach(function(d,m){var a=D[Math.max(0,m-1)].p,b=D[Math.min(D.length-1,m+1)].p;d.t=norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);if(m)s+=Math.hypot(d.p[0]-a[0],d.p[1]-a[1],d.p[2]-a[2]);d.s=s;
    var k=d.b[0]*d.t[0]+d.b[1]*d.t[1]+d.b[2]*d.t[2];d.b=norm([d.b[0]-k*d.t[0],d.b[1]-k*d.t[1],d.b[2]-k*d.t[2]])});
  for(var r=0;r<3;r++)D.forEach(function(d,m){if(!m||m>D.length-2)return;var a=D[m-1].b,b=D[m+1].b;d.b=norm([d.b[0]*2+a[0]+b[0],d.b[1]*2+a[1]+b[1],d.b[2]*2+a[2]+b[2]])});
  var ks=w.K.map(function(k){return D[Math.min(D.length-1,Math.max(0,k*S-(k===w.K[0]?0:S/2|0)))].s}),V=[],I=[],C=12;
  function put(p,b,t,s,v,g){V.push(p[0],p[1],p[2],b[0],b[1],b[2],t[0],t[1],t[2],s,v,g)}
  D.forEach(function(d){var g=0;ks.forEach(function(k){g=Math.max(g,Math.exp(-Math.pow((d.s-k)/92,2)))});for(var c=0;c<=C;c++)put(d.p,d.b,d.t,d.s,c/C*2-1,g)});
  D.forEach(function(d,m){if(m)for(var c=0;c<C;c++){var o=(m-1)*(C+1)+c;I.push(o,o+1,o+C+1,o+1,o+C+2,o+C+1)}});
  var cut=I.length,base=V.length/12,M=18; // the band round the middle
  for(i=0;i<=M;i++)for(j=0;j<=M;j++){var a=(i/M*2-1)*1.32,y=j/M*2-1,x=Math.sin(a)*(50+7*y*y),z=104+Math.cos(a)*50-5*y*y;put([KNOT[0]+x,KNOT[1]-2+y*61,z],[0,1,-.12*y],norm([Math.cos(a),0,-Math.sin(a)]),-9,y,a)}
  for(i=0;i<M;i++)for(j=0;j<M;j++){var o=base+i*(M+1)+j;I.push(o,o+1,o+M+1,o+1,o+M+2,o+M+1)}
  return{V:new Float32Array(V),I:new Uint16Array(I),cut:cut,rest:I.length-cut,L:s,from:D[Math.min(D.length-1,(w.K[0]-3)*S)].s}}

var COMMON='precision highp float;uniform vec2 Z;uniform vec4 V;uniform float T,HEAD,TAIL,FLY,PINCH,KNOT,SH;';
var RV=COMMON+`attribute vec3 p,b,t;attribute vec3 s;varying vec3 N_,B_,T_;varying vec3 S_;varying float Zz;
void main(){vec3 q=p,B=normalize(b),n=normalize(cross(t,B)),tt=t;float v=s.y,w=88.;
  if(s.x<0.){q=vec3(722.,670.,0.)+(q-vec3(722.,670.,0.))*vec3(KNOT,KNOT,KNOT);n=normalize(cross(B,t));if(n.z<0.)n=-n;}
  else{float g=s.z,k1=6.283/760.,k2=6.283/310.,a1=FLY*52.+7.,a2=FLY*12.+3.;w*=1.-PINCH*g*.60;
    float f=1.-g*PINCH,e=sin(s.x*k1-T*5.2)*a1*f+sin(s.x*k2-T*7.+1.)*a2*f,de=cos(s.x*k1-T*5.2)*a1*k1*f+cos(s.x*k2-T*7.+1.)*a2*k2*f;
    float near=smoothstep(900.,0.,distance(p,vec3(722.,672.,60.)));vec3 c=vec3(722.,672.,58.);q=c+(q-c)*(1.+near*FLY*.22);
    q+=n*e+B*v*w+n*(1.-v*v)*9.;tt=normalize(t+n*de);n=normalize(n-t*de+B*v*(.34+.5*g*PINCH));}
  N_=n;B_=B;T_=tt;S_=s;Zz=q.z;vec2 o=q.xy;float z=q.z;
  if(SH>0.){o+=vec2(-.34,.62)*(z+60.);z=0.;}
  float per=1./(1.-z*.00034);vec2 c=vec2(722.,672.);o=(o-c)*per+c;
  vec2 f=V.xy+(o-c)*V.z;gl_Position=vec4(f.x/Z.x*2.-1.,1.-f.y/Z.y*2.,-q.z/1600.,1.);}`;
var SATIN=`uniform vec3 C0,C1,C2;
vec3 satin(vec3 n,vec3 b,vec3 t,float in_){ // C0 its shade, C1 its colour, C2 its light
  vec3 L=normalize(vec3(-.42,-.66,.62)),L2=normalize(vec3(.75,.15,.55)),H=normalize(L+vec3(0.,0.,1.)),H2=normalize(L2+vec3(0.,0.,1.));
  float d=dot(n,L)*.5+.5,th=dot(t,H),sp=pow(max(0.,1.-th*th),14.)*pow(max(0.,dot(n,H)),5.),t2=dot(t,H2),s2=pow(max(0.,1.-t2*t2),10.)*pow(max(0.,dot(n,H2)),7.);
  vec3 c=mix(C0,C1,smoothstep(.12,.80,d));c=mix(c,C2,min(1.,sp*.95+smoothstep(.74,1.,d)*.35));c+=C1*s2*.22;c=mix(c,c*vec3(.93,.84,.87),in_);return max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.16));}`;
var RF='#extension GL_OES_standard_derivatives : enable\n'+COMMON+SATIN+`uniform float SIDE;varying vec3 N_,B_,T_;varying vec3 S_;varying float Zz;
void main(){float v=abs(S_.y),cut=70.*(1.-v),a=1.;
  if(S_.x>=0.){float k=max(fwidth(S_.x),.001);a=smoothstep(-k,k,HEAD-(HEAD-S_.x<200.?cut:0.)-S_.x)*smoothstep(-k,k,S_.x-TAIL-cut);}else a=step(.01,KNOT);
  if(a<.01||(SIDE>0.&&Zz<0.)||(SIDE<0.&&Zz>=0.))discard;
  if(SH>0.){gl_FragColor=vec4(0.,0.,0.,a);return;}
  vec3 n=normalize(N_);float in_=0.;if(n.z<0.){n=-n;in_=1.;}
  if(S_.x<0.){n=normalize(n+vec3(0.,.30*sin(S_.y*9.+S_.z*1.2),0.)*(1.-.4*v));}
  vec3 c=satin(n,normalize(B_),normalize(T_),in_);
  float g=S_.x<0.?0.:S_.z*PINCH;c*=1.-.42*smoothstep(.30,1.,g)*(.62+.38*sin(S_.y*13.));            // gathers where the band holds it
  float e=smoothstep(.90,.915,v)-smoothstep(.965,.98,v);c=mix(c,C2,e*.30);c*=1.-.10*smoothstep(.975,1.,v); // the woven edge
  gl_FragColor=vec4(c*a,a);}`;
var QV='attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a*2.-1.,0.,1.);}';
/* The page: powder with the light of a tall window on it, the ribbon's shadow, then the letters. */
var PF=COMMON+`uniform sampler2D SHADOW,INK;uniform vec4 R;uniform float PASS,GLOW;uniform vec3 P0,P1,P2,INKC;varying vec2 u;
float no(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 f=vec2(gl_FragCoord.x,Z.y-gl_FragCoord.y);float sh=texture2D(SHADOW,gl_FragCoord.xy/Z).a;
  if(PASS>.5){vec2 q=(f-R.xy)/R.zw;float a=texture2D(INK,q).a*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);vec3 c=INKC;
    float r=dot((f-V.xy)/(V.z*1560.),vec2(.78,.62));c+=vec3(.20,.085,.11)*exp(-pow((r-GLOW)/.13,2.));gl_FragColor=vec4(c*a,a);return;}
  vec2 q=(f-Z*.5)/Z.y;float l=exp(-dot(q-vec2(-.12,-.20),q-vec2(-.12,-.20))*2.6),d=dot(q,vec2(.86,.5));
  float w=smoothstep(-.30,-.02,d+.10*q.y)*(1.-smoothstep(.10,.44,d+.10*q.y));
  // the page is cloth too: long folds that lie still behind the letters and deepen towards the edges
  vec2 g=(f-V.xy)/(V.z*1560.);float far=smoothstep(.18,1.05,length(g*vec2(1.15,.78)-vec2(0.,.10)));
  float a1=g.x*2.6+g.y*1.5+.55*sin(g.y*2.3+T*.35)+.25*sin(g.x*3.1-T*.28),h1=cos(a1*2.1),h2=cos(a1*4.7+1.3+.6*sin(g.y*3.+T*.2));
  float fold=(h1*.62+h2*.30)*far,crest=pow(max(0.,sin(a1*2.1+.9)),7.)*far+.6*pow(max(0.,sin(a1*4.7+2.)),9.)*far;
  vec3 c=mix(P0,P1,clamp(l*.9+fold*.55+.1,0.,1.));c=mix(c,P2,clamp(w*.34*(.35+.65*l)+crest*.62,0.,1.));c*=1.-.13*max(0.,-fold);c=mix(c,c*vec3(.72,.50,.55),sh*.62);c+=(no(gl_FragCoord.xy)-.5)/200.;gl_FragColor=vec4(c,1.);}`;
var BF='precision highp float;uniform sampler2D A;uniform vec2 D;varying vec2 u;void main(){float s=0.;s+=texture2D(A,u).a*.227;s+=(texture2D(A,u+D*1.385).a+texture2D(A,u-D*1.385).a)*.316;s+=(texture2D(A,u+D*3.231).a+texture2D(A,u-D*3.231).a)*.0703;gl_FragColor=vec4(0.,0.,0.,s);}';
/* The sweep: a great sheet of the same satin goes up over everything. Below it the store is already there. */
var WF=COMMON+SATIN+`uniform float K,A_;varying vec2 u;
float no(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 f=vec2(gl_FragCoord.x,Z.y-gl_FragCoord.y)/Z.y;float asp=Z.x/Z.y,x=(f.x*Z.y/Z.x)/1.,X=f.x;
  float tilt=(X-asp*.5)*-.46,bend=.070*sin(X*3.4/asp+K*3.2)+.026*sin(X*6.3/asp-K*4.),lo=mix(1.40,-1.16,K)+tilt+bend;
  float y=f.y-lo,len=1.02,k=-y/len,lead=1.+.05*sin(X*5./asp+K*5.+1.),px=1.2/Z.y; // y: 0 at the lower hem, negative on the sheet; k: 1 at its leading edge
  float a=smoothstep(px,-px,y),m=a*smoothstep(px,-px,(k-lead)*len);
  if(A_>.5){gl_FragColor=vec4(0.,0.,0.,a);return;}                               // the page goes, up to the hem
  if(m<=0.){float sh=(1.-a)*.40*pow(smoothstep(.20,0.,y),2.)+a*.30*pow(smoothstep(lead+.12,lead,k),2.);gl_FragColor=vec4(vec3(.22,.05,.09)*sh,sh);return;}
  // folds run up the sheet, gather and open again
  float s=X/asp,ph=s*8.4+1.9*sin(k*2.9+s*2.0+K*3.)+.5*sin(k*7.1-s*3.)+K*1.5,q=.5+.5*sin(k*4.+s*2.-K*4.);
  float g1=cos(ph)*.60+cos(ph*2.31+k*3.+1.)*mix(.18,.46,q)+cos(ph*4.7+k*6.)*.12*q,g2=.55*cos(k*2.9+s*2.+K*3.)*cos(ph)+.30*sin(k*8.-K*6.+s*3.);
  float roll=exp(-k*k*1100.)*1.5-exp(-pow((k-lead)*24.,2.))*1.3;
  vec3 n=normalize(vec3(-g1*.95,-g2*.42+roll,1.));vec3 c=satin(n,vec3(0.,1.,0.),normalize(vec3(-n.y*.2,1.,n.y)),0.);
  float sheen=pow(max(0.,1.-abs(n.x+.30)*2.6),3.)*.55+pow(max(0.,1.-abs(n.x-.52)*4.),3.)*.22;c=mix(c,C2,sheen*(1.-.5*q));
  c*=1.-.20*smoothstep(.35,.95,g1);
  float hem=smoothstep(.0100,.0108,-y)-smoothstep(.0128,.0136,-y);c=mix(c,C2,hem*.6);c+=(no(gl_FragCoord.xy)-.5)/200.;
  gl_FragColor=vec4(c*m,m);}`;

function paint(cv,o,say){
var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:!o.weak,depth:true,stencil:false,powerPreference:'high-performance'});if(!gl)return null;
if(!gl.getExtension('OES_standard_derivatives'))return null;
var raf=typeof requestAnimationFrame==='undefined'?function(f){return setTimeout(function(){f()},16)}:requestAnimationFrame,live=true,t0=0,away=-1,d=o.d,W=o.W,H=o.H,last=0,slow=0,wrap=o.mode==='wrap',look=o.look;
function prog(v,f){var p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(s){var x=gl.createShader(s[0]);gl.shaderSource(x,s[1]);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)});
  gl.linkProgram(p);var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);while(n--){var a=gl.getActiveUniform(p,n).name;u[a]=gl.getUniformLocation(p,a)}return{p:p,u:u}}
var rib=prog(RV,RF),page=prog(QV,PF),soft=prog(QV,BF),wave=prog(QV,WF),m=strip();
function buf(k,a){var b=gl.createBuffer();gl.bindBuffer(k,b);gl.bufferData(k,a,gl.STATIC_DRAW);return b}
var vb=buf(gl.ARRAY_BUFFER,m.V),qb=buf(gl.ARRAY_BUFFER,new Float32Array([0,0,2,0,0,2]));buf(gl.ELEMENT_ARRAY_BUFFER,m.I);
function tex(w,h,src,f){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);return t}
var ink,rect,fb=[],sw,sh_;
/* The letters are drawn once for this very screen, dot for dot, so an edge is never stretched. */
function letters(){var k=o.k*d,x0=Math.floor(cv.width/2+(-60-722)*k),y0=Math.floor(o.y*d+(-30-672)*k),w=Math.ceil(1570*k)+2,h=Math.ceil(1700*k)+2,c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h}),x=c.getContext('2d');
  x.setTransform(k,0,0,k,cv.width/2-x0-722*k,o.y*d-y0-672*k);o.logo.mark.forEach(function(p){x.fill(new Path2D(p))});x.translate(-30,1080);o.logo.name.forEach(function(p){x.fill(new Path2D(p),'evenodd')});
  gl.activeTexture(gl.TEXTURE1);if(ink)gl.deleteTexture(ink);ink=tex(w,h,c,gl.NEAREST);rect=[x0,y0,w,h]}
function fit(){cv.width=Math.round(W*d);cv.height=Math.round(H*d);letters();
  sw=Math.max(8,Math.round(cv.width/8));sh_=Math.max(8,Math.round(cv.height/8));fb.forEach(function(f){gl.deleteFramebuffer(f.f);gl.deleteTexture(f.t)});gl.activeTexture(gl.TEXTURE0);
  fb=[0,1].map(function(){var t=tex(sw,sh_,null,gl.LINEAR),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t:t,f:f}})}
function c01(x){return x<0?0:x>1?1:x}
function ease(x){x=c01(x);return x*x*x*(x*(x*6-15)+10)}
function out(x,p){return 1-Math.pow(1-c01(x),p||3)}
function use(g,w,h){gl.useProgram(g.p);var u=g.u;if(u.Z)gl.uniform2f(u.Z,w,h);if(u.V)gl.uniform4f(u.V,cv.width/2,o.y*d,o.k*d,0);for(var i=0;i<8;i++)gl.disableVertexAttribArray(i);return u}
function full(g){gl.bindBuffer(gl.ARRAY_BUFFER,qb);var a=gl.getAttribLocation(g.p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3)}
function cloth(u,c){gl.uniform3fv(u.C0,c[0]);gl.uniform3fv(u.C1,c[1]);gl.uniform3fv(u.C2,c[2])}
function ribbon(w,h,t,shade,side){var u=use(rib,w,h),q=c01((t-.05)/1.45),e=1-Math.pow(1-q,2.35),head=m.L*e+4,rest=m.L-m.from,tail=Math.min(m.from,Math.max(-80,head-(rest+(1-q)*1500)));if(q>=1)tail=m.from;else tail=Math.min(tail,m.from*ease(q*1.02));
  var tie=t-1.22,p=out(tie/.42,3),fly=1-ease((t-.75)/.95),kn=tie<=0?0:1+.0-Math.pow(1-c01(tie/.5),3)+.16*Math.sin(c01(tie/.62)*Math.PI);
  gl.uniform1f(u.T,t);gl.uniform1f(u.HEAD,head);gl.uniform1f(u.TAIL,tail);gl.uniform1f(u.FLY,fly);gl.uniform1f(u.PINCH,p);gl.uniform1f(u.KNOT,kn);gl.uniform1f(u.SH,shade);if(u.SIDE)gl.uniform1f(u.SIDE,side);if(u.C0)cloth(u,look.ribbon);
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);[['p',3,0],['b',3,12],['t',3,24],['s',3,36]].forEach(function(a){var l=gl.getAttribLocation(rib.p,a[0]);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,a[1],gl.FLOAT,false,48,a[2])});
  gl.drawElements(gl.TRIANGLES,m.cut+(kn>0?m.rest:0),gl.UNSIGNED_SHORT,0)}
function draw(t){var A=t-(wrap?.75:0),b=away>=0?t-away:-1,K=b>=0?ease(b/SWEEP)*.55+out(b/SWEEP,2.2)*.45:0,w=cv.width,h=cv.height,open=b>=0;if(wrap&&t<.95&&!open){K=1-(ease(t/.95)*.7+c01(t/.95)*.3);open=true}
  if(A<0)A=0;gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  // the shadow, small and soft
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb[0].f);gl.viewport(0,0,sw,sh_);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);ribbon(w,h,A,1,0);
  for(var i=0;i<4;i++){gl.bindFramebuffer(gl.FRAMEBUFFER,fb[1-i%2].f);var u=use(soft,sw,sh_);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fb[i%2].t);gl.uniform1i(u.A,0);var r=i<2?1:1.9;gl.uniform2f(u.D,i%2?0:r/sw,i%2?r/sh_:0);full(soft)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  function sheet(pass){var u=use(page,w,h);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fb[0].t);gl.uniform1i(u.SHADOW,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ink);gl.uniform1i(u.INK,1);gl.uniform4f(u.R,rect[0],rect[1],rect[2],rect[3]);
    gl.uniform1f(u.PASS,pass);gl.uniform1f(u.GLOW,A<2.4?-2:-1+2.6*(((A-2.4)%3.4)/2.2));gl.uniform3fv(u.P0,look.page[0]);gl.uniform3fv(u.P1,look.page[1]);gl.uniform3fv(u.P2,look.page[2]);gl.uniform3fv(u.INKC,look.ink);full(page)}
  sheet(0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);ribbon(w,h,A,0,-1);gl.disable(gl.DEPTH_TEST);sheet(1);gl.enable(gl.DEPTH_TEST);ribbon(w,h,A,0,1);gl.disable(gl.DEPTH_TEST);
  if(open){[1,0].forEach(function(k){var u=use(wave,w,h);gl.uniform1f(u.K,K);gl.uniform1f(u.A_,k);if(u.C0)cloth(u,look.sheet);if(k)gl.blendFunc(gl.ZERO,gl.SRC_ALPHA);full(wave);if(k){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}})}}
function frame(){if(!live)return;var now=performance.now(),t=(now-t0)/1000*o.rate,gap=now-last;last=now;draw(t);
  if(gap>24&&gap<200){if(++slow>=5&&d>1.5){slow=0;d=Math.max(1.5,d*.85);fit();draw(t)}}else if(slow)slow-=.5;
  if(away>=0&&t>away+SWEEP+.1)return;raf(frame)}
fit();draw(0);setTimeout(function(){say('ready')},0);
return function(m){if(m.go){t0=last=performance.now();raf(frame)}else if(m.away){away=(performance.now()-t0)/1000*o.rate}else if(m.size){W=m.size[0];H=m.size[1];o.k=m.size[2];o.y=m.size[3];fit();draw(t0?(performance.now()-t0)/1000*o.rate:0)}else if(m.at!=null){away=m.at[1];draw(m.at[0])}else if(m.stop){live=false;var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}}

if(typeof document==='undefined'){var hand=null;onmessage=function(e){var m=e.data;if(m.cv){try{hand=paint(m.cv,m.o,function(s){postMessage(s)})}catch(x){console.error(x.message);hand=null}if(!hand)postMessage('fail')}else if(hand)hand(m)};return}

/* The page's side. o: dir, v, weak, rate, mode ('in', or 'wrap' for an order), look, place(W,H) → [pixels per unit, middle], ready(), open(), end(), fail() */
window.remaiEntrance=function(box,o){
var D=document,cv,w=null,hand=null,live=true,told=false,timers=[],rate=o.rate||1,r=box.getBoundingClientRect(),z=o.place(r.width,r.height),dpr=devicePixelRatio||1,lit=0,going=false;
var opt={W:r.width,H:r.height,k:z[0],y:z[1],d:Math.min(dpr,o.weak?2:3,Math.sqrt(4.6e6/(r.width*r.height))),mode:o.mode||'in',rate:rate,look:o.look,logo:o.logo,weak:o.weak};
function canvas(){cv=D.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';box.appendChild(cv)}
function say(s){if(!live||told)return;told=true;s==='ready'?o.ready():o.fail()}
function here(){if(cv)cv.remove();canvas();try{hand=paint(cv,opt,say)}catch(x){console.error(x.message);hand=null}if(!hand)say('fail')}
canvas();
if(cv.transferControlToOffscreen&&typeof Worker!=='undefined'&&!o.here){try{var off=cv.transferControlToOffscreen();w=new Worker(o.dir+'entrance.js'+o.v);
  w.onmessage=function(e){if(e.data==='fail'&&live&&!told){w.terminate();w=null;here()}else say(e.data)};w.onerror=function(){if(live&&!told&&w){w.terminate();w=null;here()}};w.postMessage({cv:off,o:opt},[off])}catch(e){w=null;here()}}else here();
function tell(m){if(w)w.postMessage(m);else if(hand)hand(m)}
function size(){var q=box.getBoundingClientRect(),k=o.place(q.width,q.height);tell({size:[q.width,q.height,k[0],k[1]]})}addEventListener('resize',size);
function at(s,f){timers.push(setTimeout(function(){if(live)f()},s*1000/rate))}
function leave(){if(going)return;going=true;var wait=opt.mode==='wrap'?0:Math.max(0,TIE-(performance.now()-lit)/1000*rate);at(wait,function(){box.style.background='none';tell({away:1});
  at(.10,o.open);at(SWEEP*.62,function(){D.documentElement.classList.remove('in')});at(SWEEP+.12,o.end)})}
return{go:function(){lit=performance.now();tell({go:1})},leave:leave,
  at:function(t,a){tell({at:[t,a==null?-1:a]})},
  stop:function(){live=false;removeEventListener('resize',size);timers.forEach(clearTimeout);tell({stop:1});if(w){var x=w;setTimeout(function(){x.terminate()},50)}if(cv)cv.remove()}}};
})();
