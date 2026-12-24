/* The entrance: the mark is a solid drawn live by the screen it is on, so its edge is as sharp as that screen, at any size.
   Light walks over the gold, the silk behind it is snatched off the whole window, and the camera goes through the mark. */
window.remaiEntrance=function(box,o){ // o: dir, v, scale, from, pause, up, far, rate, weak, tick(seconds, ended), ready(), fail()
var D=document,c=D.createElement('canvas'),gl=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'high-performance'}),live=true,raf=0;
if(!gl||typeof DecompressionStream==='undefined'){o.fail();return{stop:function(){}}}
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,'#version 300 es\nprecision highp float;'+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x}
function prog(v,f){var g=gl.createProgram(),u={};gl.attachShader(g,sh(gl.VERTEX_SHADER,v));gl.attachShader(g,sh(gl.FRAGMENT_SHADER,f));['p','n','uv'].forEach(function(a,i){gl.bindAttribLocation(g,i,a)});gl.linkProgram(g);
  for(var i=0,k=gl.getProgramParameter(g,gl.ACTIVE_UNIFORMS);i<k;i++){var a=gl.getActiveUniform(g,i);u[a.name]=gl.getUniformLocation(g,a.name)}u.g=g;return u}
var CAM='uniform vec3 C;uniform mat3 B;uniform vec2 F;vec4 see(vec3 w){vec3 q=(w-C)*B;return vec4(q.x*F.x,q.y*F.y,-q.z*1.004-.1,-q.z);}';
var gold=prog(CAM+'in vec3 p,n;uniform mat3 R;out vec3 N,P;out float Z;out vec2 U;out float W;void main(){W=n.z;U=(p.xy+vec2(750.,560.))/vec2(1500.,1120.);vec3 v=vec3(p.xy,p.z)/400.;N=R*n;P=R*v;Z=p.z;gl_Position=see(P);}',
`in vec3 N,P;in float Z;in vec2 U;in float W;uniform sampler2D D;uniform mat3 R;uniform float Y;uniform vec3 C;uniform vec4 L;uniform vec2 M;uniform float T;out vec4 o; // L: ignite, sweep, room, rush
float panel(vec3 r,vec3 d,vec3 u,vec2 h,float s){vec3 v=cross(d,u);float k=dot(r,d);if(k<.02)return 0.;vec2 q=abs(vec2(dot(r,u),dot(r,v))/k);vec2 e=smoothstep(h+s,h-s,q);return e.x*e.y;}
vec3 room(vec3 r,float s){
  float a=dot(r.xy,vec2(.80,.60)),b=.5+.5*sin(a*5.2+1.1*sin(r.y*3.1+M.y)+M.x*1.6+.9+T*.25);b=mix(b,.5,min(1.,s*1.6));
  vec3 w=mix(vec3(.075,.017,.006),vec3(.98,.60,.29),smoothstep(.12,.95,b));
  w=mix(w,vec3(.34,.020,.045),smoothstep(-.1,-.75,r.y)*.55);          // the silk below looks back out of the metal
  w*=.30+.70*L.z;w*=mix(.10,1.,L.z);
  float x=L.y;                                                          // the strip of light that walks across
  w+=vec3(1.,.86,.62)*3.4*panel(r,normalize(vec3(x,.28-.1*x,.92)),normalize(vec3(.93,-.35,0.)),vec2(.055+s*.5,1.7),.05+s)*L.x;
  w+=vec3(1.,.74,.45)*1.1*panel(r,normalize(vec3(x-.62,.1,.7)),normalize(vec3(.93,-.35,0.)),vec2(.02+s*.5,1.5),.03+s)*L.x;
  w+=vec3(1.,.90,.72)*2.1*panel(r,normalize(vec3(-.35+M.x*.3,.86,.42)),vec3(1.,0.,0.),vec2(.95,.24),.10+s)*(.12+.88*L.z);
  w+=vec3(1.,.62,.34)*1.3*panel(r,normalize(vec3(.93,.05,.35)),vec3(0.,1.,0.),vec2(.9,.12),.08+s)*(.25*L.x+.75*L.z);
  w+=vec3(1.,.34,.30)*.8*panel(r,normalize(vec3(-.9,-.42,.25)),vec3(0.,1.,0.),vec2(.8,.2),.12+s);
  return w;}
void main(){vec3 n=normalize(N),v=normalize(C-P);if(Y>.5&&W>.02){vec4 m=texture(D,U);n=normalize(R*(m.xyz/max(m.a,.01)));}if(dot(n,v)<0.)n=normalize(n-1.02*dot(n,v)*v);
  float s=clamp(length(fwidth(n))*.55,0.,.6);                           // where a bevel is thinner than a pixel its reflection is averaged
  vec3 r=reflect(-v,n);float f=pow(1.-max(dot(n,v),0.),5.);
  vec3 k=room(r,s)*mix(vec3(1.,.72,.42),vec3(1.,.90,.78),f);k*=mix(.35,1.,smoothstep(-15.,3.,Z));
  k*=1.05;k=(k*(2.51*k+.03))/(k*(2.43*k+.59)+.14);o=vec4(pow(clamp(k,0.,1.),vec3(1./2.05)),1.);}`);
