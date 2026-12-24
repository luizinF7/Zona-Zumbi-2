// Vegetação: árvores com LOD e impostores, grama com vento, plantas, pedras, troncos. Dono: p2.
// Tudo é instanciado com atributos próprios: iA = x,y,z,escala · iB = rotação Y, transição de LOD, semente, neve.
const VEG=(()=>{
const DIR='assets/vegetacao/',T3=THREE,PI_=Math.PI;
const Q={ // qualidade por GFX
 gR:[20,38,50][GFX],gD:[80,170,240][GFX],near:[15,25,36][GFX],mid:[40,62,95][GFX],pl:[26,46,66][GFX],pk:[.55,1,1.25][GFX]};
let _s=4242;const rr=(a=0,b=1)=>{_s=(_s*16807)%2147483647;return a+(_s-1)/2147483646*(b-a)},rp=a=>a[rr()*a.length|0];
const V3=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z),mixN=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
// ruído suave em JS (manchas de densidade, clareiras)
const nz=(x,z)=>{const X=Math.floor(x),Z=Math.floor(z),h=(a,b)=>{let n=Math.imul(a,374761393)^Math.imul(b,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},f=t=>t*t*(3-2*t),u=f(x-X),v=f(z-Z);return mixN(mixN(h(X,Z),h(X+1,Z),u),mixN(h(X,Z+1),h(X+1,Z+1),u),v)};
const soilOf=(x,z)=>{if(window.soilAt)return soilAt(x,z);const b=biomeAt(x,z);return{grama:b.grama,musgo:0,folhas:b.floresta,neve:b.neve,lama:b.pantano,areia:b.deserto,rocha:0,cascalho:0,rachado:0}};
const wdep=(x,z)=>typeof waterDepth=='function'?waterDepth(x,z):Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r?2:0;

// ================= texturas =================
const TX={};
onLoad('vegetação',async()=>{const c=(k,f,s)=>loadTex(DIR+f,{srgb:s,repeat:k=='fol'||k=='pla'?0:1}).then(t=>{TX[k]=t});
 const J=[c('fol','folhas.webp',1),c('pla','plantas.webp',1),c('lam','laminas.jpg',1),c('cacto','casca-cacto.jpg',1),loadModel(DIR+'pedras.glb').then(g=>{TX.ped=g})];
 for(const k of ['carvalho','betula','pinheiro','cipreste','palmeira','seca']){J.push(c(k,'casca-'+k+'.jpg',1));if(GFX)J.push(c(k+'N','casca-'+k+'-n.jpg',0))}
 await Promise.all(J)});

// ================= uniformes comuns =================
const U={uT:{value:0},uWd:{value:new T3.Vector4(.86,.5,1,0)},tWn:{value:null},uPush:{value:Array.from({length:7},()=>new T3.Vector4(0,-999,0,1))},tAmb:{value:null},uEye:{value:V3()}};
const WIND=`
uniform float uT;uniform vec4 uWd;uniform sampler2D tWn;uniform vec3 uEye;
// x = rajada larga que atravessa o campo, y = agitação fina
vec2 zzWind(vec2 p){vec2 q=p*.017-uWd.xy*uT*.105;float g=texture2D(tWn,q).r,f=texture2D(tWn,p*.071-uWd.xy*uT*.21+.3).g;return vec2(smoothstep(.36,.78,g*.85+f*.15),f)*uWd.z;}
`;
const AMBV=`
uniform sampler2D tAmb;
vec3 zzAmb(vec3 n){vec3 q=n*n;vec3 x=texture2D(tAmb,vec2(n.x>0.?.5/6.:1.5/6.,.5)).rgb,y=texture2D(tAmb,vec2(n.y>0.?2.5/6.:3.5/6.,.5)).rgb,z=texture2D(tAmb,vec2(n.z>0.?4.5/6.:5.5/6.,.5)).rgb;return x*q.x+y*q.y+z*q.z;}
`;
// luz por vértice: separa lanterna/postes do sol (só o sol recebe sombra), soma translucidez e o ambiente do céu
const LAMB=()=>T3.ShaderChunk.lights_lambert_vertex.replace('#if NUM_DIR_LIGHTS > 0',`
 vIndirectFront+=(vLightFront+vLightBack*zTr)*.9;vLightFront=vec3(0.);vLightBack=vec3(0.);
#if NUM_DIR_LIGHTS > 0`)+`
 {vec3 zw=inverseTransformDirection(geometry.normal,viewMatrix);vIndirectFront+=zzAmb(zw)*.8;
 #if NUM_DIR_LIGHTS > 0
  float zb=max(0.,-dot(geometry.viewDir,directionalLights[0].direction));zb*=zb;zb*=zb;
  vLightFront+=(vLightBack*.75+directionalLights[0].color*PI*zb*1.5)*zTr*vec3(1.12,1.1,.5);
 #endif
 }
`;
const FRONT=s=>s.replace(/\( gl_FrontFacing \) \? (\w+) : \w+/g,'$1');
const patchLam=(s,vHead,vMain,fHead,fMap)=>{Object.assign(s.uniforms,U);
 s.vertexShader=(vHead+AMBV+s.vertexShader).replace('#include <beginnormal_vertex>',vMain+'\nvec3 objectNormal=zN;').replace('#include <begin_vertex>','vec3 transformed=zP;').replace('#include <lights_lambert_vertex>',LAMB);
 s.fragmentShader=fHead+s.fragmentShader.replace('#include <lightmap_fragment>',FRONT(T3.ShaderChunk.lightmap_fragment)).replace('#include <map_fragment>',fMap);
 s.fragmentShader=FRONT(s.fragmentShader)};
const keyed=(m,k)=>{m.customProgramCacheKey=()=>k;return m};
const DITH=GFX<2?'#define ZZ_LOW\n':''; // sombra bilinear simples nas folhagens
const FADEB='if(vF<.999){if(vF<.5)discard;}else if(vF>1.001){if(vF>1.5)discard;}\n',FADEL='{float zf=vF<=1.?vF:2.-vF;diffuseColor.a*=smoothstep(-.05,.62,zf);}\n';

// textura de vento ladrilhável: R rajadas largas, G agitação, B acaso
function windTex(){const N=128,d=new Uint8Array(N*N*4),h=(a,b,p,s)=>{a=((a%p)+p)%p;b=((b%p)+p)%p;let n=Math.imul(a+s*57,374761393)^Math.imul(b+s*131,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},f=t=>t*t*(3-2*t);
 const v=(x,y,p,s)=>{const X=Math.floor(x),Y=Math.floor(y),u=f(x-X),w=f(y-Y);return mixN(mixN(h(X,Y,p,s),h(X+1,Y,p,s),u),mixN(h(X,Y+1,p,s),h(X+1,Y+1,p,s),u),w)},fb=(x,y,p,s,o)=>{let r=0,a=.5,t=0;for(let i=0;i<o;i++){r+=a*v(x*p,y*p,p,s+i);t+=a;a*=.5;p*=2}return r/t};
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4;d[k]=clamp((fb(i/N,j/N,4,1,3)-.5)*1.7+.5)*255;d[k+1]=clamp((fb(i/N,j/N,8,9,3)-.5)*1.7+.5)*255;d[k+2]=h(i,j,N,77)*255;d[k+3]=255}
 const t=new T3.DataTexture(d,N,N,T3.RGBAFormat);t.wrapS=t.wrapT=T3.RepeatWrapping;t.magFilter=t.minFilter=T3.LinearFilter;t.needsUpdate=true;return t}

// cubo de ambiente 6x1: irradiância do céu (S.environment) nos seis eixos, lida por todos os vértices
let ambRT,ambM,ambS,ambC,ambE=null;
function ambUpdate(){const e=S.environment;if(!e)return;if(!ambRT){ambRT=new T3.WebGLRenderTarget(6,1,{type:T3.HalfFloatType,format:T3.RGBAFormat,minFilter:T3.NearestFilter,magFilter:T3.NearestFilter,depthBuffer:false});U.tAmb.value=ambRT.texture;
  const dec=e.encoding===T3.RGBEEncoding?'RGBEToLinear(v)':e.encoding===T3.sRGBEncoding?'sRGBToLinear(v)':'(v)';
  ambM=new T3.ShaderMaterial({uniforms:{e:{value:e}},depthTest:false,depthWrite:false,toneMapped:false,fog:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D e;varying vec2 u;
#define envMapTexelToLinear(v) ${dec}
#define ENVMAP_TYPE_CUBE_UV
${T3.ShaderChunk.cube_uv_reflection_fragment}
void main(){int i=int(u.x*6.);vec3 d=i==0?vec3(1.,.001,.001):i==1?vec3(-1.,.001,.001):i==2?vec3(.001,1.,.001):i==3?vec3(.001,-1.,.001):i==4?vec3(.001,.001,1.):vec3(.001,.001,-1.);gl_FragColor=vec4(textureCubeUV(e,d,1.).rgb*PI,1.);}`.replace('PI','3.14159')});
  ambS=new T3.Scene();ambC=new T3.OrthographicCamera(-1,1,1,-1,0,1);const m=new T3.Mesh(new T3.PlaneGeometry(2,2),ambM);m.frustumCulled=false;ambS.add(m)}
 ambM.uniforms.e.value=e;const o=R.getRenderTarget(),se=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(ambRT);R.render(ambS,ambC);R.setRenderTarget(o);R.shadowMap.autoUpdate=se}

// ================= construção de geometria =================
// atributo aW = flexão do galho, fase, tremor da folha, oclusão
class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.w=[];this.i=[]}
 v(p,n,u,v,w){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.u.push(u,v);this.w.push(w[0],w[1],w[2],w[3]);return this.p.length/3-1}
 out(){const g=new T3.BufferGeometry(),n8=new Int8Array(this.n.length/3*4);for(let i=0,j=0;i<this.n.length;i+=3,j+=4){n8[j]=this.n[i]*127;n8[j+1]=this.n[i+1]*127;n8[j+2]=this.n[i+2]*127}
  g.setAttribute('position',new T3.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T3.BufferAttribute(n8,4,true));g.setAttribute('uv',new T3.Float32BufferAttribute(this.u,2));g.setAttribute('aW',new T3.Float32BufferAttribute(this.w,4));g.setIndex(this.i);return g}}
const _t=V3(),_b=V3(),_nn=V3(),_pp=V3();
// tubo ao longo de pontos: raios por ponto, ondulação de raiz opcional
function tube(G,pts,rad,sides,o){const n=pts.length,ref=V3(1,0,0),rep=Math.max(1,Math.round(2*PI_*rad[0]/(o.tile||1.1))),T=V3(),N=V3(),B=V3();let L=o.v0||0;const base=G.p.length/3;let prev=null;
 for(let i=0;i<n;i++){T.subVectors(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)]).normalize();if(!prev){N.copy(Math.abs(T.x)>.9?_t.set(0,0,1):ref).addScaledVector(T,-T.dot(Math.abs(T.x)>.9?_t:ref)).normalize()}else N.copy(prev).addScaledVector(T,-prev.dot(T)).normalize();prev=N.clone();B.crossVectors(T,N);if(i)L+=pts[i].distanceTo(pts[i-1]);const f=i/(n-1);
  for(let k=0;k<=sides;k++){const a=k/sides*2*PI_,c=Math.cos(a),s=Math.sin(a);let r=rad[i];if(o.lobe)r*=1+o.lobe(a,pts[i].y,i);_nn.set(N.x*c+B.x*s,N.y*c+B.y*s,N.z*c+B.z*s);_pp.copy(pts[i]).addScaledVector(_nn,r);G.v(_pp,_nn,k/sides*rep,L/(o.tile||1.1),[(o.f0||0)+(o.f1||0)*f*f,o.ph||0,0,o.ao===undefined?1:o.ao])}}
 const W=sides+1;for(let i=0;i<n-1;i++)for(let k=0;k<sides;k++){const a=base+i*W+k,b=a+1,c=a+W,d=c+1;G.i.push(a,b,c,b,d,c)}
 if(o.cap){const e=G.v(pts[n-1],T,.5,L,[(o.f0||0)+(o.f1||0),o.ph||0,0,1]);for(let k=0;k<sides;k++)G.i.push(base+(n-1)*W+k,base+(n-1)*W+k+1,e)}}
// cartão com galho: base em p, cresce na direção d, plano voltado para pn
function card(G,c,cell,N,seg){const [cx,cy]=cell,u0=cx/4+.004,u1=(cx+1)/4-.004,v1=1-cy/4-.002,v0=1-(cy+1)/4+.002,w=_t.crossVectors(c.d,c.pn).normalize().clone(),h=c.s*(c.asp||1);const id=[];
 for(let j=0;j<=seg;j++){const t=j/seg;_pp.copy(c.p).addScaledVector(c.d,h*t);_pp.y-=(c.droop||0)*h*t*t;for(const s of [-1,1]){const q=_pp.clone().addScaledVector(w,s*c.s*.5*(c.wd||1)),r=N(q,c);id.push(G.v(q,r.n,s<0?u0:u1,mixN(c.fl?v1:v0,c.fl?v0:v1,t),[c.f+t*c.s*.05,c.ph,.35+t*.65,r.ao]))}}
 for(let j=0;j<seg;j++){const a=id[j*2],b=id[j*2+1],c2=id[j*2+2],d=id[j*2+3];G.i.push(a,b,c2,b,d,c2)}}
// árvore recursiva
function grow(sp,seed){_s=seed;const br=[],cards=[];
 const path=(p,d,len,n,wig,trop)=>{const P=[p.clone()],D=d.clone().normalize(),q=p.clone();for(let i=0;i<n;i++){D.x+=rr(-wig,wig);D.z+=rr(-wig,wig);D.y+=rr(-wig,wig)*.6+trop/n;D.normalize();q.addScaledVector(D,len/n);P.push(q.clone())}return{P,D}};
 const at=(P,t)=>{const f=t*(P.length-1),i=Math.min(P.length-2,f|0);return{p:P[i].clone().lerp(P[i+1],f-i),d:P[i+1].clone().sub(P[i]).normalize()}};
 const leafs=(P,ph,f,k,t0,big)=>{for(let i=0;i<k;i++){const t=k==1?.8:mixN(t0,.98,(i+rr(0,.5))/k),a=at(P,t);cards.push({p:a.p,d0:a.d,ph,f:f+t*.02,big:big||1,end:t>.8})}};
 const child=(P,t,az,ang,D0)=>{const a=at(P,t),s=V3(Math.cos(az),0,Math.sin(az)).addScaledVector(a.d,-(Math.cos(az)*a.d.x+Math.sin(az)*a.d.z)).normalize();return{p:a.p,d:a.d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(s,Math.sin(ang)).normalize()}};
 const tr=path(V3(),V3(rr(-1,1)*(sp.lean||.05),1,rr(-1,1)*(sp.lean||.05)),sp.h,sp.tn||10,sp.wig||.06,.25),rads=tr.P.map((q,i)=>sp.r*Math.pow(1-i/(tr.P.length-1),sp.tap||.8)*(1-(sp.tip||0))+sp.r*(sp.tip||.03));
 br.push({P:tr.P,r:rads,l:0,ph:0,f0:0,f1:0});
 let az=rr(0,6.28);const nb=sp.nb;for(let i=0;i<nb;i++){const u=(i+rr(0,.6))/nb,t=mixN(sp.b0,.97,u);az+=2.4+rr(-.35,.35);const L=sp.shape(u)*rr(.8,1.18);if(L<.25)continue;const c=child(tr.P,t,az,sp.ang(u)+rr(-.12,.12)),r=Math.min(sp.br*(.35+L*.13),sp.r*Math.pow(1-t,.8)*.75+.012),ph=rr(0,6.28),n=sp.bn||6,b=path(c.p,c.d,L,n,sp.bw||.16,sp.trop(u));
  br.push({P:b.P,r:b.P.map((_,k)=>r*(1-.85*k/n)),l:1,ph,f0:0,f1:L*.05});
  if(sp.spray){cards.push({spray:1,P:b.P,L,ph,u});continue}
  const m=Math.max(1,Math.round(L*sp.sn));let sd=rr()<.5?1:-1;for(let k=0;k<m;k++){const v=(k+rr(.1,.8))/m,t2=mixN(sp.s0||.25,.97,v);sd=-sd;const a2=at(b.P,t2),side=V3().crossVectors(a2.d,up).normalize().multiplyScalar(sd*rr(.6,1)).addScaledVector(up,rr(-.25,.75)).normalize(),dir=a2.d.clone().multiplyScalar(.65).addScaledVector(side,.85).normalize(),l2=L*mixN(.5,.24,v)*rr(.7,1.25);const s=path(a2.p,dir,l2,3,.22,sp.trop2||0);br.push({P:s.P,r:s.P.map((_,q)=>Math.max(.006,r*.42*(1-.8*q/3))),l:2,ph:ph+rr(-.6,.6),f0:L*.05*t2*t2,f1:l2*.05});leafs(s.P,ph,L*.05*t2,l2>.9?sp.lf:Math.max(1,sp.lf-1),.25)}
  leafs(b.P,ph,L*.04,Math.max(1,Math.round(L*.5)),.6)}
 leafs(tr.P,0,.02,sp.topL||3,.86);return{br,cards}}
const up=V3(0,1,0);
function buildTree(sp,seed){const {br,cards}=grow(sp,seed),B0=new Geo(),L0=new Geo(),B1=new Geo(),L1=new Geo(),hf=sp.flare||.8;
 const lobes=[rr(0,6),rr(0,6)],lobe=(a,y)=>{const e=Math.exp(-y/(sp.fh||.45));return e*(hf*.55+hf*.6*Math.max(0,Math.sin(a*(sp.nl||4)+lobes[0])*.6+Math.sin(a*3+lobes[1])*.4))+(sp.rib?sp.rib(a):0)+.05*Math.sin(a*2+y*1.3)};
 for(const b of br){const s=b.l==0?(sp.sd||11):b.l==1&&!sp.spray?6:3;let P=b.P,r=b.r;if(b.l==2){P=[P[0],P[1],P[3]];r=[r[0],r[1],r[3]]}if(b.l==0){P=P.slice();r=r.slice();const g=[V3(0,-.5,0)];const rg=[r[0]*1.02];// anel extra perto do chão
    const a=P[0],c=P[1];g.push(a.clone(),a.clone().lerp(c,.12),a.clone().lerp(c,.35));rg.push(r[0],r[0]*.99,r[0]*.97);P=g.concat(P.slice(1));r=rg.concat(r.slice(1))}
  if(b.l<2||!sp.noTw)tube(B0,P,r,s,{f0:b.f0,f1:b.f1,ph:b.ph,tile:sp.tile,lobe:b.l==0?lobe:0,ao:b.l==0?1:.75,cap:b.l==0&&sp.cap});
  if(b.l==0)tube(B1,[P[0],P[1],P[3],...P.slice(4).filter((_,i,a)=>i%3==2||i==a.length-1)],[r[0]*1.5,r[1]*1.35,r[3],...r.slice(4).filter((_,i,a)=>i%3==2||i==a.length-1)],5,{tile:sp.tile});else if(b.l==1&&b.r[0]>(sp.b1||.035))tube(B1,[b.P[0],b.P[b.P.length>>1],b.P[b.P.length-1]],[b.r[0],b.r[b.r.length>>1],b.r[b.r.length-1]],3,{f0:b.f0,f1:b.f1,ph:b.ph,tile:sp.tile,ao:.75})}
 if(sp.cell){// centro da copa para normais esféricas e oclusão
  const leaf=cards.filter(c=>!c.spray),c0=V3(),mn=V3(1e9,1e9,1e9),mx=V3(-1e9,-1e9,-1e9);const all=[];for(const c of cards)if(c.spray)for(const p of c.P)all.push(p);else all.push(c.p);all.forEach(p=>{mn.min(p);mx.max(p)});c0.addVectors(mn,mx).multiplyScalar(.5);const rad=V3().subVectors(mx,mn).multiplyScalar(.5).addScalar(.6),lo=mn.y;
  const con=!!sp.spray;const N=q=>{let n;if(con){const k=Math.max(0,(q.y-lo)/(mx.y-lo));n=V3(q.x,.35*Math.hypot(q.x,q.z)+.25,q.z);if(n.lengthSq()<1e-4)n.set(0,1,0);n.normalize();const rm=sp.shape(clamp((q.y/sp.h-sp.b0)/(1-sp.b0)))+.25,e=clamp(Math.hypot(q.x,q.z)/rm);return{n,ao:clamp(.42+.64*Math.pow(e,1.2))*(.8+.25*k)}}
   n=q.clone().sub(c0);n.y+=rad.y*.25;const e=clamp(Math.hypot(n.x/rad.x,n.y/rad.y,n.z/rad.z));n.x/=rad.x;n.y/=rad.y;n.z/=rad.z;n.normalize();const hh=clamp((q.y-lo)/(mx.y-lo));return{n,ao:clamp((.46+.6*Math.pow(e,1.3))*(.8+.26*hh))}};
  const mk=(G,c,sz,seg)=>{const o=N(c.p).n;c.pn=c.pn||V3(o.x*.6+rr(-.8,.8),o.y*.5+rr(-.3,.8),o.z*.6+rr(-.8,.8)).normalize();c.d=c.d||c.d0.clone().addScaledVector(o,sp.outw||.55).add(V3(rr(-.45,.45),rr(-.35,.35)+(sp.ld||0),rr(-.45,.45))).normalize();c.s0=c.s0||(sp.ls||.9)*rr(.8,1.25)*c.big;c.s=c.s0*sz;card(G,c,c.cell||(c.cell=rp(sp.cell)),(q)=>N(q),seg)};
  for(let i=0;i<leaf.length;i++){const c=leaf[i];c.droop=sp.dr||0;mk(L0,c,1,GFX&&sp.dr?2:1);if(i%(sp.l1||4)!=3)mk(L1,c,sp.l1s||1.2,1)}
  // coníferas: cada galho é uma ou duas lâminas de raminhos curvadas
  for(const c of cards)if(c.spray){const seg=2,[cx,cy]=rp(sp.cell),u0=cx/4+.004,u1=(cx+1)/4-.004,v1=1-cy/4-.002,v0=1-(cy+1)/4+.002,e=c.P[c.P.length-1],b=c.P[0],m=c.P[c.P.length>>1];const dir=e.clone().sub(b),L=dir.length()*1.12,w=V3().crossVectors(dir,up).normalize(),nn=V3().crossVectors(w,dir).normalize();
   const strip=(G,roll,sc)=>{const id=[],W=w.clone().multiplyScalar(Math.cos(roll)).addScaledVector(nn,Math.sin(roll));for(let j=0;j<=seg;j++){const t=j/seg,q0=j==0?b.clone():j==1?m.clone():e.clone().add(dir.clone().multiplyScalar(.12));for(const s of [-1,1]){const q=q0.clone().addScaledVector(W,s*L*.5*(sp.sw||.72)*sc),r=N(q);if(sp.snow&&0)r.n.y+=.3;id.push(G.v(q,r.n,s<0?u0:u1,mixN(v0,v1,t),[c.L*.05*t*t,c.ph,.15+.5*t,r.ao]))}}for(let j=0;j<seg;j++){const a=id[j*2],k=id[j*2+1],c2=id[j*2+2],d=id[j*2+3];G.i.push(a,k,c2,k,d,c2)}};
   const rl=rr(-.25,.25);strip(L0,rl+.5,1);strip(L0,rl-.5,1);if(rr()<.72)strip(L1,rl,1.35)}
  // musgo pendurado do cipreste, folhas mortas etc.
  if(sp.moss)for(const b of br)if(b.l>0&&rr()<sp.moss){const k=b.l==1?3:1;for(let i=0;i<k;i++){const p=b.P[1+(rr()*(b.P.length-1)|0)],a=rr(0,6.28),s=rr(.9,2);const c={p:p.clone().add(V3(0,.05,0)),d:V3(rr(-.05,.05),-1,rr(-.05,.05)).normalize(),pn:V3(Math.cos(a),0,Math.sin(a)),s:s*.75,asp:1.45,ph:b.ph,f:.05,fl:1};card(L0,c,[2,2],q=>N(q),2);if(rr()<.5)card(L1,c,[2,2],q=>N(q),1)}}
 }
 return{lods:[[B0.out(),L0.i.length?L0.out():null],[B1.out(),L1.i.length?L1.out():null]]}}

// ---- espécies ----
const dome=(m,k=1)=>u=>m*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u*1.12-.35)*1.35,2)))*k+.4,cone=(m,p=1)=>u=>m*Math.pow(1-u,p)+.35;
const ESP={
 carvalho0:{h:9.5,r:.34,wig:.12,lean:.08,tap:.75,b0:.26,nb:13,shape:dome(4.6),ang:u=>1.25-.75*u,br:.24,trop:u=>.25,sn:1.7,lf:4,ls:1.55,cell:[[0,0],[1,0],[0,0]],bark:'carvalho',dr:.12,flare:1.1,bw:.2},
 carvalho1:{h:12.5,r:.4,wig:.09,lean:.05,tap:.75,b0:.34,nb:15,shape:dome(4.9),ang:u=>1.2-.8*u,br:.24,trop:u=>.35,sn:1.6,lf:4,ls:1.6,cell:[[0,0],[0,0],[1,0]],bark:'carvalho',dr:.12,flare:1.1,bw:.18},
 betula0:{h:11.5,r:.15,wig:.05,lean:.06,tap:.9,b0:.3,nb:20,shape:dome(2.5),ang:u=>.95-.35*u,br:.13,trop:u=>.1,sn:2,lf:3,ls:1.2,trop2:-.7,ld:-.3,cell:[[2,0]],bark:'betula',dr:.2,flare:.45,tile:.8},
 betula1:{h:9,r:.12,wig:.07,lean:.12,tap:.9,b0:.26,nb:17,shape:dome(2.1),ang:u=>.9-.3*u,br:.13,trop:u=>.1,sn:2,lf:3,ls:1.15,trop2:-.7,ld:-.3,cell:[[2,0]],bark:'betula',dr:.2,flare:.45,tile:.8},
 bordo:{h:9,r:.24,wig:.07,lean:.05,tap:.8,b0:.25,nb:16,shape:dome(3.7),ang:u=>1.1-.65*u,br:.2,trop:u=>.35,sn:1.8,lf:4,ls:1.35,cell:[[3,0]],bark:'carvalho',dr:.1,flare:.8},
 pinheiro0:{h:17,r:.3,wig:.035,lean:.04,tap:.75,b0:.48,nb:17,shape:u=>2.9*Math.sqrt(Math.max(.06,1-Math.pow(u*1.05,2)))+.3,ang:u=>1.45-.6*u,br:.14,trop:u=>.35,sn:2.3,lf:3,ls:1.35,l1:9,l1s:1.1,cell:[[0,1]],bark:'pinheiro',flare:.7,bw:.2,b1:.05},
 pinheiro1:{h:13.5,r:.26,wig:.06,lean:.07,tap:.75,b0:.38,nb:17,shape:u=>2.8*Math.sqrt(Math.max(.06,1-Math.pow(u*1.05,2)))+.3,ang:u=>1.5-.6*u,br:.14,trop:u=>.4,sn:2.3,lf:3,ls:1.35,l1:9,l1s:1.1,cell:[[0,1]],bark:'pinheiro',flare:.7,bw:.24,b1:.05},
 abeto0:{h:14.5,r:.24,wig:.012,lean:.015,tap:1,b0:.07,nb:104,shape:cone(2.9,.9),ang:u=>1.75-.75*u,br:.045,trop:u=>.22-.3*(1-u),bn:3,bw:.05,spray:1,sw:.8,cell:[[1,1]],bark:'pinheiro',flare:.6,b1:9},
 abeto1:{h:9,r:.16,wig:.015,lean:.03,tap:1,b0:.05,nb:80,shape:cone(2.3,.85),ang:u=>1.65-.7*u,br:.045,trop:u=>.2-.25*(1-u),bn:3,bw:.06,spray:1,sw:.82,cell:[[1,1]],bark:'pinheiro',flare:.6,b1:9},
 nevado0:{h:14,r:.24,wig:.012,lean:.015,tap:1,b0:.06,nb:100,shape:cone(2.9,.92),ang:u=>1.95-.75*u,br:.045,trop:u=>.1-.3*(1-u),bn:3,bw:.05,spray:1,sw:.85,cell:[[2,1],[2,1],[2,1],[1,1]],bark:'pinheiro',flare:.6,b1:9},
 nevado1:{h:8.5,r:.16,wig:.015,lean:.03,tap:1,b0:.04,nb:78,shape:cone(2.4,.85),ang:u=>1.85-.7*u,br:.045,trop:u=>.1-.25*(1-u),bn:3,bw:.06,spray:1,sw:.88,cell:[[2,1]],bark:'pinheiro',flare:.6,b1:9},
 cipreste0:{h:14,r:.36,wig:.05,lean:.04,tap:.7,b0:.42,nb:15,shape:dome(3.3),ang:u=>1.35-.6*u,br:.17,trop:u=>.05,sn:1.7,lf:3,ls:1.4,ld:-.15,cell:[[3,1]],bark:'cipreste',dr:.2,flare:2.1,fh:.85,nl:6,sd:14,moss:.34},
 cipreste1:{h:10.5,r:.3,wig:.09,lean:.1,tap:.7,b0:.4,nb:13,shape:dome(3.1),ang:u=>1.4-.6*u,br:.17,trop:u=>.05,sn:1.7,lf:3,ls:1.35,ld:-.15,cell:[[3,1]],bark:'cipreste',dr:.2,flare:2,fh:.8,nl:6,sd:14,moss:.42},
 morta0:{h:9.5,r:.28,wig:.14,lean:.1,tap:.75,b0:.3,nb:11,shape:dome(3),ang:u=>1.15-.5*u,br:.2,trop:u=>.35,sn:1.7,lf:1,ls:1.25,outw:.8,cell:[[2,3]],bark:'seca',flare:1,bw:.32,b1:.03},
 morta1:{h:7,r:.24,wig:.18,lean:.18,tap:.6,tip:.3,b0:.35,nb:7,shape:dome(2.4),ang:u=>1.2-.4*u,br:.2,trop:u=>.3,sn:1.4,lf:1,ls:1.1,outw:.8,cell:[[2,3]],bark:'seca',flare:1,bw:.35,b1:.03,cap:1,topL:1},
 acacia:{h:5.6,r:.2,wig:.16,lean:.16,tap:.6,b0:.45,nb:11,shape:u=>3.4*(.6+.4*u),ang:u=>1.05-.1*u,br:.2,trop:u=>.05-.5*u,sn:1.9,lf:4,ls:1.15,outw:.25,ld:.15,cell:[[0,2]],bark:'seca',flare:.7,bw:.22}
};
// palmeira
function palm(seed,h){_s=seed;const B0=new Geo(),B1=new Geo(),L0=new Geo(),L1=new Geo(),P=[],r=[],lx=rr(-.16,.16),lz=rr(-.16,.16);for(let i=0;i<=9;i++){const t=i/9;P.push(V3(lx*h*t*t,h*t-(i?0:.5),lz*h*t*t));r.push(.2*(1-.38*t)+.12*Math.exp(-t*12))}tube(B0,P,r,10,{tile:.95,cap:1});tube(B1,P.filter((_,i)=>i%3==0),r.filter((_,i)=>i%3==0),5,{tile:.95});
 const top=P[9],n=26;for(let k=0;k<n;k++){const dead=k<6,az=k*2.4+rr(-.2,.2),el=dead?rr(-1.25,-.9):mixN(1.25,-.25,(k-6)/(n-7))+rr(-.12,.12),L=(dead?1.7:2.9)*rr(.88,1.1),seg=dead?3:5,W=dead?.42:.62,q=top.clone(),ph=rr(0,6),D=V3(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));
  for(const [G,sg] of [[L0,seg],[L1,2]]){const p=q.clone(),d=D.clone(),id=[],sd=V3(-Math.sin(az),0,Math.cos(az));for(let j=0;j<=sg;j++){const t=j/sg,u=V3().crossVectors(sd,d).normalize();if(u.y<0)u.negate();for(const s of [-1,0,1]){const v=p.clone().addScaledVector(sd,s*W).addScaledVector(u,s?-.2:0),nn=u.clone().addScaledVector(sd,s*.5).normalize();id.push(G.v(v,nn,.25+.004+(s+1)/2*.242,.25+.002+t*.246,[.04+t*t*.22,ph,.3+.7*t,dead?.55:.62+.38*t]))}p.addScaledVector(d,L/sg);d.y-=(dead?.25:1.35)/sg*(.5+t);d.normalize()}
   for(let j=0;j<sg;j++)for(let s=0;s<2;s++){const a=id[j*3+s],b=id[j*3+s+1],c=id[j*3+s+3],e=id[j*3+s+4];G.i.push(a,b,c,b,e,c)}}}
 return{lods:[[B0.out(),L0.out()],[B1.out(),L1.out()]]}}
// cactos: coluna com gomos, braços; e barril
function cactus(seed,h,arms){_s=seed;const G=new Geo(),G1=new Geo(),ribs=12;const col=(pts,rad)=>{const o={tile:1,cap:1,lobe:a=>.0};for(const [g,sd] of [[G,24],[G1,8]]){const b0=g.p.length/3;tube(g,pts,rad,sd,{tile:1,cap:1,lobe:sd>10?(a=>.085*Math.cos(a*ribs)-.05):0});for(let i=b0;i<g.p.length/3;i++)g.u[i*2]=(g.u[i*2]%1.0001||0)}};
 const colm=(p0,path,r)=>{const P=[],Rr=[];path.forEach((q,i)=>{P.push(V3(...q));Rr.push(r)});const n=P.length-1,e=P[n],d=e.clone().sub(P[n-1]).normalize();for(const [t,k] of [[.35,.92],[.65,.72],[.85,.42],[.93,.12]]){P.push(e.clone().addScaledVector(d,r*t*1.3));Rr.push(r*k)}col(P,Rr)};
 if(!h){const P=[],Rr=[];for(let i=0;i<=9;i++){const t=i/9;P.push(V3(0,-.12+t*.75,0));Rr.push(.42*Math.sqrt(Math.max(.01,1-Math.pow(t*2-.9,2)*.8)))}col(P,Rr)}
 else{const pts=[];for(let i=0;i<=7;i++)pts.push([Math.sin(i*.4)*.05,-.4+(h+.4)*i/7,Math.cos(i*.5)*.05]);colm(0,pts,.27);for(let k=0;k<arms;k++){const a=k*2.3+rr(-.4,.4),y=h*rr(.35,.6),L=h*rr(.25,.5),c=Math.cos(a),s=Math.sin(a),R0=rr(.62,.8);const q=[];for(const [u,v] of [[.1,0],[.38,.02],[.6,.1],[.74,.27],[.78,.5]])q.push([c*u*R0*1.3,y+v*.9,s*u*R0*1.3]);q.push([c*.79*R0*1.3,y+.5+L*.5,s*.79*R0*1.3],[c*.78*R0*1.3,y+.5+L,s*.78*R0*1.3]);colm(0,q,.17)}}
 for(const g of [G,G1])for(let i=0;i<g.u.length;i+=2)g.u[i]*=ribs/4/1; // 4 gomos por repetição da textura
 return{lods:[[G.out(),null],[G1.out(),null]]}}
// arbusto: maço de cartões
function bush(seed,cell,h,w,n,o={}){_s=seed;const L0=new Geo(),L1=new Geo();const N=q=>{const n=V3(q.x/w,(q.y-h*.25)/h,q.z/w),e=clamp(n.length());n.y+=.25;n.normalize();return{n,ao:clamp((.35+.7*e)*(.6+.5*clamp(q.y/h)))}};
 for(let i=0;i<n;i++){const a=i*2.4+rr(-.3,.3),e=mixN(o.e0||.15,1.45,Math.pow((i+.5)/n,.8)),d=V3(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)),b=rr(0,.45),c={p:V3(d.x*w*b,-.05+d.y*h*b*.8,d.z*w*b),d,pn:V3(-d.x*.5+rr(-.8,.8),d.y+rr(0,.6),-d.z*.5+rr(-.8,.8)).normalize(),s:h*rr(.62,.95),ph:rr(0,6),f:.03,droop:.12};const cl=rp(cell);card(L0,c,cl,N,GFX?2:1);if(i%2==0){const c1={...c,s:c.s*1.25,p:c.p.clone()};card(L1,c1,cl,N,1)}}
 return{lods:[[null,L0.out()],[null,L1.out()]]}}
// cogumelos em grupo
function mush(seed){_s=seed;const G=new Geo(),n=5;for(let k=0;k<n;k++){const a=rr(0,6.28),d=k?rr(.08,.24):0,x=Math.cos(a)*d,z=Math.sin(a)*d,h=rr(.07,.17),r=h*rr(.5,.75),tx=rr(-.02,.02);tube(G,[V3(x,-.03,z),V3(x+tx,h*.6,z),V3(x+tx*1.5,h,z)],[.014+h*.05,.01+h*.04,.012+h*.04],6,{tile:9,v0:0});
  const S0=[[0,1.0],[.45,.9],[.8,.62],[1,.25],[.92,.12],[.3,.2]],b=G.p.length/3;S0.forEach(([q,y],i)=>{for(let j=0;j<=9;j++){const t=j/9*6.2832,nn=i<4?V3(Math.cos(t)*q,1.1-q*.6,Math.sin(t)*q).normalize():V3(0,-1,0);G.v(V3(x+tx*1.5+Math.cos(t)*q*r,h-r*.2+y*r*.75,z+Math.sin(t)*q*r),nn,i<4?.75:.25,j/9,[0,0,0,i<4?1:.55])}});for(let i=0;i<5;i++)for(let j=0;j<9;j++){const p=b+i*10+j;G.i.push(p,p+10,p+1,p+1,p+10,p+11)}}
 return{lods:[[G.out(),null],[G.out(),null]]}}

// ================= materiais de árvore =================
const TREEV=`
attribute vec4 iA;attribute vec4 iB;attribute vec4 aW;varying float vF;varying vec3 vK;varying float vSn;
${WIND}
void zzTree(out vec3 p,out vec3 n){float c=cos(iB.x),s=sin(iB.x);p=vec3(position.x*c+position.z*s,position.y,-position.x*s+position.z*c)*iA.w;n=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c);
 vec2 w=zzWind(iA.xz+p.xz*.6),W3=uWd.xy;float hy=max(p.y,0.)*.1,ph=iB.z*37.;
 float sw=(.35+w.x)*(1.+.35*sin(uT*1.15+ph));
 p.xz+=W3*pow(hy,1.7)*.16*sw*step(.001,RIG)+vec2(sin(uT*.9+ph),cos(uT*.77+ph))*pow(hy,1.7)*.035*uWd.z*RIG;
 float b=aW.x*iA.w*RIG;p+=vec3(W3.x*sw*1.1,sin(uT*1.9+aW.y+ph)*.8,W3.y*sw*1.1)*b*(.6+1.3*w.x);p.xz+=vec2(cos(uT*2.3+aW.y*1.7),sin(uT*2.1+aW.y*2.3))*b*.55;
 float fl=aW.z*RIG*(.25+1.1*w.x);p+=(n*sin(uT*7.3+aW.y*5.+dot(position,vec3(2.1,1.7,2.6)))+vec3(0.,.6,0.)*sin(uT*5.1+dot(position.zxy,vec3(1.9,2.3,1.6))))*fl*.034;
 p+=iA.xyz;vF=iB.y;vSn=iB.w;
 float h1=fract(iB.z*13.7),h2=fract(iB.z*71.3);vK=vec3(1.)*(.82+.36*h1);vK*=mix(vec3(1.),mix(vec3(1.16,1.02,.72),vec3(.84,.98,1.02),h2),.8);vK*=aW.w;}
`;
const treeV=rig=>TREEV.replace(/RIG/g,rig);
const LODA=`\n{vec2 zq=vUv*2048.,zx=dFdx(zq),zy=dFdy(zq);float zl=max(0.,.5*log2(max(dot(zx,zx),dot(zy,zy))));diffuseColor.a*=1.+min(zl,5.)*LK;}\n`;
const EDGE='{vec3 zf=normalize(cross(dFdx(vWp),dFdy(vWp)));diffuseColor.a*=smoothstep(.04,.3,abs(dot(zf,normalize(vWp))));}\n';
const MT={};
function leafMat(map,o={}){const m=new T3.MeshLambertMaterial({map,alphaTest:.46,side:T3.DoubleSide});m.onBeforeCompile=s=>patchLam(s,'varying vec3 vWp;'+treeV(o.rig||'1.'),'vec3 zP,zN;zzTree(zP,zN);vWp=zP-uEye;float zTr='+(o.tr||'.7')+';','varying float vF;varying vec3 vK;varying float vSn;varying vec3 vWp;\n'+DITH,T3.ShaderChunk.map_fragment+LODA.replace('LK','.07')+EDGE+FADEL+'diffuseColor.rgb*=vK;'+(o.sn?'':''));return keyed(m,'zzleaf'+(o.rig||'')+(o.tr||''))}
function barkMat(map,nm,o={}){const m=new T3.MeshStandardMaterial({map,normalMap:nm||null,roughness:.93,metalness:0,envMapIntensity:.8,color:o.color?col(o.color):new T3.Color(1,1,1)});if(nm)m.normalScale.set(o.ns||1.1,o.ns||1.1);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=(treeV(o.rig||'1.')+s.vertexShader).replace('#include <beginnormal_vertex>','vec3 zP,zN;zzTree(zP,zN);vec3 objectNormal=zN;').replace('#include <begin_vertex>','vec3 transformed=zP;').replace('#include <common>','#include <common>\nvarying vec3 vWP;varying float vNy;').replace('#include <fog_vertex>','#include <fog_vertex>\nvWP=vec3(zP.xz,position.y*iA.w);vNy=zN.y;');
  s.fragmentShader='varying float vF;varying vec3 vK;varying float vSn;varying vec3 vWP;varying float vNy;uniform sampler2D tWn;\n'+DITH+s.fragmentShader.replace('#include <map_fragment>',FADEB+'#include <map_fragment>\n'+(o.flat?'':'diffuseColor.rgb*=mix(vK,vec3(dot(vK,vec3(.333))),.6);')+(o.cog?'diffuseColor.rgb=vUv.x>.5?mix(vec3(.30,.075,.03),vec3(.42,.2,.09),texture2D(tWn,vWP.xy*3.).g):vec3(.62,.52,.38);diffuseColor.rgb*=vK;':'')
   // chão encosta na casca: escurece e esverdeia perto da base
   +(o.gr===0?'':'{float zg=smoothstep(.55,0.,vWP.z)*.55*(1.-vSn);diffuseColor.rgb*=1.-zg*.6;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.75,1.05,.5),zg);}')).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float zu=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),zz=texture2D(tWn,vWP.xy*.4+vWP.z*.23).g;float sn=vSn*smoothstep(.32,.62,zu+(zz-.5)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.82,.88),sn);}')};
 return keyed(m,'zzbark'+(nm?1:0)+(o.rig||'')+(o.cog||0)+(o.gr===0?0:1)+(o.flat||0))}
function depthMat(map,rig){const m=new T3.MeshDepthMaterial({depthPacking:T3.RGBADepthPacking,map:map||null,alphaTest:map?.4:0,side:T3.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=(treeV(rig||'1.')+s.vertexShader).replace('#include <begin_vertex>','vec3 zP,zN;zzTree(zP,zN);vec3 transformed=zP;')};return keyed(m,'zzdep'+(map?1:0)+(rig||''))}

// ================= tipos e instâncias =================
const TY=[],INS=[];// TY: {n,parts:[[geo,mat],...] por LOD, rad, h, imp, far, sh}
let iN=0,iX,iY,iZ,iS,iR,iSd,iW,iT;
const addType=(n,o)=>{o.id=TY.length;o.n=n;o.cnt=0;TY.push(o);return o};
const put=(t,x,y,z,s,r,sn=0)=>{INS.push([t.id,x,y,z,s,r,rr(.001,.999),sn]);t.cnt++};
const mkInst=(cap,geo)=>{const g=new T3.InstancedBufferGeometry();g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);const a=new T3.InstancedBufferAttribute(new Float32Array(cap*4),4),b=new T3.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(T3.DynamicDrawUsage);b.setUsage(T3.DynamicDrawUsage);g.setAttribute('iA',a);g.setAttribute('iB',b);g.instanceCount=0;g.boundingSphere=new T3.Sphere(V3(),2000);return g};
class Bucket{// uma lista de instâncias desenhada com uma ou duas malhas (casca+folhas) que dividem os mesmos atributos
 constructor(cap,parts,o={}){this.cap=cap;this.n=0;this.m=[];let A=null,B=null;for(const [geo,mat,dep] of parts){if(!geo)continue;const g=mkInst(A?1:cap,geo);if(A){g.setAttribute('iA',A);g.setAttribute('iB',B)}else{A=g.attributes.iA;B=g.attributes.iB}const m=new T3.Mesh(g,mat);m.frustumCulled=false;m.matrixAutoUpdate=false;m.receiveShadow=!o.shadow;m.castShadow=!!o.shadow;if(dep)m.customDepthMaterial=dep;m.visible=false;m.name='veg';m.renderOrder=o.ro===undefined?-3:o.ro;S.add(m);this.m.push(m)}this.A=A;this.B=B;this.a=A.array;this.b=B.array}
 add(i,f){const k=this.n*4;if(this.n>=this.cap)return false;const a=this.a,b=this.b;a[k]=iX[i];a[k+1]=iY[i];a[k+2]=iZ[i];a[k+3]=iS[i];b[k]=iR[i];b[k+1]=f;b[k+2]=iSd[i];b[k+3]=iW[i];this.n++;return true}
 end(vis=true){const n=this.n;for(const m of this.m){m.visible=vis&&n>0;m.geometry.instanceCount=n}if(n){this.A.updateRange.count=n*4;this.B.updateRange.count=n*4;this.A.needsUpdate=true;this.B.needsUpdate=true}}}

// ================= impostores =================
const IMP={C:16,R:8,list:[]};let impRT;
function bakeImp(types){const AW=2048,AH=2048,cw=AW/IMP.C,ch=AH/IMP.R;impRT=new T3.WebGLRenderTarget(AW,AH,{format:T3.RGBAFormat,generateMipmaps:true,minFilter:T3.LinearMipmapLinearFilter,magFilter:T3.LinearFilter,depthBuffer:false});impRT.texture.anisotropy=2;
 const k=4,tmp=new T3.WebGLRenderTarget(cw*k,ch*k,{format:T3.RGBAFormat,generateMipmaps:true,minFilter:T3.LinearMipmapLinearFilter,magFilter:T3.LinearFilter});
 const mk=(map,al)=>new T3.ShaderMaterial({uniforms:{map:{value:map}},side:T3.DoubleSide,vertexShader:'attribute vec4 aW;varying vec2 u;varying float a;void main(){u=uv;a=aW.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D map;varying vec2 u;varying float a;void main(){vec4 t=texture2D(map,u);${al?'if(t.a<.42)discard;':''}t.rgb=pow(t.rgb,vec3(2.2))*a;gl_FragColor=vec4(sqrt(t.rgb),1.);}`});
 const cp=new T3.ShaderMaterial({uniforms:{t:{value:tmp.texture},bg:{value:V3()}},depthTest:false,depthWrite:false,blending:T3.NoBlending,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform vec3 bg;varying vec2 u;void main(){vec4 c=texture2D(t,u,1.6),d=texture2D(t,u,5.),e=texture2D(t,u,8.);vec3 k=mix(e.rgb/max(e.a,.02),d.rgb/max(d.a,.02),smoothstep(.02,.2,d.a));k=mix(k,c.rgb/max(c.a,.02),smoothstep(.02,.3,c.a));gl_FragColor=vec4(k,c.a);}'});
 const sc=new T3.Scene(),oc=new T3.OrthographicCamera(-1,1,1,-1,.1,200),s2=new T3.Scene(),q=new T3.Mesh(new T3.PlaneGeometry(2,2),cp);q.frustumCulled=false;s2.add(q);const oR=R.getRenderTarget(),cc=R.getClearColor(new T3.Color()),ca=R.getClearAlpha(),ac=R.autoClear,ae=R.shadowMap.autoUpdate,oe=R.outputEncoding,ot=R.toneMapping;R.shadowMap.autoUpdate=false;R.toneMapping=T3.NoToneMapping;R.setClearColor(0,0);R.autoClear=true;const F=IMP.C/2; // 8 vistas por árvore
 R.setRenderTarget(impRT);R.clear();
 types.forEach((t,ti)=>{const w=t.rad*1.04,h=t.h*1.02,y0=-.15;t.imp={row:ti,w,h,y0};const ms=t.parts[0].filter(p=>p[0]).map(p=>{const m=new T3.Mesh(p[0],mk(p[1].map,p[1].alphaTest>0));m.frustumCulled=false;sc.add(m);return m});oc.left=-w;oc.right=w;oc.bottom=y0;oc.top=h;oc.updateProjectionMatrix();
  for(let f=0;f<F;f++){const a=f/F*2*PI_;oc.position.set(Math.sin(a)*60,0,Math.cos(a)*60);oc.rotation.set(0,a,0);oc.updateMatrixWorld();R.setRenderTarget(tmp);R.clear();R.render(sc,oc);
   const col_=(ti%2)*F+f,row=ti>>1;impRT.viewport.set(col_*cw,row*ch,cw,ch);impRT.scissor.set(col_*cw,row*ch,cw,ch);impRT.scissorTest=true;const gm=impRT.texture.generateMipmaps;impRT.texture.generateMipmaps=ti==types.length-1&&f==F-1;R.setRenderTarget(impRT);R.autoClear=false;R.render(s2,oc);R.autoClear=true;impRT.texture.generateMipmaps=gm}
  ms.forEach(m=>{sc.remove(m);m.material.dispose()})});
 impRT.scissorTest=false;impRT.viewport.set(0,0,AW,AH);R.setRenderTarget(oR);R.setClearColor(cc,ca);R.autoClear=ac;R.shadowMap.autoUpdate=ae;R.toneMapping=ot;tmp.dispose();cp.dispose();IMP.types=types}
const IMPV=`
attribute vec4 iA;attribute vec4 iB;attribute vec4 iC;varying float vF;varying vec3 vK;varying vec4 vU2;varying float vMx;uniform vec3 uEye;
void zzImp(out vec3 p,out vec3 n){
 #ifdef SOMBRA
 vec3 d=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);float dy=0.;
 #else
 vec3 d=uEye-iA.xyz;
 #endif
 vec2 e=normalize(d.xz+1e-4);vec3 rt=vec3(e.y,0.,-e.x);
 float a=(atan(e.x,e.y)-iB.x)/6.2831853*8.,f=floor(a),fr=a-f;vMx=smoothstep(.3,.7,fr);
 float cl=step(.5,fract(iC.z*.5))*8.,rw=floor(iC.z*.5);vec2 u=position.xy;
 float f0=mod(f+16.,8.),f1=mod(f+17.,8.);vec2 cs=vec2(1./16.,1./8.),pd=vec2(.004,.004);u=mix(pd,1.-pd,u);
 vU2=vec4((cl+f0+u.x)*cs.x,(rw+u.y)*cs.y,(cl+f1+u.x)*cs.x,(rw+u.y)*cs.y);
 float x=(position.x*2.-1.)*iC.x,y=mix(iC.w,iC.y,position.y);p=(rt*x+vec3(0.,y,0.))*iA.w+iA.xyz;
 #ifdef SOMBRA
 p-=normalize(d)*iC.x*iA.w*.75;
 #endif
 n=normalize(rt*(position.x*2.-1.)*.95+vec3(0.,position.y*1.15-.25,0.)+vec3(e.x,0.,e.y)*.62);vF=iB.y;
 float h1=fract(iB.z*13.7),h2=fract(iB.z*71.3);vK=vec3(1.)*(.82+.36*h1);vK*=mix(vec3(1.),mix(vec3(1.16,1.02,.72),vec3(.84,.98,1.02),h2),.8);}
`;
const IMPF='uniform sampler2D tImp;varying float vF;varying vec3 vK;varying vec4 vU2;varying float vMx;\n'+DITH;
let impB,impS;
function impBuild(cap){const g=new T3.PlaneGeometry(1,1,2,3);g.translate(.5,.5,0);const mat=new T3.MeshLambertMaterial({alphaTest:.4,side:T3.DoubleSide});const ui={tImp:ui0};
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,ui);patchLam(s,IMPV,'vec3 zP,zN;zzImp(zP,zN);float zTr=.4;',IMPF,'vec4 zt=mix(texture2D(tImp,vU2.xy),texture2D(tImp,vU2.zw),vMx);diffuseColor.a=zt.a*1.15;diffuseColor.rgb*=zt.rgb*zt.rgb*vK;'+FADEL)};keyed(mat,'zzimp');
 const dep=new T3.MeshDepthMaterial({depthPacking:T3.RGBADepthPacking,alphaTest:.4,side:T3.DoubleSide});dep.onBeforeCompile=s=>{Object.assign(s.uniforms,ui,U);s.vertexShader='#define SOMBRA\n'+IMPV+s.vertexShader.replace('#include <begin_vertex>','vec3 zP,zN;zzImp(zP,zN);vec3 transformed=zP;');s.fragmentShader=IMPF+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a=mix(texture2D(tImp,vU2.xy),texture2D(tImp,vU2.zw),vMx).a*1.15;')};keyed(dep,'zzimpd');
 const mk=o=>{const b=new Bucket(cap,[[g,mat,o.shadow?dep:null]],o),C=new T3.InstancedBufferAttribute(new Float32Array(cap*4),4);C.setUsage(T3.DynamicDrawUsage);b.m[0].geometry.setAttribute('iC',C);b.C=C;const add=b.add.bind(b),end=b.end.bind(b);b.add=(i,f)=>{const k=b.n*4,t=TY[iT[i]].imp;if(!add(i,f))return false;C.array[k]=t.w;C.array[k+1]=t.h;C.array[k+2]=t.row;C.array[k+3]=t.y0;return true};b.end=v=>{end(v);if(b.n){C.updateRange.count=b.n*4;C.needsUpdate=true}};return b};
 impB=mk({ro:-1});impS=mk({shadow:1})}

// ================= seleção por quadro =================
const fr_=new T3.Frustum(),pm=new T3.Matrix4(),lp=V3(1e9,0,0),lq=new T3.Quaternion();
function finalize(){iN=INS.length;const F=()=>new Float32Array(iN);iX=F();iY=F();iZ=F();iS=F();iR=F();iSd=F();iW=F();iT=new Uint8Array(iN);INS.forEach((a,i)=>{iT[i]=a[0];iX[i]=a[1];iY[i]=a[2];iZ[i]=a[3];iS[i]=a[4];iR[i]=a[5];iSd[i]=a[6];iW[i]=a[7]});INS.length=0;
 for(const t of TY){if(!t.cnt)continue;t.b0=new Bucket(Math.min(t.cnt,t.cap0||90),t.parts[0]);t.b1=new Bucket(Math.min(t.cnt,t.cap1||360),t.parts[1],{ro:-2});if(t.sh)t.bs=new Bucket(Math.min(t.cnt,220),t.parts[1].map(([g,m])=>[g,m,m&&m.alphaTest>0?MT.depF:t.rig?MT.depR:MT.depB]),{shadow:1})}
 impBuild(iN)}
function select(force){const p=cam.position;if(!force&&lp.distanceToSquared(p)<.0025&&Math.abs(lq.dot(cam.quaternion))>.9999995)return;lp.copy(p);lq.copy(cam.quaternion);
 cam.updateMatrixWorld();fr_.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const P=fr_.planes;for(const t of TY)if(t.b0){t.b0.n=0;t.b1.n=0}impB.n=0;const zk=Math.max(1,65/cam.fov); // mira telescópica puxa o LOD para longe
 for(let i=0;i<iN;i++){const t=TY[iT[i]],s=iS[i],x=iX[i],z=iZ[i],r=t.cr*s+1.2,y=iY[i]+t.h*s*.5;let o=1;for(let k=0;k<5;k++){const q=P[k];if(q.normal.x*x+q.normal.y*y+q.normal.z*z+q.constant<-r){o=0;break}}if(!o)continue;
  const dx=x-p.x,dz=z-p.z,dy=y-p.y,d=Math.sqrt(dx*dx+dy*dy+dz*dz)/zk,n0=t.d0,n1=t.d1,w0=n0*.16,w1=n1*.12;
  if(d<n0-w0){if(!t.b0.add(i,1))t.b1.add(i,1)}else if(d<n0){const f=(n0-d)/w0;if(t.b0.add(i,f))t.b1.add(i,1+f);else t.b1.add(i,1)}
  else if(d<n1-w1){if(!t.b1.add(i,1)&&t.imp)impB.add(i,1)}else if(d<n1){const f=(n1-d)/w1;if(t.b1.add(i,f)&&t.imp)impB.add(i,1+f)}
  else if(t.imp)impB.add(i,1)}
 for(const t of TY)if(t.b0){t.b0.end();t.b1.end()}impB.end()}
// sombras: a malha média perto do jogador; cartazes na cascata distante. Só aparecem durante o passe de sombra.
let shC=[1e9,0,1e9],shOn=0;
function shadowSet(l){const c=l.shadow.camera,h=c.right,far=h>90,q=l.target.position;for(const t of TY)if(t.bs)for(const m of t.bs.m)m.visible=!far&&t.bs.n>0;
 if(far){impS.n=0;const r2=(h*1.45)**2;for(let i=0;i<iN;i++){if(!TY[iT[i]].imp)continue;const dx=iX[i]-q.x,dz=iZ[i]-q.z;if(dx*dx+dz*dz<r2)impS.add(i,1)}impS.end(true)}
 else{impS.m[0].visible=false;const k=h*1.3+6;if(Math.hypot(q.x-shC[0],q.z-shC[2])>2.5||Math.abs(shC[1]-h)>.1){shC=[q.x,h,q.z];for(const t of TY)if(t.bs)t.bs.n=0;for(let i=0;i<iN;i++){const t=TY[iT[i]];if(!t.bs)continue;const dx=iX[i]-q.x,dz=iZ[i]-q.z;if(dx*dx+dz*dz<k*k)t.bs.add(i,1)}for(const t of TY)if(t.bs)t.bs.end(true)}}}
function hookShadows(){const L=[];S.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)L.push(o)});for(const l of L){const f=l.shadow.updateMatrices;l.shadow.updateMatrices=function(a,b){if(shOn)shadowSet(l);return f.call(this,a,b)}}
 const o=R.shadowMap.render;R.shadowMap.render=function(a,s,c){if(s!==S)return o.call(this,a,s,c);shOn=1;o.call(this,a,s,c);shOn=0;for(const t of TY)if(t.bs)for(const m of t.bs.m)m.visible=false;impS.m[0].visible=false}}
// ================= plantas de cartão (samambaia, junco, flores...) =================
const PLV=`
attribute vec4 iA;attribute vec4 iB;attribute vec4 aW;varying vec3 vK;uniform vec4 uPush[7];uniform vec2 uPR;
${WIND}
void zzPl(out vec3 p,out vec3 n){float c=cos(iB.x),s=sin(iB.x);float d=distance(iA.xz,uEye.xz),k=smoothstep(uPR.x*iB.y,uPR.x*iB.y*.8,d)*smoothstep(.15,.7,d);
 p=vec3(position.x*c+position.z*s,position.y,-position.x*s+position.z*c)*iA.w*k;n=normalize(vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c));
 vec2 w=zzWind(iA.xz);float h=aW.x,ph=iB.z*41.+aW.y;vec2 b=uWd.xy*(.08+.5*w.x)+vec2(sin(uT*2.6+ph),cos(uT*2.2+ph))*(.03+.06*w.x);
 for(int i=0;i<7;i++){vec2 q=iA.xz-uPush[i].xz;float l=length(q),r=uPush[i].w+.35;if(l<r&&abs(uPush[i].y-iA.y)<1.6)b+=q/max(l,.05)*(1.-l/r)*1.1;}
 float L=length(b);if(L>.95)b*=.95/L;p.xz+=b*h*h*iA.w*k*aW.z;p.y-=dot(b,b)*h*h*.45*iA.w*k*aW.z;p+=iA.xyz;
 float h1=fract(iB.z*13.7),h2=fract(iB.z*71.3);vK=vec3(.8+.36*h1)*mix(vec3(1.),mix(vec3(1.14,1.02,.76),vec3(.86,.98,1.),h2),.7)*aW.w*mix(.55,1.,smoothstep(0.,.5,h));vK=mix(vK,vec3(1.7,1.95,2.6),iB.w*.75*smoothstep(.1,1.,h));}
`;
const uPR={value:new T3.Vector2(Q.pl,0)};
// região do atlas em px (x,y,w,h) de 1024
function cardClump(rg,n,w,h,sp,o={}){const G=new Geo(),[x,y,cw,ch]=rg,e=3,u0=(x+e)/1024,u1=(x+cw-e)/1024,v1=1-(y+e)/1024,v0=1-(y+ch-1)/1024;for(let k=0;k<n;k++){const a=k/n*PI_+.3+rr(-.25,.25),ca=Math.cos(a),sa=Math.sin(a),off=rr(-1,1)*(sp||.1),ox=-sa*off,oz=ca*off,tl=rr(-.12,.12),fl=rr()<.5,hh=h*rr(.86,1.1),id=[];
  for(let j=0;j<=2;j++){const t=j/2;for(const s of [-1,1]){const q=V3(ox+ca*s*w/2-sa*tl*t*hh,-.07+hh*t,oz+sa*s*w/2+ca*tl*t*hh),nn=V3(ca*s*.35-sa*.12,1,sa*s*.35+ca*.12).normalize();id.push(G.v(q,nn,(s<0)!=fl?u0:u1,mixN(v0,v1,t),[t,k*1.3,o.st===undefined?h:o.st*h,1]))}}for(let j=0;j<2;j++){const i=j*2;G.i.push(id[i],id[i+1],id[i+2],id[i+1],id[i+3],id[i+2])}}return G.out()}