/* The light on the metal is read from one smooth map of its surface, made here once from the solid itself. */
var flat=prog('in vec3 p,n;out vec3 N;void main(){N=n;gl_Position=vec4(p.xy/vec2(750.,560.),-p.z/100.,1.);}','in vec3 N;out vec4 o;void main(){if(N.z<.001)discard;o=vec4(normalize(N),1.);}');
var soft=prog('out vec2 U;void main(){vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;U=a;gl_Position=vec4(a*2.-1.,0.,1.);}','in vec2 U;uniform sampler2D I;uniform vec2 S;out vec4 o;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/28.);c+=texture(I,U+S*float(i))*k;w+=k;}o=c/w;}');
var mapped=0;function bake(){if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return;var w=Math.min(o.weak?2048:3000,gl.getParameter(gl.MAX_TEXTURE_SIZE)),h=Math.round(w*1120/1500),T=[],F=[],i,sg=1.25*w/1500/3.74;
  for(i=0;i<2;i++){T[i]=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,T[i]);gl.texStorage2D(gl.TEXTURE_2D,i?1:12,gl.RGBA16F,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);F[i]=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,F[i]);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,T[i],0)}
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE){gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(0,0,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,F[0]);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(flat.g);gl.bindVertexArray(mark);gl.drawElements(gl.TRIANGLES,marks,gl.UNSIGNED_SHORT,0);
    gl.useProgram(soft.g);gl.uniform1i(soft.I,2);gl.bindVertexArray(null);for(i=0;i<2;i++){gl.bindFramebuffer(gl.FRAMEBUFFER,F[1-i]);gl.bindTexture(gl.TEXTURE_2D,T[i]);gl.uniform2f(soft.S,i?0:sg/w,i?sg/h:0);gl.drawArrays(gl.TRIANGLES,0,3)}
    gl.bindTexture(gl.TEXTURE_2D,T[0]);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);mapped=1}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteTexture(T[1]);gl.deleteFramebuffer(F[0]);gl.deleteFramebuffer(F[1]);gl.viewport(0,0,c.width,c.height)}