function fernG(){const G=new Geo(),n=GFX?13:8;for(let k=0;k<n;k++){const a=k*2.4,L=rr(.7,1.05),el=mixN(1.3,.55,k/n)+rr(-.1,.1),c=k%2,u0=(c*128+3)/1024,u1=(c*128+125)/1024,W=.092,seg=3,sd=V3(-Math.sin(a),0,Math.cos(a)),p=V3(0,-.02,0),d=V3(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)),id=[];for(let j=0;j<=seg;j++){const t=j/seg,u=V3().crossVectors(sd,d).normalize();if(u.y<0)u.negate();for(const s of [-1,1]){const nn=u.clone().multiplyScalar(.5).add(V3(0,.6,0)).addScaledVector(sd,s*.25).normalize();id.push(G.v(p.clone().addScaledVector(sd,s*W*(1-t*.15)),nn,s<0?u0:u1,1-(512-t*509)/1024,[Math.min(1,t*.9),k,.35,.5+.5*t]))}p.addScaledVector(d,L*.8/seg);d.y-=1.9/seg*(.25+t);d.normalize()}for(let j=0;j<seg;j++){const i=j*2;G.i.push(id[i],id[i+1],id[i+2],id[i+1],id[i+3],id[i+2])}}return G.out()}
const PL=[],PC=18,PN=Math.ceil(2*(H+30)/PC);let plMat;
const addPl=(n,geo,md=1)=>{const p={n,geo,md,it:[],cells:null};PL.push(p);return p};
const putPl=(p,x,z,s,sn=0)=>{p.it.push([x,heightAt(x,z),z,s,rr(0,6.28),p.md,rr(.001,.999),sn])};
function plBuild(){plMat=new T3.MeshLambertMaterial({map:TX.pla,alphaTest:.45,side:T3.DoubleSide});plMat.onBeforeCompile=s=>{s.uniforms.uPR=uPR;patchLam(s,PLV,'vec3 zP,zN;zzPl(zP,zN);float zTr=.75;',DITH+'varying vec3 vK;\n',T3.ShaderChunk.map_fragment+LODA.replace('2048.','1024.').replace('LK','.13')+'diffuseColor.rgb*=vK;')};keyed(plMat,'zzpl');
 for(const p of PL){if(!p.it.length)continue;const ci=a=>Math.floor((a[2]+H+30)/PC)*PN+Math.floor((a[0]+H+30)/PC);p.it.sort((a,b)=>ci(a)-ci(b));const n=p.it.length,A=new Float32Array(n*4),B=new Float32Array(n*4);p.cells=new Map();p.it.forEach((a,i)=>{A.set([a[0],a[1],a[2],a[3]],i*4);B.set([a[4],a[5],a[6],a[7]],i*4);const c=ci(a);let q=p.cells.get(c);if(!q)p.cells.set(c,q={s:i,n:0});q.n++});for(const q of p.cells.values()){q.A=A.subarray(q.s*4,(q.s+q.n)*4);q.B=B.subarray(q.s*4,(q.s+q.n)*4)}
  p.it=null;p.cap=Math.min(n,2600);p.b=new Bucket(p.cap,[[p.geo,plMat]])}}
const plp=V3(1e9,0,0),plq=new T3.Quaternion(),_sph=new T3.Sphere();
function plSelect(){const p=cam.position;if(plp.distanceToSquared(p)<.09&&Math.abs(plq.dot(cam.quaternion))>.99999)return;plp.copy(p);plq.copy(cam.quaternion);const R0=Q.pl,c0=Math.floor((p.x-R0+H+30)/PC),c1=Math.floor((p.x+R0+H+30)/PC),d0=Math.floor((p.z-R0+H+30)/PC),d1=Math.floor((p.z+R0+H+30)/PC),up=p.y-heightAt(p.x,p.z);
 for(const q of PL)if(q.b)q.b.n=0;if(up<R0*1.4)for(let j=Math.max(0,d0);j<=Math.min(PN-1,d1);j++)for(let i=Math.max(0,c0);i<=Math.min(PN-1,c1);i++){const x=(i+.5)*PC-H-30,z=(j+.5)*PC-H-30;_sph.center.set(x,heightAt(x,z)+.8,z);_sph.radius=PC*.72+2.5;if(!fr_.intersectsSphere(_sph))continue;const dn=Math.hypot(Math.max(0,Math.abs(x-p.x)-PC/2),Math.max(0,Math.abs(z-p.z)-PC/2));
  for(const q of PL){if(!q.b||dn>R0*q.md)continue;const c=q.cells.get(j*PN+i);if(!c||q.b.n+c.n>q.cap)continue;q.b.a.set(c.A,q.b.n*4);q.b.b.set(c.B,q.b.n*4);q.b.n+=c.n}}
 for(const q of PL)if(q.b)q.b.end()}