var silk=prog(`in vec3 p,n;in vec2 uv;uniform float A;out vec3 N,P;out vec2 U;void main(){N=n;P=p;U=uv;float w=3.4-p.z;gl_Position=vec4(p.x*3.4/A,p.y*3.4,w*.999,w);}`,
`in vec3 N,P;in vec2 U;uniform sampler2D S,H;uniform vec4 V,K;uniform vec4 G;uniform float T,E;out vec4 o; // V: window on the silk. K: lit, spot x, spot y, blur. G: shadow
void main(){vec3 n=normalize(N);bool back=n.z<0.;if(back)n=-n;vec2 q=(U-.5);vec2 s=q*V.z+V.xy;
  vec2 g=vec2(sin(s.y*5.+T*1.1)+.5*sin(s.x*7.-T*.8),cos(s.x*4.-T*.9))*.0035;vec2 x=(s+g);vec2 t=x*G.xy+.5;
  vec3 c=texture(S,t,K.w).rgb;c=c*c*mix(vec3(.62,.50,.56),vec3(.70),min(1.,c.g*2.));                                    // roughly linear
  vec3 l=normalize(vec3(-.45,.62,.64)),v=normalize(vec3(-P.xy,3.4-P.z)),h=normalize(l+v);float b=clamp(1.-n.z,0.,1.);
  float lit=1.+(dot(n,l)-l.z)*1.5;float al=dot(normalize(vec3(1.,0.,-n.x/max(n.z,.2))),h);
  if(back)c=vec3(.23,.004,.022)*1.1;
  c*=max(lit,.12);c+=vec3(1.,.50,.50)*(pow(max(dot(n,h),0.),40.)*.55+pow(max(1.-al*al,0.),30.)*.12)*smoothstep(.004,.12,b);
  float d=length((q-K.yz)*vec2(1.,.75)),spot=exp(-d*d*9.)*.55;c*=mix(spot*.42,1.18-.62*smoothstep(.25,.95,length(q*vec2(1.25,1.))),K.x);
  float w=texture(H,s*G.zw+.5+vec2(-.018,.034)).r;c*=1.-w*E;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)*1.12;o=vec4(sqrt(clamp(c,0.,1.)),1.);}`);
var dust=prog(CAM+'in vec3 p;in vec2 uv;uniform float T,Q,H,R;out float a;void main(){vec3 w=p+vec3(sin(T*uv.x*2.+uv.y*9.)*.12,T*.10*uv.x,cos(T+uv.y*7.)*.1);w+=normalize(vec3(p.xy,.6))*Q*(.6+uv.x)*1.6;w.y-=Q*Q*.5;gl_Position=see(w);float z=gl_Position.w,s=(.008+.012*uv.y)*H/z;float bl=abs(z-R)/z*.022*H;gl_PointSize=min(s+bl,H*.11);a=min(1.,s*s/((s+bl)*(s+bl))*2.2+.03)*(.55+.45*sin(T*3.*uv.x+uv.y*20.));if(z<.25)a=0.;}',
'in float a;uniform float O;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.72,d)*(.75+.25*smoothstep(.4,.95,d))*a*O;o=vec4(vec3(1.,.74,.36)*k,k*.25);}');
var star=prog(CAM+'in vec3 p;uniform mat3 R;uniform float H,I;void main(){gl_Position=see(R*(p/400.)+vec3(0.,0.,.03));gl_PointSize=H*I;}','uniform float I;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),k=max(0.,.012/(abs(q.x)+.012)*(1.-abs(q.y))*(1.-abs(q.y))+.0-.02)+max(0.,.012/(abs(q.y)+.012)*(1.-abs(q.x))*(1.-abs(q.x))-.02);k=k*smoothstep(1.,.2,r)*.8+exp(-r*r*26.)*.9+exp(-r*r*5.)*.12;k*=smoothstep(1.,.6,r);o=vec4(vec3(1.,.90,.70)*k,k*.4);}');
function vao(){var a=gl.createVertexArray();gl.bindVertexArray(a);return a}
function buf(i,n,d,t,norm,use){var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);if(d)gl.bufferData(gl.ARRAY_BUFFER,d,use||gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t||gl.FLOAT,!!norm,0,0);return b}
function index(d){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d,gl.STATIC_DRAW)}
var mark,marks=0,W,H,A,cl,clv,bp,bn,NX,NY,cloth=0;
function unpack(b){var h=new DataView(b),n=h.getUint32(0,true),m=h.getUint32(4,true),u=new Uint8Array(b,8),k=0;
  function get(q,delta){var r=new Int32Array(q),s=0;for(var i=0;i<q;i++){var v=u[k+i]|u[k+q+i]<<8;v=v&1?-((v+1)>>1):v>>1;r[i]=delta?s+=v:v}k+=2*q;return r}
  var x=get(n,1),y=get(n,1),z=get(n,1),a=get(n,1),b2=get(n,1),t0=get(m,1),t1=get(m),t2=get(m),P=new Float32Array(n*3),N=new Float32Array(n*3),I=new Uint16Array(m*3),i;
  for(i=0;i<n;i++){P[i*3]=x[i]/20;P[i*3+1]=y[i]/20;P[i*3+2]=z[i]/40;var p=a[i]/8191,q=b2[i]/8191;N[i*3]=p;N[i*3+1]=q;N[i*3+2]=Math.sqrt(Math.max(0,1-p*p-q*q))}
  for(i=0;i<m;i++){I[i*3]=t0[i];I[i*3+1]=t0[i]+t1[i];I[i*3+2]=t0[i]+t2[i]}
  mark=vao();buf(0,3,P);buf(1,3,N);index(I);marks=m*3}
/* silk: points that keep their distance, thrown off the window by one corner */
function weave(){NY=o.weak?34:46;NX=Math.max(20,Math.min(70,Math.round(NY*Math.min(A,1.5)*.9)));var n=NX*NY,h=cl={p:new Float32Array(n*3),q:new Float32Array(n*3),n:new Float32Array(n*3),h:new Float32Array(n*3),t:0,l:1/60};
  var uv=new Float32Array(n*2),I=new Uint16Array((NX-1)*(NY-1)*6),i=0,k=0,x,y;h.dx=2.1*A/(NX-1);h.dy=2.1/(NY-1);
  for(y=0;y<NY;y++)for(x=0;x<NX;x++,i++){h.h[i*3]=(x-(NX-1)/2)*h.dx;h.h[i*3+1]=((NY-1)/2-y)*h.dy;h.n[i*3+2]=1;uv[i*2]=(x/(NX-1)-.5)*1.05+.5;uv[i*2+1]=(y/(NY-1)-.5)*1.05+.5;if(x<NX-1&&y<NY-1){I.set([i,i+NX,i+1,i+1,i+NX,i+NX+1],k);k+=6}}
  h.p.set(h.h);h.q.set(h.h);clv=vao();bp=buf(0,3,h.p,0,0,gl.DYNAMIC_DRAW);bn=buf(1,3,h.n,0,0,gl.DYNAMIC_DRAW);buf(2,2,uv);index(I);cl.k=k}