// ================= grama de lâminas =================
const GH=290,GN=GFX?1160:580,GC=290; // máscara: 0,5 m por texel; cores: 2 m
const TILE=4;let gT=[],gMax,gMN;
const half=v=>{const f=half.f||(half.f=new Float32Array(1)),u=half.u||(half.u=new Uint32Array(f.buffer));f[0]=v;const x=u[0],s=(x>>16)&0x8000,e=((x>>23)&255)-112,m=(x>>13)&1023;return e<=0?s:s|(e<<10)|m};
// cores lineares por solo: base (perto do chão) e ponta
const GCOL={grama:[[.030,.040,.012],[.125,.178,.040]],musgo:[[.036,.042,.015],[.112,.160,.040]],folhas:[[.030,.028,.013],[.085,.128,.034]],neve:[[.22,.22,.2],[.60,.60,.55]],lama:[[.026,.026,.013],[.125,.142,.050]],areia:[[.20,.135,.065],[.50,.375,.18]],rocha:[[.09,.07,.045],[.30,.24,.12]],cascalho:[[.055,.050,.03],[.18,.175,.075]],rachado:[[.17,.115,.06],[.44,.32,.16]]};
//            densidade, altura(m)
const GDEN={grama:[1,.40],musgo:[.6,.27],folhas:[.5,.3],neve:[.16,.34],lama:[.3,.5],areia:[.045,.42],rocha:[.03,.25],cascalho:[.12,.3],rachado:[.05,.32]};
function gMask(){const N=GN,st=2*GH/N,D=new Uint8Array(N*N*4),K=Object.keys(GDEN),lot=new Float32Array(N*N).fill(9);
 // distância às construções
 for(const o of LOTS){const w=(Math.abs(Math.sin(o.r))>.5?o.d:o.w),d=(Math.abs(Math.sin(o.r))>.5?o.w:o.d);for(let j=Math.max(0,(o.z-d-3+GH)/st|0);j<=Math.min(N-1,(o.z+d+3+GH)/st);j++)for(let i=Math.max(0,(o.x-w-3+GH)/st|0);i<=Math.min(N-1,(o.x+w+3+GH)/st);i++){const x=(i+.5)*st-GH,z=(j+.5)*st-GH,a=Math.max(Math.abs(x-o.x)-w,Math.abs(z-o.z)-d),k=j*N+i;if(a<lot[k])lot[k]=a}}
 // distância às estradas só perto delas (barato)
 const rd=new Float32Array(N*N).fill(9);for(const r of ROADS)for(let q=1;q<r.p.length;q++){const a=r.p[q-1],c=r.p[q],vx=c[0]-a[0],vz=c[1]-a[1],L2=vx*vx+vz*vz,m=r.w+4;const x0=Math.min(a[0],c[0])-m,x1=Math.max(a[0],c[0])+m,z0=Math.min(a[1],c[1])-m,z1=Math.max(a[1],c[1])+m;for(let j=Math.max(0,(z0+GH)/st|0);j<=Math.min(N-1,(z1+GH)/st);j++)for(let i=Math.max(0,(x0+GH)/st|0);i<=Math.min(N-1,(x1+GH)/st);i++){const x=(i+.5)*st-GH,z=(j+.5)*st-GH;let t=((x-a[0])*vx+(z-a[1])*vz)/L2;t=t<0?0:t>1?1:t;let d=Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t);const k=j*N+i;d=r.t=='terra'&&d<.55?.25:d-r.w;if(d<rd[k])rd[k]=d}}
 const cN=GC,cB=new Uint8Array(cN*cN*4),cT=new Uint8Array(cN*cN*4),cs=2*GH/cN,enc=v=>clamp(Math.sqrt(Math.max(0,v)))*255+.5;
 const sG=[];// solo em grade de 2 m, interpolado para a máscara
 for(let j=0;j<=cN;j++)for(let i=0;i<=cN;i++){const x=Math.max(-GH+3,Math.min(GH-3,i*cs-GH)),z=Math.max(-GH+3,Math.min(GH-3,j*cs-GH)),s=soilOf(x,z);let d=0,h=0,w=0;for(const k of K){const v=s[k]||0;d+=v*GDEN[k][0];h+=v*GDEN[k][0]*GDEN[k][1];w+=v*GDEN[k][0]}sG.push([d,w?h/w:.3,s.neve||0,wdep(x,z)]);
  if(i<cN&&j<cN){const b=biomeAt(x,z),n1=nz(x/19,z/19),n2=nz(x/6+40,z/6),q=(j*cN+i)*4;for(let c=0;c<3;c++){let B=0,T=0;for(const k of K){B+=(s[k]||0)*GCOL[k][0][c];T+=(s[k]||0)*GCOL[k][1][c]}const dry=clamp((n1-.45)*1.5)*.75*(1-b.floresta*.6)*(1-(s.neve||0)),Dr=[.27,.225,.085][c];T=mixN(T,Dr,dry*.5+.12*b.pantano);T*=.82+.36*n2;cB[q+c]=enc(B);cT[q+c]=enc(T)}cB[q+3]=cT[q+3]=255}}
 gMN=Math.ceil(2*GH/TILE);gMax=new Float32Array(gMN*gMN);const W1=cN+1;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)*st-GH,z=(j+.5)*st-GH,k=j*N+i,a=(x+GH)/cs,b=(z+GH)/cs,I=a|0,J=b|0,u=a-I,v=b-J,s00=sG[J*W1+I],s10=sG[J*W1+I+1],s01=sG[(J+1)*W1+I],s11=sG[(J+1)*W1+I+1],L=c=>mixN(mixN(s00[c],s10[c],u),mixN(s01[c],s11[c],u),v);
  const n1=nz(x/7.3,z/7.3),n2=nz(x/1.9+9,z/1.9),n3=nz(x/24,z/24+7);let d=L(0)*(.55+.75*n1)*(.72+.5*n2),h=L(1)*(.55+.55*n3+.45*n1);
  const r=rd[k]+(n2-.5)*.5;d*=sstep(-.05,.5,r);h*=.62+.38*sstep(.1,1.8,r);const l=lot[k];d*=sstep(.3,.55,l);if(l<1.5){h*=1.18}const w=L(3);if(w>.02){d*=sstep(.55,.12,w)}if(Math.max(Math.abs(x),Math.abs(z))>GH-6)d=0;
  D[k*4]=clamp(d)*255;D[k*4+1]=clamp(h/1.2)*255;D[k*4+2]=clamp(L(2))*255;D[k*4+3]=255;const t=((z+GH)/TILE|0)*gMN+((x+GH)/TILE|0);if(d>gMax[t])gMax[t]=d}
 const tx=(d,n)=>{const t=new T3.DataTexture(d,n,n,T3.RGBAFormat);t.magFilter=t.minFilter=T3.LinearFilter;t.needsUpdate=true;return t};
 const HN=581,hd=new Uint16Array(HN*HN);for(let j=0;j<HN;j++)for(let i=0;i<HN;i++)hd[j*HN+i]=half(heightAt(i-GH,j-GH));const ht=new T3.DataTexture(hd,HN,HN,T3.RedFormat,T3.HalfFloatType);ht.magFilter=ht.minFilter=T3.LinearFilter;ht.needsUpdate=true;
 return{tM:{value:tx(D,N)},tB:{value:tx(cB,cN)},tT:{value:tx(cT,cN)},tH:{value:ht}}}