function links(ox,oy,l,st){var p=cl.p,s=(oy*NX+ox)*3;for(var y=0;y<NY-oy;y++)for(var x=Math.max(0,-ox);x<NX-Math.max(0,ox);x++){var i=(y*NX+x)*3,j=i+s,a=p[j]-p[i],b=p[j+1]-p[i+1],e=p[j+2]-p[i+2],d=Math.sqrt(a*a+b*b+e*e)+1e-7,k=(d-l)/d*.5*(d>l?st:st*.75);p[i]+=a*k;p[i+1]+=b*k;p[i+2]+=e*k;p[j]-=a*k;p[j+1]-=b*k;p[j+2]-=e*k}}
function step(dt){var h=cl,p=h.p,q=h.q,n=h.n,m=NX*NY*3,kp=dt/h.l,d2=dt*dt,dm=kp*Math.pow(.985,dt*90);h.l=dt;h.t+=dt;var t=h.t,on=Math.min(1,t*3.2);
  for(var i=0;i<m;i+=3){var x=p[i],y=p[i+1],z=p[i+2],hx=h.h[i]/A,hy=h.h[i+1],vx=(x-q[i])*dm,vy=(y-q[i+1])*dm,vz=(z-q[i+2])*dm;
    var gr=Math.exp(-((hx+.15)*(hx+.15)*1.6+(hy+.55)*(hy+.55))*1.6),up=on*(15+6*hy+15*gr),g=6*(Math.sin(x*4.2+y*2.1+t*4)+.8*Math.sin(x*6.4-y*2.6-t*5)+.4*Math.sin(x*3+y*6+t*6)),dr=(vx*n[i]+vy*n[i+1]+vz*n[i+2])/dt*2.6;
    var ax=n[i]*(g-dr)+up*(.42+.5*A*.6),ay=n[i+1]*(g-dr)+up*1.05,az=n[i+2]*(g-dr)-z+2.6*Math.sin(x*3.4+t*6)+1.5*gr;
    q[i]=x;q[i+1]=y;q[i+2]=z;p[i]=x+vx+ax*d2;p[i+1]=y+vy+ay*d2;p[i+2]=Math.min(1.6,z+vz+az*d2)}
  var X=h.dx,Y=h.dy,G=Math.hypot(X,Y);for(var r=0;r<(o.weak?4:7);r++){links(1,0,X,1);links(0,1,Y,1);links(1,1,G,.4);links(-1,1,G,.4);links(3,0,X*3,.3);links(0,3,Y*3,.45);if(r%3==0){links(6,0,X*6,.14);links(0,8,Y*8,.3)}}
  for(var yy=0;yy<NY;yy++)for(var xx=0;xx<NX;xx++){var a=(yy*NX+xx)*3,L=xx?a-3:a,R=xx<NX-1?a+3:a,U=yy?a-NX*3:a,V=yy<NY-1?a+NX*3:a,e=p[R]-p[L],f=p[R+1]-p[L+1],s=p[R+2]-p[L+2],b=p[U]-p[V],w=p[U+1]-p[V+1],v=p[U+2]-p[V+2],A1=f*v-s*w,B1=s*b-e*v,C1=e*w-f*b,M=1/(Math.sqrt(A1*A1+B1*B1+C1*C1)+1e-9);n[a]=A1*M;n[a+1]=B1*M;n[a+2]=C1*M}
  gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,p,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,bn);gl.bufferData(gl.ARRAY_BUFFER,n,gl.DYNAMIC_DRAW)}