// geometria de um ladrilho: lâminas em ordem de prioridade; quem tem prioridade baixa some primeiro com a distância
function gTile(count,seg,seed){_s=seed;const vn=seg==1?3:seg==2?5:7,n=count,P=new Float32Array(n*vn*3),A=new Float32Array(n*vn*4),L=new Float32Array(n*vn*3),ix=[];const cl=[];const K=Math.max(6,Math.round(gCount/9));for(let i=0;i<K;i++)cl.push([rr(0,TILE),rr(0,TILE),rr(.05,.17),rr(.75,1.25),rr()]);
 for(let b=0;b<n;b++){const c=cl[rr()*K|0],a=rr(0,6.2832),q=Math.sqrt(rr()),x=c[0]+Math.cos(a)*q*c[2],z=c[1]+Math.sin(a)*q*c[2],rk=(b+.5)/gCount,rn=rr(),lean=(.12+.5*q)*rr(.5,1.3),hs=c[3]*rr(.62,1.2)*(rr()<.06?1.45:1);for(let k=0;k<vn;k++){const t=k==vn-1?1:(k>>1)/seg*(seg==3?.94:1),s=k==vn-1?0:(k&1?1:-1),i=b*vn+k;P[i*3]=s;P[i*3+1]=t;P[i*3+2]=(b*7+((c[4]*8)|0))&7;A[i*4]=x;A[i*4+1]=z;A[i*4+2]=rk;A[i*4+3]=rn;L[i*3]=Math.cos(a)*lean;L[i*3+1]=Math.sin(a)*lean;L[i*3+2]=hs}
  const o=b*vn;for(let k=0;k<seg-1;k++)ix.push(o+k*2,o+k*2+1,o+k*2+2,o+k*2+1,o+k*2+3,o+k*2+2);ix.push(o+vn-3,o+vn-2,o+vn-1)}
 const g=new T3.InstancedBufferGeometry();g.setAttribute('position',new T3.BufferAttribute(P,3));g.setAttribute('aB',new T3.BufferAttribute(A,4));g.setAttribute('aL',new T3.BufferAttribute(L,3));g.setIndex(n*vn>65535?new T3.BufferAttribute(new Uint32Array(ix),1):new T3.BufferAttribute(new Uint16Array(ix),1));return g}
const gCount=Math.round(Q.gD*TILE*TILE);
const GRV=`
attribute vec4 aB;attribute vec3 aL;attribute vec2 iT;uniform sampler2D tM,tB,tT,tH;uniform float uGR;uniform vec4 uPush[7];varying vec3 vG;varying vec2 vGu;
${WIND}
void zzGrass(out vec3 p,out vec3 n,out float tr){vec2 l=aB.xy;float q=mod(iT.x*3.+iT.y*5.,8.);if(q>=4.)l.x=${TILE}.-l.x;float m=mod(q,4.);if(m>=2.)l=l.yx;if(mod(m,2.)>=1.)l.y=${TILE}.-l.y;
 vec2 x=iT*${TILE}.-${GH}.+l;float d=distance(x,uEye.xz);vec2 uv=(x+${GH}.)/${2*GH}.;vec4 M=texture2D(tM,uv);
 float g=uGR*.18,f=d<g?1.:mix(1.,.10,smoothstep(0.,1.,pow((d-g)/(uGR-g),.55)));
 float k=smoothstep(0.,.14,M.r*f*1.08-aB.z)*smoothstep(uGR,uGR*.78,d)*smoothstep(.12,.55,d);
 float t=position.y;if(k<=.004){p=vec3(0.,-999.,0.);n=vec3(0.,1.,0.);vG=vec3(0.);vGu=vec2(0.);tr=0.;return;}
 float h=M.g*1.2*aL.z*k,rn=aB.w,ag=rn*6.2831853+aL.x*3.;vec2 wd=zzWind(x),lean=aL.xy;
 float fl=sin(uT*(3.1+rn*2.4)+rn*40.+dot(x,uWd.xy)*1.6);vec2 b=lean*(1.-.35*wd.x)+uWd.xy*(.10+.95*wd.x)*(.8+.4*rn)+(uWd.xy*fl+vec2(-uWd.y,uWd.x)*cos(uT*2.7+rn*31.))*(.035+.10*wd.y)*uWd.z;
 #ifdef PERTO
 for(int i=0;i<7;i++){vec2 v=x-uPush[i].xz;float e=length(v),r=uPush[i].w;if(e<r&&abs(uPush[i].y-texture2D(tH,(x+290.5)/581.).r)<1.5){float a=1.-e/r;b+=v/max(e,.04)*a*1.9;h*=1.-.45*a;}}
 #endif
 float B=length(b);if(B>1.15){b*=1.15/B;B=1.15;}
 float gy=texture2D(tH,(x+290.5)/581.).r;
 float bt=t*t;p=vec3(x.x,gy-.02,x.y)+vec3(b.x*bt*h,h*t*(1.-.38*min(1.,B*B)*t),b.y*bt*h);
 vec3 T=normalize(vec3(b.x*2.*t,1.-.76*min(1.,B*B)*t,b.y*2.*t)),sd=vec3(cos(ag),0.,sin(ag));vec3 tc=normalize(uEye-p);
 // perto a lâmina tem direção própria; longe vira para a câmera para não serrilhar
 vec3 cs=normalize(cross(vec3(0.,1.,0.),tc));sd=normalize(mix(sd,cs*sign(dot(cs,sd)+1e-4),smoothstep(3.,14.,d)*.85));
 float w=max(.0052*(.75+.5*rn)*(1.+.5*(1.-f)),d*${[.0014,.00105,.0008][GFX]})*(1.-pow(t,1.6)*.9);p+=sd*position.x*w*min(1.,k*2.);
 vec3 bn=normalize(cross(sd,T));bn*=sign(bn.y+1e-4);n=normalize(vec3(0.,1.,0.)*.95+bn*.55+sd*position.x*.28+vec3(uWd.x,0.,uWd.y)*wd.x*.25*t);
 vec3 cb=texture2D(tB,uv).rgb,ct=texture2D(tT,uv).rgb;cb*=cb;ct*=ct;float h2=fract(rn*57.3);ct*=.78+.44*rn;ct=mix(ct,ct*vec3(1.75,1.28,.72),step(.88,h2)*.8);ct=mix(ct,ct*vec3(.8,1.,.8),step(h2,.3)*.6);
 vG=mix(cb,ct,smoothstep(0.,.85,t))*(1.+.22*wd.x*t);vG=mix(vG,vec3(.78,.83,.9),M.b*smoothstep(.45,1.,t+rn*.25-.1)*.9);tr=.75*smoothstep(.1,.8,t);
 vGu=vec2((position.z+.5+position.x*.42)/8.,t);}
`;
let gMat=[],gMs=[],gTex;
function grassBuild(){gTex=gMask();const fr=[1,.55,.28,.12];const cnt=fr.map(v=>Math.max(8,Math.round(gCount*v))),geos=[gTile(gCount,GFX>1?3:2,911),gTile(gCount,1,911)],tri=[GFX>1?5:3,1];const ug={uGR:{value:Q.gR}};
 for(let i=0;i<2;i++){const m=new T3.MeshLambertMaterial({side:T3.DoubleSide});if(i==0)m.defines={...(m.defines||{}),PERTO:1};m.onBeforeCompile=s=>{Object.assign(s.uniforms,gTex,ug,{tLam:{value:TX.lam}});patchLam(s,GRV,'vec3 zP,zN;float zTr;zzGrass(zP,zN,zTr);',DITH+'uniform sampler2D tLam;varying vec3 vG;varying vec2 vGu;\n','vec3 lm=texture2D(tLam,vGu).rgb;lm*=lm;diffuseColor.rgb*=vG*mix(vec3(1.),lm*2.35,.8);')};keyed(m,'zzgrass'+(i?0:1));gMat.push(m);
  for(let c=0;c<4;c++){const b=geos[i],g=new T3.InstancedBufferGeometry();for(const k of ['position','aB','aL'])g.setAttribute(k,b.attributes[k]);g.setIndex(b.index);g.setDrawRange(0,cnt[c]*tri[i]*3);const t=new T3.InstancedBufferAttribute(new Float32Array(800),2);t.setUsage(T3.DynamicDrawUsage);g.setAttribute('iT',t);g.instanceCount=0;g.boundingSphere=new T3.Sphere(V3(),2000);const o=new T3.Mesh(g,m);o.frustumCulled=false;o.matrixAutoUpdate=false;o.receiveShadow=true;o.name='grama';o.renderOrder=-5;S.add(o);gMs.push({o,g,t,a:t.array,n:0,f:fr[c]})}}
 // limite de cada nível: a densidade no ponto mais próximo do ladrilho tem que caber na contagem
 const f=d=>{const g=Q.gR*.18;return d<g?1:mixN(1,.10,sstep(0,1,Math.pow((d-g)/(Q.gR-g),.55)))};gF=f}
let gF;const gp=V3(1e9,0,0),gq=new T3.Quaternion();
function gSelect(){const p=cam.position;if(gp.distanceToSquared(p)<.04&&Math.abs(gq.dot(cam.quaternion))>.99999)return;gp.copy(p);gq.copy(cam.quaternion);for(const l of gMs)l.n=0;const up=p.y-heightAt(p.x,p.z);
 if(up<Q.gR*.9){const R0=Q.gR,h=TILE/2,i0=Math.max(0,Math.floor((p.x-R0+GH)/TILE)),i1=Math.min(gMN-1,Math.floor((p.x+R0+GH)/TILE)),j0=Math.max(0,Math.floor((p.z-R0+GH)/TILE)),j1=Math.min(gMN-1,Math.floor((p.z+R0+GH)/TILE));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(gMax[j*gMN+i]<.012)continue;const x=i*TILE-GH+h,z=j*TILE-GH+h,d=Math.hypot(Math.max(0,Math.abs(x-p.x)-h),Math.max(0,Math.abs(z-p.z)-h));if(d>R0)continue;_sph.center.set(x,heightAt(x,z)+.4,z);_sph.radius=3.6;if(!fr_.intersectsSphere(_sph))continue;const nd=gMax[j*gMN+i]*gF(d)*1.09,q=d<Q.gR*.36?0:4,l=gMs[q+(nd>.55?0:nd>.28?1:nd>.12?2:3)];if(l.n<400){l.a[l.n*2]=i;l.a[l.n*2+1]=j;l.n++}}}
 for(const l of gMs){l.o.visible=l.n>0;l.g.instanceCount=l.n;if(l.n){l.t.updateRange.count=l.n*2;l.t.needsUpdate=true}}}

// ================= plantio =================
const hidM=new T3.MeshBasicMaterial(),cylG=new T3.CylinderGeometry(.82,1,1,7),sphG=new T3.SphereGeometry(1,7,5),boxG=new T3.BoxGeometry(1,1,1),hidG=new T3.Group();hidG.visible=false;hidG.name='veg-col';
const hidden=(g,x,y,z,sx,sy,sz,ry=0)=>{const m=new T3.Mesh(g,hidM);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=ry;m.updateMatrix();m.matrixAutoUpdate=false;m.matrixWorld.copy(m.matrix);m.visible=false;hidG.add(m);solid.push(m)};
const slope=(x,z)=>Math.hypot(heightAt(x+1,z)-heightAt(x-1,z),heightAt(x,z+1)-heightAt(x,z-1))/2;
const sg=new Map(),SG=6;// espaçamento
const near=(x,z,d)=>{const r=Math.ceil(d/SG),a=Math.floor(x/SG),b=Math.floor(z/SG);for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const q=sg.get((a+i)*999+b+j);if(q)for(const o of q){const m=Math.max(d,0)+0;if((o[0]-x)**2+(o[1]-z)**2<m*m)return true}}return false};
const mark=(x,z)=>{const k=Math.floor(x/SG)*999+Math.floor(z/SG);let q=sg.get(k);q||sg.set(k,q=[]);q.push([x,z])};
const veh=(x,z,m)=>(window.VEIC_POS||[]).some(v=>Math.hypot((v.x||0)-x,(v.z||0)-z)<(v.r||3)+m);
const okp=(x,z,m)=>freeAt(x,z,m)&&!veh(x,z,m);
function plantTree(k,x,z,s,sn=0,col=1){const t=T_[k],y=heightAt(x,z),sl=slope(x,z);put(t,x,y-.06-Math.min(.35,sl*t.tr*s*1.2),z,s,rr(0,6.28),sn);mark(x,z);if(col){const r=t.tr*s;hidden(cylG,x,y+t.h*s*.3,z,r*1.05,t.h*s*.62,r*1.05);obs.push({x,z,w:r+.06,d:r+.06})}}
const T_={};
function species(){MT.leaf=leafMat(TX.fol);MT.depF=depthMat(TX.fol);MT.depB=depthMat();MT.depR=depthMat(null,'0.');const bk={};const bark=k=>bk[k]||(bk[k]=barkMat(TX[k],TX[k+'N']));
 const tree=(n,g,mb,o)=>{const p=g.lods.map(l=>[[l[0],mb],[l[1],MT.leaf]].filter(q=>q[0]));let r=0,h=0;for(const [q] of p[0]){const a=q.attributes.position.array;for(let i=0;i<a.length;i+=3){r=Math.max(r,Math.hypot(a[i],a[i+2]));h=Math.max(h,a[i+1])}}T_[n]=addType(n,{parts:p,rad:r,h,cr:Math.hypot(r,h/2),d0:Q.near,d1:Q.mid,sh:1,...o})};
 let sd=77;for(const n in ESP){const e=ESP[n];tree(n,buildTree(e,sd+=131),bark(e.bark),{tr:e.r*(1+(e.flare||.8)*.25),im:1,cap0:70})}
 tree('palmeira0',palm(501,7.2),bark('palmeira'),{tr:.22,im:1});tree('palmeira1',palm(733,5.4),bark('palmeira'),{tr:.22,im:1});
 const cm=barkMat(TX.cacto,null,{rig:'.12',flat:1,gr:0});tree('cacto0',cactus(61,4.6,3),cm,{tr:.3,im:1});tree('cacto1',cactus(83,3.2,1),cm,{tr:.28,im:1});tree('cacto2',cactus(91,0),cm,{tr:.4,d0:Q.near*.7,d1:Q.mid});
 const bu=(n,g,o={})=>tree(n,g,null,{d0:Q.near*.72,d1:Q.mid*[.85,1.15,1.2][GFX],...o});
 bu('mato0',bush(7,[[3,2],[3,3]],1.25,1.1,GFX?46:26));bu('mato1',bush(17,[[3,3],[2,0]],1.7,1.25,GFX?54:30));bu('florido',bush(27,[[1,3]],1.2,1.05,GFX?42:26));bu('prata',bush(37,[[0,3]],1.05,1,GFX?42:26));bu('seco',bush(47,[[2,3]],1.15,1.1,GFX?26:16));bu('jovem',bush(57,[[2,0],[0,0]],2.6,1.3,GFX?50:30,{e0:.5}));
 bu('nevinho',bush(67,[[2,1]],1.5,1,GFX?30:20,{e0:.25}));
 T_.cogumelo=addType('cogumelo',{parts:mush(5).lods.map(l=>[[l[0],barkMat(TX.cacto,null,{rig:'0.',flat:1,cog:1,gr:0})]]),rad:.4,h:.3,cr:.5,d0:8,d1:20,cap0:60});
 // pedras e troncos (fotogrametria simplificada)
 const ms={};TX.ped.scene.traverse(o=>{if(o.isMesh)ms[o.name]=o});const rm={};
 for(const n in ms){if(n.endsWith('_l'))continue;const g=[ms[n],ms[n+'_l']].map(m=>{const q=m.geometry.clone(),c=q.attributes.position.count;const w=new Float32Array(c*4);for(let i=0;i<c;i++)w[i*4+3]=1;q.setAttribute('aW',new T3.BufferAttribute(w,4));return q}),mm=ms[n].material,mat=rm[mm.name]||(rm[mm.name]=barkMat(mm.map,GFX?mm.normalMap:null,{rig:'0.',ns:1,gr:n[0]=='d'||n=='bloco'?0:1}));if(mm.map)mm.map.encoding=T3.sRGBEncoding;g[0].computeBoundingBox();const b=g[0].boundingBox,sx=b.max.x-b.min.x,sz=b.max.z-b.min.z;T_[n]=addType(n,{parts:g.map(q=>[[q,mat]]),rad:Math.hypot(sx,sz)/2,h:b.max.y,cr:Math.hypot(sx,sz,b.max.y)/2,sx,sz,d0:Q.near*.8,d1:Q.mid*[1.3,2,2.2][GFX],sh:n.startsWith('galho')?0:1,rig:1})}}