var ds,DN=o.weak?90:170;(function(){var P=new Float32Array(DN*3),Q=new Float32Array(DN*2),s=7;function r(){s=(s*16807)%2147483647;return s/2147483647}for(var i=0;i<DN;i++){P[i*3]=(r()-.5)*9;P[i*3+1]=(r()-.5)*6.4;P[i*3+2]=r()*5-.7;Q[i*2]=r();Q[i*2+1]=r()}ds=vao();buf(0,3,P);buf(2,2,Q)})();
var GL=[[344,366,3,1],[515,-279,3,.8],[-24,-138,46,.75],[-92,18,16,.6],[694,-430,8,.5]],sv=vao(),sb=buf(0,3,new Float32Array(3),0,0,gl.DYNAMIC_DRAW);
function tex(im,u,mip){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,mip?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,mip?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)}
var FL=2.2,ZF=6,SR=1.78,sc=o.scale||Math.max(2,Math.min(3,devicePixelRatio||1));
function fit(){var r=box.getBoundingClientRect();W=r.width;H=r.height;var a=W/H;var k=Math.min(sc,Math.sqrt((o.weak?2e6:8.5e6)/(W*H)));c.width=Math.round(W*k);c.height=Math.round(H*k);gl.viewport(0,0,c.width,c.height);ZF=(o.far||1)*Math.max(2.7*FL/1.2,3.55*FL/(1.54*a));if(a!==A){A=a;if(!cloth)weave()}}
var ez=function(x){x=x<0?0:x>1?1:x;return x*x*x*(x*(x*6-15)+10)},mx=0,my=0,tx=0,ty=0;
var GO=2.72,END=4.05,held=0,free=!o.pause,UP=o.up||0; // pause: it waits there, still alive, until told to leave
function mul(a,b){var r=[];for(var j=0;j<3;j++)for(var i=0;i<3;i++)r.push(a[i]*b[j*3]+a[3+i]*b[j*3+1]+a[6+i]*b[j*3+2]);return r}
function norm(v){var l=Math.hypot(v[0],v[1],v[2]);return[v[0]/l,v[1]/l,v[2]/l]}function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function draw(t){var T=t+held;
  // where she stands: before the whole mark, then with her eye almost on the metal, then back, then through it
  var i=ez((t-.10)/.75),u=ez((t-1.25)/1.15),k=i*(1-u),m=Math.min(Math.max((t-.35)/1.5,0),1),d=ez((t-(GO+.18))/1.05),lift=UP*(1-d);
  var near=[-.62+1.25*m,-.06-.30*m+.05*Math.sin(m*3),.92+.10*m],nat=[-.36+1.02*m,.16-.42*m,.02],far=[0,0,ZF*(1.02-.02*ez(t/2.6))-d*(ZF+.9)],fat=[0,0,far[2]-5];
  far[0]=fat[0]=.52*d;far[1]=fat[1]=-.02*d-lift*ZF/FL;
  var C=[],Q=[];for(var j=0;j<3;j++){C[j]=far[j]+(near[j]-far[j])*k;Q[j]=(d>0?fat[j]:0)+(nat[j]-(d>0?fat[j]:0))*k}
  var f=norm([Q[0]-C[0],Q[1]-C[1],Q[2]-C[2]]),ro=.30*k,x=norm(cross(f,[Math.sin(ro),Math.cos(ro),0])),y=cross(x,f),B=[x[0],x[1],x[2],y[0],y[1],y[2],-f[0],-f[1],-f[2]];
  var hold=ez((t-1.9)/.5)*(1-d),ry=-.30*(1-u)*i+.05*Math.sin(T*1.1)*u+mx*.30*hold,rx=.05*Math.sin(T*.9)*u+my*.20*hold,cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx);
  var R=mul([1,0,0,0,cx,sx,0,-sx,cx],[cy,0,-sy,0,1,0,sy,0,cy]),lit=ez((t-1.25)/1.0),room=.10+.90*ez((t-1.05)/1.1),sw=-1.35+2.9*Math.min(1,Math.max(0,(t+.05)/2.55)),ig=ez(t/.35);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  function cam(g){gl.uniform3fv(g.C,C);gl.uniformMatrix3fv(g.B,false,B);gl.uniform2f(g.F,FL/A,FL)}
  if(cloth<2){gl.depthMask(false);gl.useProgram(silk.g);var full=(ZF+1.2)/FL,z=(C[2]+1.2)/FL/full,sx2=(C[0]+(f[0]/-f[2])*(C[2]+1.2))/(2*full*A)*(1-d),sy2=-(C[1]+(f[1]/-f[2])*(C[2]+1.2))/(2*full)*(1-d);if(d>0||cloth)z=1;
    var cv=A>SR?[1,SR/A]:[A/SR,1];gl.uniform1f(silk.A,A);gl.uniform4f(silk.V,sx2,sy2,z,0);gl.uniform4f(silk.K,lit,(sw-.2)*.42,-.05,2.2*k);gl.uniform4f(silk.G,cv[0]*.96,cv[1]*.96,full*2*A/4.25,full*2/3.25);gl.uniform1f(silk.T,T);gl.uniform1f(silk.E,.62*lit*(1-d));gl.uniform1i(silk.S,0);gl.uniform1i(silk.H,1);gl.bindVertexArray(clv);gl.drawElements(gl.TRIANGLES,cl.k,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT)}
  gl.useProgram(gold.g);cam(gold);gl.uniform1i(gold.D,2);gl.uniform1f(gold.Y,mapped);gl.uniformMatrix3fv(gold.R,false,R);gl.uniform4f(gold.L,ig*(1-.55*u),sw,room,k);gl.uniform2f(gold.M,mx+T*.32,my);gl.uniform1f(gold.T,T);gl.bindVertexArray(mark);gl.drawElements(gl.TRIANGLES,marks,gl.UNSIGNED_SHORT,0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.useProgram(dust.g);cam(dust);var bu=t>GO?(t-GO):0;gl.uniform1f(dust.T,T);gl.uniform1f(dust.Q,bu);gl.uniform1f(dust.H,c.height);gl.uniform1f(dust.R,Math.hypot(C[0]-Q[0],C[1]-Q[1],k>.02?C[2]-Q[2]:C[2]));gl.uniform1f(dust.O,.9*ez((t-.15)/.8)*(1-ez((t-GO-.55)/.6)));gl.bindVertexArray(ds);gl.drawArrays(gl.POINTS,0,DN);
  gl.useProgram(star.g);cam(star);gl.uniformMatrix3fv(star.R,false,R);gl.uniform1f(star.H,c.height*Math.min(1,ZF/Math.max(.8,C[2])*.9));gl.bindVertexArray(sv);gl.disable(gl.DEPTH_TEST);
  for(j=0;j<GL.length;j++){var q=GL[j],I=q[3]*Math.pow(Math.max(0,Math.sin((T-1.55-j*.17)*(held?1.4:3.6))),6)*ez((t-1.6)/.4)*(1-ez((t-GO-.4)/.3));if(I<.02)continue;gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(q.slice(0,3)),gl.DYNAMIC_DRAW);gl.uniform1f(star.I,.24*I);gl.drawArrays(gl.POINTS,0,1)}
  gl.depthMask(true)}