function rockAt(n,x,z,s,sn){const t=T_[n],r=rr(0,6.28),y=heightAt(x,z);put(t,x,y-t.h*s*.14,z,s,r,sn);mark(x,z);const h=t.h*s*.86;if(h>.35){obs.push({x,z,w:t.sx*s*.4,d:t.sz*s*.4,h:h*.92,r});hidden(sphG,x,y+h*.32,z,t.sx*s*.44,h*.66,t.sz*s*.44,r)}}
function logAt(n,x,z,s,sn){const t=T_[n],r=rr(0,6.28),y=heightAt(x,z);put(t,x,y-.05,z,s,r,sn);mark(x,z);const w=n=='tronco1'?.42:.5;obs.push({x,z,w:t.sx*s*w,d:Math.max(.18,t.sz*s*.26),h:t.h*s*.75,r});hidden(boxG,x,y+t.h*s*.35,z,t.sx*s*w*2,t.h*s*.7,Math.max(.2,t.sz*s*.45),r)}
function plantio(){_s=20261;const K=Q.pk,dom=(x,z)=>{const b=biomeAt(x,z);let m='grama',v=0;for(const k in b)if(b[k]>v){v=b[k];m=k}return[m,v,b]};
 const mixT={grama:[['carvalho0',5],['carvalho1',2],['betula0',3],['betula1',2],['bordo',3]],floresta:[['pinheiro0',6],['pinheiro1',4],['abeto0',5],['abeto1',4],['carvalho1',4],['carvalho0',2],['betula0',4],['betula1',2],['bordo',2],['morta0',.7]],neve:[['nevado0',7],['nevado1',7],['pinheiro0',1.5],['morta0',1]],pantano:[['cipreste0',6],['cipreste1',6],['morta0',2],['morta1',2.5],['carvalho0',1]],deserto:[['cacto0',4],['cacto1',4],['acacia',5],['morta1',1.6],['cacto2',4]]};
 const pickW=l=>{let t=0;for(const q of l)t+=q[1];t*=rr();for(const q of l)if((t-=q[1])<=0)return q[0];return l[0][0]};
 // clareiras: ruído largo; árvores em mata fechada na floresta, em grupos no resto
 const cfg={grama:[130,6,2.6,.5],floresta:[680,3.4,1.5,.24],neve:[380,4.2,1.6,.34],pantano:[250,4.4,1.5,.36],deserto:[130,8,2,.42]};
 for(const z0 in cfg){const [n0,sp,mg,cl]=cfg[z0],n=Math.round(n0*(GFX?1:.8));let c=0;for(let i=0;i<n*40&&c<n;i++){const x=rr(-H+7,H-7),z=rr(-H+7,H-7),[m,v]=dom(x,z);if(m!=z0||v<.5&&rr()<.5)continue;const q=nz(x/27+3,z/27-8)*.7+nz(x/11,z/11)*.3;if(q<cl)continue;if(near(x,z,sp)||slope(x,z)>.85||!okp(x,z,mg))continue;const w=wdep(x,z);if(w>(z0=='pantano'?.5:.02))continue;let k=pickW(mixT[z0]);if(w>.05&&!k.startsWith('cip'))k='cipreste1';const so=soilOf(x,z);if(so.rocha>.6&&rr()<.8)continue;
   plantTree(k,x,z,rr(.78,1.22)*(z0=='grama'?.85:1),z0=='neve'?rr(.75,1):so.neve>.4?.8:0);c++}}
 // oásis de palmeiras em volta da lagoa e em baixadas do deserto
 {const O=typeof POND=='object'?[[POND.x,POND.z,POND.r+2,POND.r+13,16]]:[];O.push([176,128,3,11,7],[225,60,3,10,5],[120,232,3,10,6]);for(const [ox,oz,r0,r1,n] of O)for(let i=0,c=0;i<n*20&&c<n;i++){const a=rr(0,6.28),d=rr(r0,r1),x=ox+Math.cos(a)*d,z=oz+Math.sin(a)*d;if(near(x,z,2.6)||!okp(x,z,1)||wdep(x,z)>.05||slope(x,z)>.6)continue;plantTree(rr()<.6?'palmeira0':'palmeira1',x,z,rr(.8,1.2));c++}}
 // moldura: árvores na encosta fora da área jogável (sem colisão)
 for(let i=0,c=0,n=[260,520,620][GFX];c<n&&i<n*20;i++){const a=rr()*4|0,t=rr(-H-24,H+24),e=rr(H-6,H+25),x=a<2?t:a==2?e:-e,z=a==0?e:a==1?-e:t,[m,,b]=dom(x,z);if(near(x,z,3.4)||m=='deserto'&&rr()<.75||slope(x,z)>1.6)continue;if(typeof roadDist=='function'&&roadDist(x,z)<4)continue;plantTree(pickW(m=='deserto'?[['acacia',2],['cacto0',1]]:mixT[m]),x,z,rr(.8,1.3),b.neve>.5?1:0,0);c++}
 const many=(n,fn)=>{n=Math.round(n*K);let c=0;for(let i=0;i<n*14&&c<n;i++){const x=rr(-H+7,H-7),z=rr(-H+7,H-7),[m,v,b]=dom(x,z);if(fn(x,z,m,b))c++}};
 // arbustos
 many(760,(x,z,m)=>{if(rr()<(m=='floresta'?0:m=='grama'?.45:m=='pantano'?.25:.35)||near(x,z,1.5)||!okp(x,z,.7)||slope(x,z)>.9||wdep(x,z)>.1)return 0;const sn=m=='neve'?.9:0,k=m=='grama'?rp(['mato0','mato1','florido','florido','jovem']):m=='floresta'?rp(['mato0','mato1','mato1','jovem','jovem']):m=='neve'?rp(['nevinho','nevinho','seco']):m=='pantano'?rp(['mato1','mato0','prata']):rp(['prata','seco','seco','prata']);put(T_[k],x,heightAt(x,z)-.03,z,rr(.6,1.25),rr(0,6.28),sn);mark(x,z);return 1});
 // sebes e arbustos junto às casas
 for(const o of LOTS)if(o.k=='casa'||o.k=='loja')for(let i=0;i<4;i++){const s=rr()<.5?-1:1,e=rr()<.5,x=o.x+(e?s*(o.w+.95):rr(-o.w,o.w)),z=o.z+(e?rr(-o.d,o.d):s*(o.d+.95));if(roadDist(x,z)<1.2||blocked(x,z,.5)||near(x,z,1.1))continue;const m=dom(x,z)[0];put(T_[m=='deserto'?'prata':m=='neve'?'nevinho':rp(['florido','mato0'])],x,heightAt(x,z)-.03,z,rr(.45,.75),rr(0,6.28),m=='neve'?.9:0);mark(x,z)}
 // pedras
 many(300,(x,z,m)=>{const rk=soilOf(x,z).rocha;if(rr()>(m=='grama'?.2:m=='pantano'?.3:m=='deserto'?.8:.6)+rk||near(x,z,2.2)||!okp(x,z,1.3)||wdep(x,z)>.3)return 0;const big=rr()<.3,s=big?rr(.95,1.7):rr(.22,.7);rockAt(m=='deserto'?rp(['deserto0','deserto1','deserto1','bloco']):rp(['musgo0','musgo1','musgo2','musgo3','musgo1']),x,z,m=='deserto'&&big?s*1.35:s,m=='neve'?1:0);return 1});
 // troncos caídos, tocos, galhos, cogumelos
 many(80,(x,z,m)=>{if(m=='deserto'&&rr()<.8||m=='grama'&&rr()<.85||near(x,z,2.4)||!okp(x,z,1.8)||slope(x,z)>.35||wdep(x,z)>.2)return 0;const sn=m=='neve'?1:0;if(rr()<.6)logAt(rr()<.5?'tronco0':'tronco1',x,z,rr(1,1.5),sn);else{const s=rr(.6,1.05),t=T_.toco;put(t,x,heightAt(x,z)-.06,z,s,rr(0,6.28),sn);mark(x,z);obs.push({x,z,w:.33*s,d:.33*s,h:.5*s});hidden(cylG,x,heightAt(x,z)+.22*s,z,.4*s,.5*s,.4*s)}
  if(m!='neve'&&m!='deserto')for(let k=0;k<3;k++){const a=rr(0,6.28),d=rr(.5,1.1),X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;put(T_.cogumelo,X,heightAt(X,Z),Z,rr(.8,1.7),rr(0,6.28))}return 1});
 many(260,(x,z,m)=>{if(m=='grama'&&rr()<.8||m=='deserto'&&rr()<.6||!okp(x,z,.6))return 0;put(T_[rr()<.5?'galho0':'galho1'],x,heightAt(x,z)+.0,z,rr(1,1.9),rr(0,6.28),m=='neve'?.8:0);return 1});
 many(140,(x,z,m)=>{if(m!='floresta'&&m!='pantano'||!okp(x,z,.5)||wdep(x,z)>0)return 0;put(T_.cogumelo,x,heightAt(x,z),z,rr(.7,1.8),rr(0,6.28));return 1})}
function plantas(){_s=5150;const K=Q.pk;const A={fern:addPl('samambaia',fernG(),1),reed:addPl('taboa',cardClump([256,0,256,512],3,.95,1.9,.18,{st:.75}),1.25),plum:addPl('capim-seco',cardClump([512,0,256,512],3,.62,1.05,.1),1.1),wild:addPl('capim',cardClump([768,0,256,512],3,.5,.85,.1),.95),nett:addPl('urtiga',cardClump([0,512,256,256],3,.6,.62,.12,{st:.35}),.95),dand:addPl('dente-de-leao',cardClump([256,512,256,256],2,.3,.3,.04),.7),yell:addPl('amarela',cardClump([512,512,256,256],3,.42,.42,.08),.85),dais:addPl('margarida',cardClump([768,512,256,256],3,.42,.42,.08),.85),gaz:addPl('gazania',cardClump([0,768,256,256],3,.36,.36,.05),.8),lav:addPl('lavanda',cardClump([256,768,256,256],3,.5,.5,.08),.9),tuft:addPl('tufo-seco',cardClump([512,768,256,256],3,.62,.5,.08,{st:1.1}),1),gtuf:addPl('tufo',cardClump([768,768,256,256],3,.62,.48,.08,{st:1.1}),1)};
 const st=1.9/Math.sqrt(K);for(let gz=-H+3;gz<H-3;gz+=st)for(let gx=-H+3;gx<H-3;gx+=st){const x=gx+rr(0,st),z=gz+rr(0,st),b=biomeAt(x,z),u=rr();let m='grama',v=0;for(const k in b)if(b[k]>v){v=b[k];m=k}
  const i=Math.min(GN-1,(x+GH)/(2*GH)*GN|0),j=Math.min(GN-1,(z+GH)/(2*GH)*GN|0),M=gTex.tM.value.image.data,dn=M[(j*GN+i)*4]/255,w=wdep(x,z);const n1=nz(x/9+50,z/9),n2=nz(x/15-20,z/15+80);
  let k=null,s=rr(.75,1.25),sn=0;
  if(w>.02){if(m=='pantano'&&w<.62&&n1>.42&&u<.75){k=A.reed;s=rr(.7,1.15)}else if(w<.35&&m!='neve'&&n1>.6&&u<.4)k=A.reed;if(k)putPl(k,x,z,s);continue}
  if(roadDist(x,z)<.5||fp.some(o=>Math.abs(x-o.x)<o.w-1.1&&Math.abs(z-o.z)<o.d-1.1))continue;
  if(m=='grama'){if(dn<.15)continue;if(n2>.6&&u<.6)k=n1>.6?A.dais:n1>.45?A.yell:A.lav;else if(u<.16)k=rp([A.dand,A.dand,A.nett,A.wild,A.dais]);else if(n1>.55&&u<.4)k=A.wild;else if(u>.8)k=A.gtuf}
  else if(m=='floresta'){if(n1>.36&&u<.68)k=A.fern;else if(u<.12)k=A.nett;else if(u>.82)k=A.gtuf;else if(u>.77)k=A.wild;if(k==A.fern)s=rr(.8,1.5)}
  else if(m=='pantano'){const y=heightAt(x,z);if(y<WATER_Y+.55&&u<.45)k=A.reed;else if(n1>.5&&u<.4)k=A.fern;else if(u<.2)k=A.nett;else if(u>.7)k=n2>.5?A.wild:A.gtuf}
  else if(m=='deserto'){const r=soilOf(x,z);if(r.rocha>.5&&u<.8)continue;const po=typeof POND=='object'?Math.hypot(x-POND.x,z-POND.z):99;if(po<POND.r+9){if(u<.55)k=po<POND.r+3?A.reed:A.gtuf}else if(n1>.6&&u<.3)k=A.plum;else if(n1>.5&&u<.2)k=A.tuft;else if(n2>.66&&u<.12)k=A.gaz;else if(u<.022)k=A.tuft}
  else{if(n1>.66&&u<.3){k=A.tuft;sn=rr(.5,1)}else if(u<.018){k=A.plum;sn=1}}
  if(k)putPl(k,x,z,s,sn)}}

// ================= montagem e laço =================
onBuild(50,'vegetação',async()=>{const t0=performance.now(),tick=()=>new Promise(r=>setTimeout(r,0));U.tWn.value=windTex();for(const k of ['fol','pla'])TX[k].wrapS=TX[k].wrapT=T3.ClampToEdgeWrapping;TX.fol.anisotropy=TX.pla.anisotropy=[1,2,4][GFX];S.add(hidG);hidG.updateMatrixWorld=()=>{};hidG.matrixAutoUpdate=false;
 species();const t1=performance.now();await tick();plantio();const t2=performance.now();finalize();await tick();grassBuild();const t3=performance.now();await tick();plantas();plBuild();hookShadows();ready=1;VEG.ms={especies:t1-t0|0,plantio:t2-t1|0,grama:t3-t2|0,plantas:performance.now()-t3|0}});
onBuild(95,'impostores',()=>{const L=TY.filter(t=>t.im&&t.parts);bakeImp(L);ui0.value=impRT.texture});
let ready=0,fk=0;const ui0={value:null};
const zs=Array.from({length:6},()=>({d:0,x:0,y:0,z:0}));
onUpdate((dt,now)=>{if(!ready)return;fk++;U.uT.value=(now/1000)%3600;U.uEye.value.copy(cam.position);const g=now/1000;U.uWd.value.z=.85+.25*Math.sin(g*.11)+.12*Math.sin(g*.37);
 if(fk%12==1)ambUpdate();
 const pu=U.uPush.value;pu[0].set(P.position.x,P.position.y+(typeof py=='number'?py:0),P.position.z,.95);
 {let n=0;for(const o of zs)o.d=1e9;if(typeof Z!='undefined')for(const q of Z){const p=q.position,d=(p.x-P.position.x)**2+(p.z-P.position.z)**2;if(d>240)continue;let w=0;for(let i=1;i<6;i++)if(zs[i].d>zs[w].d)w=i;if(d<zs[w].d){const o=zs[w];o.d=d;o.x=p.x;o.y=p.y;o.z=p.z}}for(let i=0;i<6;i++){const o=zs[i];o.d<1e8?pu[i+1].set(o.x,o.y,o.z,.8):pu[i+1].set(0,-999,0,1)}}
 select(fk<4);plSelect();gSelect()});
return{Q,U,TY,ESP,T_,PL,gMs,get imp(){return impRT},get ib(){return impB},get n(){return iN}}})();