var t=o.from||0,last=0,going=false,slow=0;
function advance(dt){if(!free&&t+dt>o.pause){held+=t+dt-o.pause;t=o.pause}else t+=dt;if(t>=GO&&cloth<2){cloth=1;for(var r=dt,s;r>1e-4;r-=s){s=Math.min(r,1/60);step(s)}if(cl.t>1.25)cloth=2}mx+=(tx-mx)*Math.min(1,dt*5);my+=(ty-my)*Math.min(1,dt*5);draw(t)}
function frame(now){if(!live)return;raf=requestAnimationFrame(frame);var g=last?Math.min(now-last,50):16;last=now;advance(Math.max(.004,g/1000)*(o.rate||1));
  if(g>24&&++slow===6&&sc>1.25){slow=0;sc=Math.max(1.25,sc-.5);fit();draw(t)}o.tick(t,t>=END)}
function mouse(e){if(e.pointerType==='mouse'){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1}}
function size(){fit();if(going)draw(t)}addEventListener('resize',size);
function stop(){if(!live)return;removeEventListener('resize',size);live=false;cancelAnimationFrame(raf);removeEventListener('pointermove',mouse);c.remove();var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}
function pic(u){return fetch(o.dir+u).then(function(r){if(!r.ok)throw r.status;return r.blob()}).then(function(b){return createImageBitmap(b)})}
c.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .25s';box.appendChild(c);fit();SR=A>1?16/9:1080/2340;
Promise.all([fetch(o.dir+'mark.bin'+(o.v||'')).then(function(r){if(!r.ok)throw r.status;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}),pic((A>1?'silk-wide.webp':'silk-tall.webp')+(o.v||'')),pic('shade.webp'+(o.v||''))]).then(function(a){if(!live)return;unpack(a[0]);tex(a[1],0,true);tex(a[2],1);bake();draw(t);o.ready()}).catch(function(e){if(live){console.warn(e);stop();o.fail()}});
return{stop:stop,leave:function(){free=true},go:function(){if(going||!live)return;going=true;c.style.opacity=1;addEventListener('pointermove',mouse,{passive:true});raf=requestAnimationFrame(frame)},at:function(s){c.style.transition='none';c.style.opacity=1;while(t<s-1e-6)advance(Math.min(1/60,s-t));},canvas:c}};
