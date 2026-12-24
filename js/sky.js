// Céu, luz, neblina, clima e pós-processamento. Dono: q1.
// Tudo aqui trabalha em cor linear. GFX 0: tone mapping + sRGB dentro de cada material (render direto).
// GFX 1/2: a cena sai linear em HDR (meia precisão) e o tone mapping ACES + sRGB acontece uma única vez, na composição.
let NIGHT=0;            // 0 = dia, 1 = noite (postes, janelas, faróis)
let dcyc=0;             // relógio do dia, 0..180
const DLEN=180,TMT=[2,55,110,147];

// ===== uniformes de neblina compartilhados por TODOS os materiais (objetos simples = passados por referência no clone) =====
const zzA={x:0,y:1,z:0,w:1},   // direção do astro (brilho na névoa), w=1 liga a névoa nova
      zzB={x:1,y:1,z:1,w:.008},// cor da névoa contra o astro, w = queda com a altura
      zzC={x:0,y:.7,z:0,w:900},// bruma rasteira: densidade, 1/altura, cota do chão; w = alcance da câmera
      zzD={x:0,y:2,z:0,w:0};   // posição da câmera, tempo
{const U=THREE.UniformsLib.fog,add=o=>{o.zzA={value:zzA};o.zzB={value:zzB};o.zzC={value:zzC};o.zzD={value:zzD}};add(U);
 for(const k in THREE.ShaderLib){const u=THREE.ShaderLib[k].uniforms;if(u&&u.fogColor)add(u)}
 const SC=THREE.ShaderChunk;
 SC.fog_pars_vertex='#ifdef USE_FOG\n varying float fogDepth;varying vec3 vFogP;\n#endif';
 SC.fog_vertex='#ifdef USE_FOG\n fogDepth=-mvPosition.z;vFogP=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
 SC.fog_pars_fragment=`#ifdef USE_FOG
 #define ZZ_FOG_PARS
 uniform vec3 fogColor;varying float fogDepth;varying vec3 vFogP;
 #ifdef FOG_EXP2
 uniform float fogDensity;
 #else
 uniform float fogNear;uniform float fogFar;
 #endif
 uniform vec4 zzA;uniform vec4 zzB;uniform vec4 zzC;uniform vec4 zzD;
 vec3 zzFog(vec3 c){
  #ifdef FOG_EXP2
  return mix(c,fogColor,1.-exp(-fogDensity*fogDensity*fogDepth*fogDepth));
  #else
  if(zzA.w<.5)return mix(c,fogColor,smoothstep(fogNear,fogFar,fogDepth));
  float L=length(vFogP);vec3 V=vFogP/max(L,1e-3);
  float a=clamp(zzB.w*vFogP.y,-4.,40.),x=max(L-fogNear,0.)/max(fogFar-fogNear,1.);
  float t=3.2*x*x*exp(-zzB.w*max(zzD.y-zzC.z,0.))*(abs(a)>.001?(1.-exp(-a))/a:1.);
  if(zzC.x>0.){float m=clamp(zzC.y*vFogP.y,-9.,40.);vec2 w=zzD.xz+vFogP.xz;
   t+=zzC.x*max(L-2.,0.)*exp(-zzC.y*max(zzD.y-zzC.z,0.))*(abs(m)>.001?(1.-exp(-m))/m:1.)*(.8+.45*sin(w.x*.061+zzD.w*.21+1.7*sin(w.y*.037))*sin(w.y*.053-zzD.w*.16));}
  float f=max(1.-exp(-t),smoothstep(.84*zzC.w,.98*zzC.w,L));
  float g=.5+.5*dot(V,zzA.xyz);g*=g;g*=g;g*=g;
  return mix(c,mix(fogColor,zzB.xyz,g),f);
  #endif
 }
#endif`;
 // a névoa entra ANTES do tone mapping (no r128 original ela entra depois do sRGB, e lava a imagem)
 SC.tonemapping_fragment=`#if defined(USE_FOG)&&defined(ZZ_FOG_PARS)
 #define ZZ_FOGGED
 gl_FragColor.rgb=zzFog(gl_FragColor.rgb);
#endif
`+SC.tonemapping_fragment;
 SC.fog_fragment='#if defined(USE_FOG)&&defined(ZZ_FOG_PARS)&&!defined(ZZ_FOGGED)\n gl_FragColor.rgb=zzFog(gl_FragColor.rgb);\n#endif';
 // lanterna (reconhecida pela decay 1.35): miolo forte, halo fraco e queda suave, como facho real
 SC.lights_pars_begin=SC.lights_pars_begin.replace('directLight.color = spotLight.color;','directLight.color = spotLight.color;\n\t\t\tif(abs(spotLight.decay-1.35)<.001){float q=clamp((angleCos-spotLight.coneCos)/(1.-spotLight.coneCos),0.,1.);directLight.color*=(.28*smoothstep(0.,.35,q)+.12*smoothstep(.42,.5,q)+.75*pow(q,5.))/(1.+lightDistance*lightDistance/230.)*smoothstep(spotLight.distance,spotLight.distance*.6,lightDistance);directLight.visible=true;return;}');
 // sombra em duas cascatas: luz 0 = perto (todo quadro), luz 1 = longe (guardada, refeita de vez em quando)
 SC.shadowmap_pars_fragment=SC.shadowmap_pars_fragment.replace(/#endif\s*$/,`
 #if NUM_DIR_LIGHT_SHADOWS>0
 float zzBil(sampler2D m,vec2 sz,vec3 c){vec2 p=c.xy*sz-.5,f=fract(p);p=(floor(p)+.5)/sz;vec2 e=1./sz;
  return mix(mix(texture2DCompare(m,p,c.z),texture2DCompare(m,p+vec2(e.x,0.),c.z),f.x),mix(texture2DCompare(m,p+vec2(0.,e.y),c.z),texture2DCompare(m,p+e,c.z),f.x),f.y);}
 float zzSunShadow(){
  vec3 c=vDirectionalShadowCoord[0].xyz;vec2 e=abs(c.xy-.5)*2.;float w=smoothstep(.84,.97,max(e.x,e.y)),s=1.;
  if(w<1.){
  #ifdef ZZ_LOW
   s=zzBil(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,vec3(c.xy,min(c.z,1.)+directionalLightShadows[0].shadowBias));
  #else
   s=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,1.,vec4(c.xy,min(c.z,1.),1.));
  #endif
  }
  #if NUM_DIR_LIGHT_SHADOWS>1
  if(w>0.){vec3 k=vDirectionalShadowCoord[1].xyz;vec2 q=abs(k.xy-.5)*2.;float v=smoothstep(.88,.98,max(q.x,q.y)),r=1.;
   if(v<1.)r=mix(zzBil(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,vec3(k.xy,min(k.z,1.)+directionalLightShadows[1].shadowBias)),1.,v);
   s=mix(s,r,w);}
  #else
  s=mix(s,1.,w);
  #endif
  return s;}
 #endif
#endif`);
 if(!GFX)SC.shadowmap_pars_fragment='#define ZZ_LOW\n'+SC.shadowmap_pars_fragment;
 SC.lights_fragment_begin=SC.lights_fragment_begin.replace(/getDirectionalDirectLightIrradiance[\s\S]*?RE_Direct\( directLight, geometry, material, reflectedLight \);/,`
		#if UNROLLED_LOOP_INDEX != 1 || !defined( USE_SHADOWMAP ) || NUM_DIR_LIGHT_SHADOWS < 2
		getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 && UNROLLED_LOOP_INDEX == 0
		directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? zzSunShadow() : 1.0;
		#endif
		RE_Direct( directLight, geometry, material, reflectedLight );
		#endif`);
 SC.shadowmask_pars_fragment=SC.shadowmask_pars_fragment.replace(/DirectionalLightShadow directionalLight;[\s\S]*?#pragma unroll_loop_end/,'shadow*=receiveShadow?zzSunShadow():1.0;')}
if(GFX)R.toneMapping=THREE.NoToneMapping;
R.toneMappingExposure=1;
cam.far=[430,700,900][GFX];

// ===== atmosfera: mesma física no shader (tabela do céu) e em JS (cores da névoa, da luz e do ambiente) =====
const ATM=`
const float RG=6360.,RT=6460.;const vec3 bR=vec3(5.802,13.558,33.1)*1e-3,bO=vec3(.65,1.881,.085)*1e-3;
uniform float uMie;
vec3 dens(float h){return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.));}
vec3 ext(vec3 d){return bR*d.x+vec3(.0044*uMie*d.y)+bO*d.z;}
float far(vec3 p,vec3 d,float r){float b=dot(p,d);return -b+sqrt(max(0.,b*b-dot(p,p)+r*r));}
vec3 Tsun(vec3 p,vec3 s){float b=dot(p,s),m=sqrt(max(0.,dot(p,p)-b*b)),sh=b<0.?smoothstep(RG-4.,RG+3.,m):1.;if(sh<=0.)return vec3(0.);
 float t=far(p,s,RT),q=0.;vec3 o=vec3(0.);for(int i=0;i<5;i++){float n=t*pow((float(i)+1.)/5.,2.),c=(q+n)*.5;o+=ext(dens(max(0.,length(p+s*c)-RG)))*(n-q);q=n;}return exp(-o)*sh;}
`;
const _dn=[0,0,0],_ts=[0,0,0];let MIE=1;
const _BR=[.005802,.013558,.0331],_BO=[.00065,.001881,.000085];
function _den(h){_dn[0]=Math.exp(-h/8);_dn[1]=Math.exp(-h/1.2);_dn[2]=Math.max(0,1-Math.abs(h-25)/15)}
function _tsun(px,py,sx,sy){const b=px*sx+py*sy,rr=px*px+py*py,m=Math.sqrt(Math.max(0,rr-b*b)),sh=b<0?sstep(6356,6363,m):1;if(sh<=0){_ts[0]=_ts[1]=_ts[2]=0;return}
 const t=-b+Math.sqrt(Math.max(0,b*b-rr+6460*6460));let q=0,o0=0,o1=0,o2=0;for(let i=1;i<=5;i++){const n=t*i*i/25,c=(q+n)*.5,h=Math.max(0,Math.hypot(px+sx*c,py+sy*c)-6360);_den(h);const l=n-q,e=.0044*MIE*_dn[1];o0+=(_BR[0]*_dn[0]+e+_BO[0]*_dn[2])*l;o1+=(_BR[1]*_dn[0]+e+_BO[1]*_dn[2])*l;o2+=(_BR[2]*_dn[0]+e+_BO[2]*_dn[2])*l;q=n}
 _ts[0]=Math.exp(-o0)*sh;_ts[1]=Math.exp(-o1)*sh;_ts[2]=Math.exp(-o2)*sh}
const _phR=m=>.0597*(1+m*m),_phM=m=>.0336/Math.pow(1.578-1.52*m,1.5);
// radiância numa direção (elevação el, azimute az relativo ao sol de altura sy); o plano do sol é x-y, então z entra só no raio
function skyRay(out,el,az,sy){const sx=Math.sqrt(1-sy*sy),dy=Math.sin(el),dh=Math.cos(el),dx=dh*Math.cos(az),dz=dh*Math.sin(az),mu=Math.min(dx*sx+dy*sy,.9),pr=_phR(mu),pm=_phM(mu),py=6360.3,b=py*dy,t=-b+Math.sqrt(b*b-py*py+6460*6460);
 let q=0,o0=0,o1=0,o2=0;out[0]=out[1]=out[2]=0;for(let i=1;i<=14;i++){const n=t*i*i/196,c=(q+n)*.5,l=n-q,X=dx*c,Y=py+dy*c,Z=dz*c,r=Math.hypot(X,Y,Z);_den(Math.max(0,r-6360));const d0=_dn[0],d1=_dn[1],d2=_dn[2],e=.0044*MIE*d1,e0=(_BR[0]*d0+e+_BO[0]*d2)*l,e1=(_BR[1]*d0+e+_BO[1]*d2)*l,e2=(_BR[2]*d0+e+_BO[2]*d2)*l;
  const sd=(X*sx+Y*sy)/r;_tsun(r*Math.sqrt(1-sd*sd),r*sd,0,1);const t0=Math.exp(-o0-e0*.5),t1=Math.exp(-o1-e1*.5),t2=Math.exp(-o2-e2*.5),m=.004*MIE*d1;
  out[0]+=t0*l*(_BR[0]*d0*(pr+.045)+m*(pm+.03))*_ts[0];out[1]+=t1*l*(_BR[1]*d0*(pr+.045)+m*(pm+.03))*_ts[1];out[2]+=t2*l*(_BR[2]*d0*(pr+.045)+m*(pm+.03))*_ts[2];o0+=e0;o1+=e1;o2+=e2;q=n}}
const lum=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;

// ===== quadro inteiro (triângulo) para passes de shader =====
const fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),fsGeo=new THREE.BufferGeometry();
fsGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const fsMesh=new THREE.Mesh(fsGeo),fsS=new THREE.Scene();fsMesh.frustumCulled=false;fsS.add(fsMesh);fsS.autoUpdate=false;
const fsMat=(u,f,o)=>new THREE.ShaderMaterial(Object.assign({uniforms:u,vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:f,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false,fog:false},o||{}));
let fsq=function(m,t){fsMesh.material=m;const a=R.autoClear;R.autoClear=false;R.setRenderTarget(t);R.render(fsS,fsCam);R.autoClear=a}
const V=v=>({value:v}),v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const mkRT=(w,h,o)=>new THREE.WebGLRenderTarget(w,h,Object.assign({minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false},o||{}));
const PHASES='float hg(float m,float g){return (1.-g*g)/(12.566*pow(1.+g*g-2.*g*m,1.5));}';

// tabela do céu: metade esquerda = Rayleigh + espalhamento múltiplo, metade direita = Mie sem fase
const lutRT=mkRT(128,64,{type:THREE.HalfFloatType});
const lutM=fsMat({uMie:V(1),uSy:V(.5)},ATM+`varying vec2 vUv;uniform float uSy;
void main(){float M=step(.5,vUv.x),u=clamp((fract(vUv.x*2.)*64.-.5)/63.,0.,1.),v=clamp((vUv.y*64.-.5)/63.,0.,1.);
 float az=u*3.14159265,el=v*v*1.5707963;vec3 s=vec3(sqrt(1.-uSy*uSy),uSy,0.),d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az)),p=vec3(0.,RG+.3,0.);
 float mu=dot(d,s),pr=.0597*(1.+mu*mu),t=far(p,d,RT),q=0.;vec3 o=vec3(0.),L=vec3(0.);
 for(int i=0;i<18;i++){float n=t*pow((float(i)+1.)/18.,2.),c=(q+n)*.5;vec3 x=p+d*c,D=dens(max(0.,length(x)-RG)),e=ext(D)*(n-q),T=exp(-o-e*.5)*Tsun(x,s)*(n-q);
  L+=M>.5?T*.004*uMie*D.y:T*(bR*D.x*(pr+.045)+.004*uMie*D.y*.03);o+=e;q=n;}
 gl_FragColor=vec4(L,1.);}`);

// ===== nuvens volumétricas: marchadas em ladrilhos (1 por quadro) num mapa estereográfico e misturadas entre duas fotos =====
const CLN=[512,1024,1024][GFX],CLT=16;const clRT=[0,1,2].map(()=>mkRT(CLN,CLN));
const uCv=V(.5),clOff=clRT.map(()=>new THREE.Vector2()),clLs=v3(0,1,0),wind=new THREE.Vector2(7,3),cloudL=v3(0,1,0);
const clM=fsMat({uN:V(null),uW:V(new THREE.Vector2()),uL:V(clLs),uCov:uCv,uJ:V(0)},`precision highp sampler3D;uniform sampler3D uN;uniform vec2 uW;uniform vec3 uL;uniform float uCov;uniform float uJ;varying vec2 vUv;
const float H0=1.3,H1=2.9;
float den(vec3 p,float h,float lo){float c=uCov+.42*(texture(uN,vec3(p.xz*.031,.37)).r-.5),n=texture(uN,p*.17).r;
 float pr=smoothstep(0.,.1,h)*smoothstep(1.,.3,h),d=clamp((n*pr-(1.-c))/max(c,.05)*1.9,0.,1.);
 if(d>0.&&lo<.5){vec3 w=p+.09*(texture(uN,p*.4).rgr-.5);float g=texture(uN,w*.55+vec3(0.,uJ,0.)).g*.62+texture(uN,w*1.45).g*.38;d=clamp((d-(1.-g)*.8*(1.-d*.85))*1.5,0.,1.);}return d;}
void main(){vec2 q=vUv*2.-1.;float r=dot(q,q);if(r>1.03){gl_FragColor=vec4(0.);return;}
 float y=max((1.-r)/(1.+r),0.),iv=1./(y+.075);vec2 dx=q*(1.+y);const int N=46;float dh=(H1-H0)/float(N),ds=dh*min(iv,5.),jt=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 float T=1.,S=0.,A=0.;
 for(int i=0;i<N;i++){float h=(float(i)+.3+.4*jt)/float(N),H=mix(H0,H1,h);vec3 p=vec3(dx.x*H*iv+uW.x,H,dx.y*H*iv+uW.y);float d=den(p,h,0.);
  if(d>.002){float o=0.,st=.1;vec3 l=p;for(int k=0;k<4;k++){l+=uL*st;float hh=(l.y-H0)/(H1-H0);if(hh>1.||hh<0.)break;o+=den(l,hh,1.)*st;st*=1.7;}
   float a=1.-exp(-d*ds*19.),li=.72*exp(-o*9.)+.28*exp(-o*2.1);li*=1.-.45*exp(-d*7.);S+=T*a*li;A+=T*a*(.38+.62*h);T*=1.-a;if(T<.015)break;}}
 gl_FragColor=vec4(sqrt(S),sqrt(A),0.,1.-T);}`);
let clK=0,clTile=0,clDirty=2;const clA=()=>clRT[(clK+1)%3],clB=()=>clRT[(clK+2)%3]; // clK = sendo desenhada
const windNow=new THREE.Vector2(120,40);
function cloudTiles(n){const t=clRT[clK];clM.uniforms.uW.value.copy(clOff[clK]);t.scissorTest=true;t.viewport.set(0,0,CLN,CLN);const s=CLN/CLT;
 while(n-->0){t.scissor.set((clTile%CLT)*s,(clTile/CLT|0)*s,s,s);fsq(clM,t);if(++clTile>=CLT*CLT){clTile=0;clK=(clK+1)%3;clOff[clK].copy(windNow);clLs.copy(cloudL)}}}

// ===== cúpula do céu =====
const DOMEF=PHASES+`
uniform sampler2D uLut;uniform sampler2D uCA;uniform sampler2D uCB;uniform float uMx;uniform vec2 uOA;uniform vec2 uOB;uniform vec3 uSun;uniform vec3 uMoon;uniform vec3 uSunC;uniform vec3 uFC;uniform vec3 uFS;uniform vec3 uGl;uniform float uHz;uniform float uGain;uniform float uNt;uniform vec3 uCS;uniform vec3 uCAm;uniform vec3 uTint;
vec3 fogDir(vec3 d){float g=.5+.5*dot(d,uGl);g*=g;g*=g;g*=g;return mix(uFC,uFS,g);}
vec3 skyBase(vec3 d){float y=max(d.y,0.),mu=dot(d,uSun);vec2 h=normalize(d.xz+1e-5),s=normalize(uSun.xz);
 float u=acos(clamp(dot(h,s),-1.,1.))/3.14159265,v=sqrt(asin(min(y,1.))/1.5707963);vec2 c=vec2((u*63.+.5)/128.,(v*63.+.5)/64.);
 vec3 k=(texture2D(uLut,c).rgb+texture2D(uLut,c+vec2(.5,0.)).rgb*hg(mu,.76))*uGain*uTint;
 k+=uNt*mix(vec3(.0085,.0165,.043),vec3(.03,.05,.092),pow(1.-y,3.5));float m=max(dot(d,uMoon),0.);return k+uNt*vec3(.10,.13,.2)*(pow(m,14.)*.22+pow(m,260.)*.9);}
vec4 clouds(vec3 d){float y=max(d.y,0.),k=(y+.075)/2.1;vec3 a=normalize(vec3(d.x+uOA.x*k,y,d.z+uOA.y*k)),b=normalize(vec3(d.x+uOB.x*k,y,d.z+uOB.y*k));
 vec4 t=mix(texture2D(uCA,a.xz/(1.+a.y)*.5+.5),texture2D(uCB,b.xz/(1.+b.y)*.5+.5),uMx);t.rg*=t.rg;
 float mu=dot(d,uGl),ph=.62+hg(mu,.72)*2.6+hg(mu,-.25)*1.6;return vec4(uCS*t.r*ph+uCAm*t.g,t.a)*smoothstep(.0,.07,y);}
`;
const domeU={uLut:V(lutRT.texture),uCA:V(null),uCB:V(null),uMx:V(0),uOA:V(new THREE.Vector2()),uOB:V(new THREE.Vector2()),uSun:V(v3(0,1,0)),uMoon:V(v3(0,-1,0)),uSunC:V(v3()),uFC:V(new THREE.Color()),uFS:V(new THREE.Color()),uGl:V(v3(0,1,0)),uHz:V(14),uGain:V(1),uNt:V(0),uCS:V(new THREE.Color()),uCAm:V(new THREE.Color()),uTint:V(new THREE.Color(1,1,1)),uMT:V(null),uGr:V(new THREE.Color())};
const FARV='varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}';
const domeM=new THREE.ShaderMaterial({uniforms:domeU,vertexShader:FARV,fragmentShader:DOMEF+`varying vec3 vD;uniform sampler2D uMT;
void main(){vec3 d=normalize(vD),f=fogDir(d);vec3 c=f;
 if(d.y>-.01){float hz=exp(-max(d.y,0.)*uHz);c=skyBase(d);vec4 k=clouds(d);float mu=dot(d,uSun),dk=1.-k.a;
  c+=uSunC*(smoothstep(.99990,.99996,mu)*45.+smoothstep(.9988,1.,mu)*smoothstep(.9988,1.,mu)*1.2)*dk*(1.-hz*.7);
  if(uNt>.01){float m=dot(d,uMoon);if(m>.9994){vec3 r=normalize(cross(vec3(0.,1.,0.),uMoon)),u=cross(uMoon,r);vec2 q=vec2(dot(d,r),dot(d,u))/.0262;float e=dot(q,q);if(e<1.){vec3 n=vec3(q,sqrt(1.-e));float l=smoothstep(-.05,.5,dot(n,normalize(vec3(.55,.25,.75))));c=mix(c,vec3(1.02,1.05,1.12)*1.9*(texture2D(uMT,q*.5+.5).r*l+.012),smoothstep(1.,.93,e)*min(uNt*1.5,1.)*dk);}}}
  c=c*dk+k.rgb;c=mix(c,f,hz);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 gl_FragColor.rgb+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/${GFX?'400.':'255.'}*${GFX?'.3':'1.'};
}`,side:THREE.BackSide,depthWrite:false,fog:false});
const skyM=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),domeM);skyM.frustumCulled=false;skyM.renderOrder=1000;S.add(skyM);

// ===== montanhas de verdade (anel de relevo), com perspectiva aérea =====
const mtU={uFC:domeU.uFC,uFS:domeU.uFS,uGl:domeU.uGl,uL:V(v3(0,1,0)),uLC:V(new THREE.Color()),uAm:V(new THREE.Color()),uVs:V(1),uNM:V(null)};
const mtM=new THREE.ShaderMaterial({uniforms:mtU,vertexColors:true,vertexShader:`varying vec3 vP;varying vec3 vC;varying vec2 vU;void main(){vP=position;vC=color;vU=uv;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.999999;}`,
fragmentShader:`uniform vec3 uFC;uniform vec3 uFS;uniform vec3 uGl;uniform vec3 uL;uniform vec3 uLC;uniform vec3 uAm;uniform float uVs;uniform sampler2D uNM;varying vec3 vP;varying vec3 vC;varying vec2 vU;
void main(){vec4 t=texture2D(uNM,vU);vec3 n=normalize(t.xyz*2.-1.),d=normalize(vP);float r=length(vP.xz),h=max(vP.y,0.);
 vec3 a=vC*(.72+.56*t.a),c=a*(uLC*max(dot(n,uL),0.)+uAm*(.55+.45*n.y));
 float g=.5+.5*dot(d,uGl);g*=g;g*=g;g*=g;vec3 f=mix(uFC,uFS,g),T=exp(-r*uVs*vec3(.105,.135,.185)*(.55+.9*exp(-h*3.2)));T*=smoothstep(-.02,.26,h*(1.+1./uVs)*.5);
 gl_FragColor=vec4(c*T+f*(1.-T),1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`,depthWrite:false,fog:false});
onBuild(12,'montanhas',()=>{
 const NU=GFX?1536:768,NV=GFX?128:64,ST=NU/512,SV=NV/32,R0=2.3,R1=9.5,H_=new Float32Array(NU*(NV+1)),rad=j=>R0*Math.pow(R1/R0,j/NV);
 const hs=(x,y)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
 let nv=0,nx=0,ny=0;const ns=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10),du=30*f*f*(f*(f-2)+1),dv=30*g*g*(g*(g-2)+1),a=hs(X,Y),b=hs(X+1,Y),c=hs(X,Y+1),e=hs(X+1,Y+1);nv=a+(b-a)*u+(c-a)*v+(a-b-c+e)*u*v;nx=du*((b-a)+(a-b-c+e)*v);ny=dv*((c-a)+(a-b-c+e)*u)};
 const wz=t=>{const x=Math.cos(t),z=Math.sin(t),u=sstep(-.35,.35,x),v=sstep(-.35,.35,z);return[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v]}; // floresta neve pantano deserto
 for(let i=0;i<NU;i++){const t=i/NU*6.283185,w=wz(t),am=w[0]*.95+w[1]*1.35+w[2]*.5+w[3]*.7;for(let j=0;j<=NV;j++){const r=rad(j);let x=Math.cos(t)*r*.62+31.7,y=Math.sin(t)*r*.62+17.3,a=.5,b=0,dx=0,dy=0;
  ns(x*.55+9,y*.55);const big=.35+nv*1.1;for(let o=0;o<8;o++){ns(x,y);const rg=1-Math.abs(nv*2-1);dx+=nx*a*1.1;dy+=ny*a*1.1;b+=a*(nv*.45+rg*rg*.55)/(1+dx*dx+dy*dy);const X=1.6*x-1.2*y,Y=1.2*x+1.6*y;x=X+3.1;y=Y+7.7;a*=.5}
  H_[i*(NV+1)+j]=Math.max(0,b-.16)*2.15*big*am*sstep(R0,R0+3.4,r)-.02}}
 const px=new Uint8Array(NU*NV*4);for(let j=0;j<NV;j++){const r=rad(j),dr=rad(j+1)-r;for(let i=0;i<NU;i++){const k=i*(NV+1)+j,h=H_[k],hu=(H_[((i+1)%NU)*(NV+1)+j]-H_[((i+NU-1)%NU)*(NV+1)+j])/(2*r*6.283185/NU),hr=(H_[k+1]-h)/dr,t=i/NU*6.283185,c=Math.cos(t),s=Math.sin(t);let x=-hr*c+hu*s,y=1,z=-hr*s-hu*c;const l=1/Math.hypot(x,y,z),q=(j*NU+i)*4;px[q]=(x*l*.5+.5)*255;px[q+1]=(y*l*.5+.5)*255;px[q+2]=(z*l*.5+.5)*255;const lap=j?(H_[k+1]+H_[k-1]+H_[((i+1)%NU)*(NV+1)+j]+H_[((i+NU-1)%NU)*(NV+1)+j]-4*h):0;px[q+3]=Math.max(0,Math.min(255,128-lap*5200))}}
 const nt=new THREE.DataTexture(px,NU,NV,THREE.RGBAFormat);nt.wrapS=THREE.RepeatWrapping;nt.minFilter=THREE.LinearMipmapLinearFilter;nt.magFilter=THREE.LinearFilter;nt.generateMipmaps=true;nt.anisotropy=4;mtU.uNM.value=nt;
 const ps=[],uv=[],cs=[],ix=[],A=[[.055,.085,.035],[.10,.12,.10],[.06,.08,.035],[.36,.24,.14]],B=[[.17,.16,.145],[.2,.2,.21],[.13,.125,.1],[.42,.27,.17]];
 for(let j=0;j<=32;j++)for(let i=0;i<=512;i++){const J=Math.min(NV,j*SV),I=(i*ST)%NU,t=i/512*6.283185,r=rad(J),h=H_[I*(NV+1)+J],w=wz(t);ps.push(Math.cos(t)*r,h,Math.sin(t)*r);uv.push(i/512+.5/NU,(J+.5)/NV);
  const h2=H_[I*(NV+1)+Math.min(NV,J+1)],sl=Math.abs(h2-h)/(rad(Math.min(NV,J+1)+(J==NV?1:0))-r),rk=sstep(.35,.9,sl+h*.45),sn=sstep(0,.16,h-(w[0]*.95+w[1]*.16+w[2]*1.5+w[3]*2)+.25*(hs(i,j)-.5))*sstep(1.5,.7,sl);
  for(let c=0;c<3;c++){let a=0,b=0;for(let z=0;z<4;z++){a+=A[z][c]*w[z];b+=B[z][c]*w[z]}cs.push((a+(b-a)*rk)*(1-sn)+[.78,.82,.88][c]*sn)}}
 for(let j=31;j>=0;j--)for(let i=0;i<512;i++){const a=j*513+i,b=a+1,c=a+513,d=c+1;ix.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));g.setIndex(ix);
 const m=new THREE.Mesh(g,mtM);m.frustumCulled=false;m.renderOrder=1001;S.add(m)});

// ===== estrelas e lua =====
const starM=new THREE.ShaderMaterial({uniforms:{uNt:domeU.uNt,uT:V(0),uCA:domeU.uCA,uHz:domeU.uHz,uRot:V(new THREE.Matrix3()),uPx:V(1)},vertexShader:`attribute vec4 aS;uniform float uT;uniform float uNt;uniform float uHz;uniform float uPx;uniform mat3 uRot;uniform sampler2D uCA;varying vec3 vC;
void main(){vec3 d=uRot*position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);gl_Position.z=gl_Position.w;float y=max(d.y,0.),tw=.75+.25*sin(uT*(2.+aS.w*5.)+aS.w*90.);
 float k=texture2D(uCA,d.xz/(1.+y)*.5+.5).a;vC=mix(vec3(1.,.8,.62),vec3(.72,.84,1.),aS.w)*aS.x*tw*uNt*uNt*(1.-k)*(1.-exp(-y*uHz*.6))*step(0.,d.y);gl_PointSize=uPx*aS.y;if(uNt<.05)gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:`varying vec3 vC;void main(){vec2 p=gl_PointCoord*2.-1.;float a=max(0.,1.-dot(p,p));gl_FragColor=vec4(vC*a*a,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
{const n=[1200,3200,4500][GFX],a=new Float32Array(n*3),b=new Float32Array(n*4),nrm=v3(.42,.35,.84).normalize();for(let i=0;i<n;i++){let v;for(let k=0;k<9;k++){const u=Math.random()*2-1,t=Math.random()*6.2832,s=Math.sqrt(1-u*u);v=v3(s*Math.cos(t),u,s*Math.sin(t));if(i%2||Math.abs(v.dot(nrm))<.05+Math.random()*.16)break}a.set([v.x,v.y,v.z],i*3);const m=Math.pow(Math.random(),7);b.set([.16+m*2.8+Math.random()*.2,1.5+m*2.6,0,Math.random()],i*4)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));g.setAttribute('aS',new THREE.BufferAttribute(b,4));const m=new THREE.Points(g,starM);m.frustumCulled=false;m.renderOrder=-50;S.add(m)}
domeU.uMT.value=(()=>{const N=192,n=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};return(h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v},c=cvs(N,N,x=>{const I=x.createImageData(N,N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=i/N*4,b=j/N*4;let m=n(a+3.3,b+1.7)*.55+n(a*2.1,b*2.1+7)*.28+n(a*4.7,b*4.7)*.17,f=n(a*9,b*9)*.6+n(a*19,b*19)*.4;const v=(.93-.42*sstep(.45,.62,m))*(.88+.2*f)*255,q=(j*N+i)*4;I.data[q]=I.data[q+1]=I.data[q+2]=v;I.data[q+3]=255}x.putImageData(I,0,0);
  for(let i=0;i<90;i++){const r=Math.pow(Math.random(),3)*8+1.2,a=Math.random()*N,b=Math.random()*N;x.fillStyle='rgba(60,60,60,.16)';x.beginPath();x.arc(a,b,r,0,7);x.fill();x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=.9;x.beginPath();x.arc(a,b,r,2.4,5.6);x.stroke()}}),t=new THREE.CanvasTexture(c);return t})();
onLoad('céu',async()=>{const t=await loadTex('assets/ceu/ruido.png',{repeat:0}),x=cvs(512,512,g=>g.drawImage(t.image,0,0)).getContext('2d').getImageData(0,0,512,512).data,N=64,o=new Uint8Array(N*N*N*4);let i=0;
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let a=0;a<N;a++,i+=4){const k=(((z>>3)*64+y)*512+(z&7)*64+a)*4;o[i]=x[k];o[i+1]=x[k+1];o[i+2]=0;o[i+3]=255}
 const q=new THREE.DataTexture3D(o,N,N,N);q.format=THREE.RGBAFormat;q.minFilter=q.magFilter=THREE.LinearFilter;q.wrapS=q.wrapT=q.wrapR=THREE.RepeatWrapping;q.unpackAlignment=1;q.needsUpdate=true;clM.uniforms.uN.value=q;t.dispose()});

// ===== luzes =====
const hemi=new THREE.HemisphereLight(0xffffff,0x444444,1);S.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,3),sunFar=new THREE.DirectionalLight(0x000000,0);
const SHN=[30,38,42][GFX],SHF=[130,170,210][GFX];
{const z=(l,n,h,b,nb)=>{l.castShadow=true;l.shadow.mapSize.set(n,n);const q=l.shadow.camera;q.left=q.bottom=-h;q.right=q.top=h;q.near=1;q.far=520;l.shadow.bias=b;l.shadow.normalBias=nb};
 z(sun,[1024,2048,3072][GFX],SHN,-.00022,.035);z(sunFar,[1024,2048,2048][GFX],SHF,-.0006,.3);sunFar.shadow.autoUpdate=false}
S.add(sun,sun.target,sunFar,sunFar.target);
torch.angle=.56;torch.penumbra=.85;torch.distance=62;torch.decay=1.35;torch.color.setRGB(1,.93,.8);
// na qualidade alta a lanterna projeta sombra: um pouco fora do olho, para a sombra aparecer
if(GFX>1){torch.castShadow=true;torch.position.set(.3,-.24,-.1);const s=torch.shadow;s.mapSize.set(1024,1024);s.camera.near=1.1;s.bias=-.0012;s.normalBias=.03;s.autoUpdate=false}
const dayD=v3(),dayL=v3(0,1,0);let shHalf=SHN;
const _z=v3(),_x=v3(),_y=v3(),_p=v3(),_f=v3();
// encaixa o centro do mapa de sombra na grade de texels, no espaço da luz: a sombra não treme quando o jogador anda
function fitShadow(l,cx,cy,cz,half){const n=l.shadow.mapSize.x,tx=2*half/n;_z.copy(dayL);_x.set(0,1,0).cross(_z).normalize();_y.crossVectors(_z,_x);_p.set(cx,cy,cz);
 const a=Math.round(_p.dot(_x)/tx)*tx,b=Math.round(_p.dot(_y)/tx)*tx,c=_p.dot(_z);_p.set(0,0,0).addScaledVector(_x,a).addScaledVector(_y,b).addScaledVector(_z,c);
 l.target.position.copy(_p);l.position.copy(_p).addScaledVector(_z,260);l.target.updateMatrixWorld();l.updateMatrixWorld()}
const farC=v3(1e9,0,0),farL=v3();let farOff=[],farScan=0;
function shadowsFit(now){cam.getWorldDirection(_f);const fl_=Math.hypot(_f.x,_f.z)||1,gx=cam.position.x,gz_=cam.position.z,gy=heightAt(gx,gz_),up=Math.max(0,cam.position.y-gy-6),h=SHN+Math.ceil(up/8)*8;
 if(h!==shHalf){shHalf=h;const q=sun.shadow.camera;q.left=q.bottom=-h;q.right=q.top=h;q.updateProjectionMatrix()}
 const k=h*.62/fl_*Math.min(1,fl_*2);fitShadow(sun,gx+_f.x*k,gy,gz_+_f.z*k,h);sun.shadow.normalBias=.035*h/SHN;
 if(GFX<2)sun.shadow.autoUpdate=(shTick^=1)===1;
 // cascata distante: só refaz quando o jogador andou ou o sol girou o bastante
 if(Math.hypot(gx-farC.x,gz_-farC.z)>SHF*.22||farL.dot(dayL)<.99972){farC.set(gx,0,gz_);farL.copy(dayL);fitShadow(sunFar,gx,gy,gz_,SHF);
  if(now>farScan){farScan=now+9000;farOff=[];S.traverse(o=>{if(o.castShadow&&o.isMesh&&!o.isInstancedMesh){if(o.isSkinnedMesh){farOff.push(o);return}const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()<1.4)farOff.push(o)}})}
  farGo=1}}
const farList=[sunFar];let shTick=0,farGo=0;
{const o0=R.shadowMap.render;R.shadowMap.render=function(l,s,c){if(farGo&&s===S){farGo=0;sunFar.shadow.needsUpdate=true;const off=farOff.filter(o=>o.castShadow);for(const o of off)o.castShadow=false;const gv=gun.visible,zs=typeof Z=='undefined'?[]:Z,zv=[];gun.visible=false;for(const z of zs){zv.push(z.visible);z.visible=false}
  o0.call(R.shadowMap,farList,s,c);for(const o of off)o.castShadow=true;gun.visible=gv;zs.forEach((z,i)=>z.visible=zv[i])}o0.call(R.shadowMap,l,s,c)}}

// ===== reflexos / luz ambiente: PMREM do próprio céu, feito aos pedaços e copiado para uma textura fixa (nenhum material recompila) =====
const envS=new THREE.Scene();envS.background={};
{const m=new THREE.Mesh(skyM.geometry,new THREE.ShaderMaterial({uniforms:domeU,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:DOMEF+`varying vec3 vD;uniform vec3 uGr;
void main(){vec3 d=normalize(vD),c;if(d.y>0.){vec4 k=clouds(d);c=skyBase(d)*(1.-k.a)+k.rgb;c=mix(c,fogDir(d),exp(-d.y*uHz));}else c=mix(fogDir(d),uGr,smoothstep(0.,-.18,d.y));
 gl_FragColor=vec4(min(c,vec3(12.)),1.);
 #include <encodings_fragment>
}`,side:THREE.BackSide,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false,fog:false}));m.scale.setScalar(5);m.frustumCulled=false;envS.add(m)}
const pmrem=new THREE.PMREMGenerator(R);let envRT=null,envBk=null,envStep=-1,envT=0,envKey=1e9;
const envCopy=fsMat({t:V(null)},'uniform sampler2D t;varying vec2 vUv;void main(){gl_FragColor=texture2D(t,vUv);}');
const PSG=[0,1/128,1/64,1/32,1/16,.125,.215,.35,.446,.526,.582],PF=(1+Math.sqrt(5))/2,PAX=[[1,1,1],[-1,1,1],[1,1,-1],[-1,1,-1],[0,PF,1/PF],[0,PF,-1/PF],[1/PF,0,PF],[-1/PF,0,PF],[PF,1/PF,0],[-PF,1/PF,0]].map(a=>v3(...a));
function envAdvance(all){do{
 if(envStep==0){pmrem._pingPongRenderTarget=pmrem._pp;pmrem._sceneToCubeUV(envS,.1,100,envBk)}
 else if(envStep<11){const a=R.autoClear;R.autoClear=false;pmrem._blur(envBk,envStep-1,envStep,Math.sqrt(PSG[envStep]**2-PSG[envStep-1]**2),PAX[(envStep-1)%10]);if(envStep>5&&envStep<10){envStep++;pmrem._blur(envBk,envStep-1,envStep,Math.sqrt(PSG[envStep]**2-PSG[envStep-1]**2),PAX[(envStep-1)%10])}R.autoClear=a}
 else{envCopy.uniforms.t.value=envBk.texture;fsq(envCopy,envRT);envStep=-2}
 envStep++}while(all&&envStep>=0);R.setRenderTarget(null)}
function envInit(){envRT=pmrem.fromScene(envS,0,.1,100);pmrem._cleanup=()=>{};const a=pmrem._allocateTargets();envBk=a;pmrem._pp=pmrem._pingPongRenderTarget;envRT.viewport.set(0,0,envRT.width,envRT.height);envRT.scissorTest=false;S.environment=envRT.texture}

// ===== ciclo do dia =====
const DKF=[[0,.1],[30,1.1],[80,2.1],[110,3.04],[121,3.32],[135,3.9],[160,5.4],[180,6.3832]];
// brilho-alvo do céu e exposição por altura do sol (seno); o olho "se adapta" ao entardecer
const LTG=[[-1,.0],[-.2,.0],[-.12,.022],[-.05,.075],[0,.17],[.08,.33],[.2,.5],[.45,.62],[1,.64]];
const lerpT=(T,x)=>{let i=1;while(i<T.length-1&&x>T[i][0])i++;const a=T[i-1],b=T[i],k=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));return a[1]+(b[1]-a[1])*k};
S.fog=new THREE.Fog(0xffffff,40,430);
const bio={grama:1,floresta:0,neve:0,pantano:0,deserto:0};let bioInit=0;const bmix=(g,f,n,p,d)=>bio.grama*g+bio.floresta*f+bio.neve*n+bio.pantano*p+bio.deserto*d;
const rS=[0,0,0],rN=[0,0,0],rO=[0,0,0],rZ=[0,0,0],rM=[0,0,0],sunT=[1,1,1];let EXPO=.8,skyLumA=.5,atmT=0;
const _amb=new THREE.Color(),_gnd=new THREE.Color(),_sc=new THREE.Color(),MOONC=[.56,.70,1];
function dayUpdate(dt,now){
 if(CFG.theme)dcyc=TMT[CFG.theme-1];else if(!paused)dcyc=(dcyc+dt*DLEN/CFG.cyc)%DLEN;
 let i=0;while(i<DKF.length-2&&dcyc>=DKF[i+1][0])i++;
 const k0=DKF[i],k1=DKF[i+1],a=k0[1]+(k1[1]-k0[1])*Math.min(1,Math.max(0,(dcyc-k0[0])/(k1[0]-k0[0]))),sa=Math.sin(a),ca=Math.cos(a);
 dayD.set(-.631*sa+.557*ca,.65*sa,-.423*sa-.83*ca).normalize();const y=dayD.y;
 NIGHT=1-sstep(-.12,.13,y);const nt=1-sstep(-.17,.0,y),px=P.position.x,pz=P.position.z;
 {const b=biomeAt(px,pz),k=bioInit?1-Math.exp(-dt*.8):1;bioInit=1;for(const q in bio)bio[q]+=((b[q]||0)-bio[q])*k}
 MIE=bmix(1.1,1.2,1.5,2.4,2.8);
 // atmosfera em JS: horizonte contra o sol, de lado e do outro lado, zênite e meio do céu
 const sy=Math.max(-.35,Math.min(.999,y));
 skyRay(rS,.05,.42,sy);skyRay(rN,.05,1.57,sy);skyRay(rO,.05,2.9,sy);skyRay(rZ,1.5,0,sy);skyRay(rM,.7,1.9,sy);
 const la=(lum(rN)+lum(rO)+2*lum(rM)+lum(rZ))/5,gain=lerpT(LTG,y)/Math.max(la,1e-7);domeU.uGain.value=y>-.2?Math.min(gain,4e4):0;const G=domeU.uGain.value;
 if(lutM.uniforms.uSy.value!==sy||lutM.uniforms.uMie.value!==MIE){lutM.uniforms.uSy.value=sy;lutM.uniforms.uMie.value=MIE;fsq(lutM,lutRT);R.setRenderTarget(null)}
 // luz principal: sol de dia, lua à noite
 _tsun(0,6360.3,Math.sqrt(1-Math.min(1,sy*sy)),Math.max(sy,.012));const tm=Math.max(_ts[0],1e-4),day=y>-.02;
 for(let j=0;j<3;j++)sunT[j]=Math.pow(Math.max(_ts[j],1e-5)/tm,.72);{const l=1-sstep(.05,.4,y);sunT[1]*=1-(ca<0?.24:.12)*l;sunT[2]*=1-(ca<0?.38:-.1)*l}
 const sI=3.1*Math.pow(sstep(-.03,.42,y),.55)*bmix(1,.95,.85,.72,1.05),mI=.78*sstep(.03,.2,-y);
 dayL.copy(dayD);if(!day)dayL.negate();if(dayL.y<.13){dayL.y=.13;dayL.normalize()}
 if(day){sun.color.setRGB(sunT[0],sunT[1],sunT[2]);sun.intensity=sI}else{sun.color.setRGB(MOONC[0],MOONC[1],MOONC[2]);sun.intensity=mI}
 // névoa: cor do próprio horizonte, com tom e alcance por zona
 const lo=(1-sstep(.05,.38,y))*(1-nt),ds=ca<0?1:0,tr=bmix(1.02,.98,1.02,.95,1.13)*(1+(.06+.08*ds)*lo),tg=bmix(.965,.985,.985,.985,.97)*(1-(.13+.05*ds)*lo),tb=bmix(1.02,.98,1.05,.86,.72)*(1+(.16-.12*ds)*lo),nr=nt*.036,ng=nt*.056,nb=nt*.098;
 S.fog.color.setRGB((rN[0]*.55+rO[0]*.45)*G*tr+nr,(rN[1]*.55+rO[1]*.45)*G*tg+ng,(rN[2]*.55+rO[2]*.45)*G*tb+nb);
 const moonK=nt*.05;zzB.x=rS[0]*G*tr*1.05+nr+moonK*.6;zzB.y=rS[1]*G*tg*1.05+ng+moonK*.8;zzB.z=rS[2]*G*tb*1.05+nb+moonK;
 {const m=Math.max(zzB.x,zzB.y,zzB.z),c=m>1.25?(1.25+(m-1.25)*.35)/m:1;zzB.x*=c;zzB.y*=c;zzB.z*=c}
 const gl_=y>-.13?dayD:_y.copy(dayD).negate();zzA.x=gl_.x;zzA.y=gl_.y;zzA.z=gl_.z;
 const vis=bmix(1,.8,.5,.42,.6)*(.76+.24*sstep(-.1,.4,y));S.fog.near=6+26*vis;S.fog.far=[400,560,620][GFX]*vis;zzB.w=.0065;
 zzC.x=(bio.pantano*.05+bio.floresta*.006+bio.neve*.004)*(.6+.6*NIGHT)+.004*sstep(.35,.02,Math.abs(y));zzC.y=.55;zzC.w=cam.far;
 const D=domeU;D.uSun.value.copy(dayD);D.uMoon.value.copy(dayD).negate();D.uGl.value.set(zzA.x,zzA.y,zzA.z);D.uFC.value.copy(S.fog.color);D.uFS.value.setRGB(zzB.x,zzB.y,zzB.z);D.uHz.value=5+15*vis;D.uNt.value=nt;D.uTint.value.setRGB((1+(tr-1)*.4)*(1+.06*lo*ds),(1+(tg-1)*.4)*(1-.03*lo),1+(tb-1)*.4);
 D.uSunC.value.set(sunT[0],sunT[1],sunT[2]).multiplyScalar(sstep(-.03,.06,y));
 // ambiente: média do céu + chão iluminado
 const ar=(rM[0]*.5+rZ[0]*.2+rN[0]*.3)*G+nt*.026,ag=(rM[1]*.5+rZ[1]*.2+rN[1]*.3)*G+nt*.042,ab=(rM[2]*.5+rZ[2]*.2+rN[2]*.3)*G+nt*.078;_amb.setRGB(ar,ag,ab);
 const gd=sun.intensity*Math.max(dayL.y,0)*.8;_gnd.setRGB(bmix(.11,.07,.62,.07,.42)*(gd*sun.color.r+ar),bmix(.12,.085,.66,.08,.31)*(gd*sun.color.g+ag),bmix(.07,.045,.72,.05,.19)*(gd*sun.color.b+ab));D.uGr.value.copy(_gnd);
 const hk=.5+.8*lo+.75*nt;hemi.intensity=1;hemi.color.copy(_amb).multiplyScalar(hk);hemi.groundColor.copy(_gnd).multiplyScalar(hk);
 // nuvens e montanhas recebem a mesma luz
 _tsun(0,6362,Math.sqrt(1-Math.min(1,sy*sy)),sy);const cs=y>-.09?1:0,cl=Math.max(_ts[0],1e-4),cI=1.5*Math.pow(sstep(-.1,.4,y),.6);
 D.uCS.value.setRGB((cs?Math.pow(_ts[0]/cl,.8)*cI:0)+nt*.05,(cs?Math.pow(_ts[1]/cl,.8)*cI*(1-(ds?.25:.15)*lo):0)+nt*.066,(cs?Math.pow(_ts[2]/cl,.8)*cI*(1+(ds?.12:.3)*lo):0)+nt*.1);
 D.uCAm.value.copy(_amb).multiplyScalar(.95);D.uCAm.value.lerp(_sc.setScalar(lum([ar,ag,ab])),.45);
 cloudL.copy(y>-.09?dayD:D.uMoon.value);cloudL.y=Math.max(cloudL.y,.12);cloudL.normalize();uCv.value+=(bmix(.47,.55,.66,.7,.35)-uCv.value)*(skyInit?Math.min(1,dt*.35):1);
 mtU.uL.value.copy(dayL);mtU.uLC.value.copy(sun.color).multiplyScalar(sun.intensity*.8);mtU.uAm.value.copy(_amb);mtU.uVs.value=1/Math.pow(vis,1.35);
 EXPO=(.68+.87*nt+.31*lo)*(1+(bmix(1,1.08,.70,1.06,.80)-1)*(1-.55*nt));if(!GFX)R.toneMappingExposure=EXPO;
 const tn=sstep(.3,1,NIGHT);torch.intensity=playing?3.9*tn:0;if(GFX>1)torch.shadow.autoUpdate=torch.intensity>.02;
 if(typeof lampGl!='undefined')for(const l of lampGl)if(l.material){l.material.opacity=NIGHT;l.visible=NIGHT>.03}
 zzD.w=now/1000}
function skyFollow(){}

// ===== clima por zona =====
const weather=[];
{const PV=`attribute vec4 aR;uniform vec3 uB;uniform vec3 uV;uniform vec3 uC;uniform float uT;uniform float uSz;uniform float uH;uniform float uIn;uniform float uSw;uniform float uAm;varying float vA;varying float vR;
void main(){vec3 p=position*uB+uV*uT*(.7+.6*aR.x);p+=vec3(sin(uT*(.6+aR.y)+aR.z*40.),sin(uT*.7*(1.+aR.x)+aR.y*30.)*.4,cos(uT*(.5+aR.x)+aR.w*40.))*uSw;
 p=mod(p-uC+uB*.5,uB)-uB*.5;vec4 m=viewMatrix*vec4(p+uC,1.);gl_Position=projectionMatrix*m;float l=length(p);vR=aR.w;vec3 e=1.-smoothstep(vec3(.36),vec3(.5),abs(p/uB));
 vA=uAm*e.x*e.y*e.z*smoothstep(.35,1.2,l)*mix(1.,smoothstep(6.,11.,l),uIn);float s=uSz*(.55+.9*aR.z)*projectionMatrix[1][1]*uH*.5/max(-m.z,.1);vA*=min(1.,s/1.4);gl_PointSize=clamp(s,1.4,40.);if(aR.y>uAm*1.05)gl_Position=vec4(2.,2.,2.,1.);}`;
 const mk=(n,box,o)=>{n=Math.round(n*[.4,1,1.5][GFX]);const a=new Float32Array(n*3),b=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=Math.random();for(let i=0;i<b.length;i++)b[i]=Math.random();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));g.setAttribute('aR',new THREE.BufferAttribute(b,4));
  const m=new THREE.ShaderMaterial({uniforms:{uB:V(v3(...box)),uV:V(v3(...o.v)),uC:V(v3()),uT:V(0),uSz:V(o.s),uH:V(720),uIn:V(0),uSw:V(o.sw),uAm:V(0),uK:V(new THREE.Color())},vertexShader:PV,fragmentShader:o.f||`varying float vA;varying float vR;uniform vec3 uK;void main(){vec2 p=gl_PointCoord*2.-1.;float a=1.-dot(p,p);if(a<=0.)discard;gl_FragColor=vec4(uK,vA*${o.a}*smoothstep(0.,${o.e||'.7'},a));
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`,transparent:true,depthWrite:false,fog:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending});
  const q=new THREE.Points(g,m);q.frustumCulled=false;q.visible=false;q.renderOrder=5;S.add(q);weather.push({q,u:m.uniforms,w:o.w,c:o.c})};
 const L=k=>(c)=>{c.copy(_amb).multiplyScalar(k[3]);c.r+=sun.color.r*sun.intensity*k[4];c.g+=sun.color.g*sun.intensity*k[4];c.b+=sun.color.b*sun.intensity*k[4];c.r*=k[0];c.g*=k[1];c.b*=k[2]};
 mk(5200,[30,15,30],{v:[1.3,-1.8,.7],s:.05,sw:.35,a:'.95',w:()=>sstep(.25,.8,bio.neve),c:L([.95,.97,1,1.1,.22])}); // neve
 mk(900,[30,9,30],{v:[4.6,.12,2.1],s:.028,sw:.5,a:'.42',w:()=>sstep(.25,.8,bio.deserto),c:L([.85,.64,.42,.9,.3])}); // poeira do deserto
 mk(420,[18,7,18],{v:[.25,.05,.12],s:.014,sw:.6,a:'.6',w:()=>Math.max(bio.floresta,bio.grama*.35,bio.pantano*.6)*(1-NIGHT*.8),c:L([1,.93,.7,.6,.4])}); // pólen e poeira suspensa
 mk(110,[44,3,44],{v:[.18,.02,.1],s:.075,sw:1.3,a:'1.',w:()=>Math.max(bio.pantano,bio.floresta*.8)*sstep(.6,1,NIGHT),add:1,c:c=>c.setRGB(1.6,2.6,.5),f:`varying float vA;varying float vR;uniform vec3 uK;uniform float uT;void main(){vec2 p=gl_PointCoord*2.-1.;float a=max(0.,1.-dot(p,p));a*=a*a;gl_FragColor=vec4(uK,vA*a*pow(.5+.5*sin(uT*(1.+vR)+vR*50.),4.));
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`}); // vaga-lumes
 // folhas caindo na floresta
 const n=[40,90,140][GFX],g=new THREE.InstancedBufferGeometry(),a=new Float32Array(n*3),b=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=Math.random();for(let i=0;i<b.length;i++)b[i]=Math.random();
 g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aP',new THREE.InstancedBufferAttribute(a,3));g.setAttribute('aR',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=n;
 const m=new THREE.ShaderMaterial({uniforms:{uC:V(v3()),uT:V(0),uIn:V(0),uAm:V(0),uK:V(new THREE.Color()),uH:V(1)},vertexShader:`attribute vec3 aP;attribute vec4 aR;uniform vec3 uC;uniform float uT;uniform float uIn;uniform float uAm;varying vec2 vU;varying vec3 vK;varying float vA;
void main(){vec3 B=vec3(26.,12.,26.),p=aP*B+vec3(.7,-.75-.5*aR.x,.35)*uT;float w=uT*(1.4+aR.y*1.6)+aR.z*40.;p.xz+=vec2(sin(w),cos(w*.8))*.45;p=mod(p-uC+B*.5,B)-B*.5;
 float s=.032+.03*aR.w,A=w*1.3,C=w*.9+aR.x*6.;vec3 q=vec3(position.x*.55,position.y,0.)*s;q.yz=mat2(cos(A),sin(A),-sin(A),cos(A))*q.yz;q.xz=mat2(cos(C),sin(C),-sin(C),cos(C))*q.xz;
 float l=length(p);vA=uAm*smoothstep(.5,1.4,l)*(1.-smoothstep(9.,12.5,l))*mix(1.,smoothstep(6.,10.,l),uIn);vU=position.xy;vK=mix(vec3(.30,.13,.035),mix(vec3(.42,.27,.06),vec3(.13,.17,.04),step(.6,aR.z)),aR.w)*(.6+.4*abs(cos(A)));gl_Position=projectionMatrix*viewMatrix*vec4(p+uC+q,1.);}`,
 fragmentShader:`varying vec2 vU;varying vec3 vK;varying float vA;uniform vec3 uK;void main(){if(abs(vU.x)>1.-vU.y*vU.y||vA<.35)discard;gl_FragColor=vec4(vK*uK*(1.-.35*step(abs(vU.x),.08)),1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`,side:THREE.DoubleSide,fog:false});const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.visible=false;S.add(q);weather.push({q,u:m.uniforms,w:()=>sstep(.3,.8,bio.floresta),c:L([1,1,1,1,.45])})}
let roofT=0,roof=0;const roofR=new THREE.Raycaster(v3(),v3(0,1,0),.3,40);
function weatherUpdate(dt,now){if(now>roofT){roofT=now+350;roofR.ray.origin.copy(cam.position);let h=0;try{h=roofR.intersectObjects(solid,false).length}catch(e){}roof=h?1:0}
 for(const w of weather){const a=w.w();w.q.visible=a>.03;if(!w.q.visible)continue;const u=w.u;u.uAm.value=a;u.uT.value=(now/1000)%3000;u.uC.value.copy(cam.position);u.uIn.value+=(roof-u.uIn.value)*Math.min(1,dt*4);u.uH.value=ppH;w.c(u.uK.value)}}

// ===== pós-processamento =====
let ppH=720,ppW=1280,RS=1,rtS=null,rtL=null,rtAO=null,rtAO2=null,rtR1=null,rtR2=null,blo=[];
const uS=V(new THREE.Vector2(1,1)),HD={type:THREE.HalfFloatType};
const UVC='uniform vec2 uS;uniform vec2 uE;varying vec2 vUv;vec2 cl(vec2 u){return clamp(u,uE*.5,uS-uE*.5);}\n';
const pU=o=>Object.assign({t:V(null),uS,uE:V(new THREE.Vector2())},o||{});
const bdM=fsMat(pU({uK:V(1)}),UVC+`uniform sampler2D t;uniform float uK;vec3 f(float x,float y){vec3 c=min(texture2D(t,cl(vUv*uS+vec2(x,y)*uE)).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(uK,uK*2.6,l)/(1.+l*.12);}
void main(){gl_FragColor=vec4((f(-1.,-1.)+f(1.,-1.)+f(-1.,1.)+f(1.,1.))*.25,1.);}`);
const dnM=fsMat(pU(),UVC+`uniform sampler2D t;vec3 f(vec2 o){return texture2D(t,cl(vUv*uS+o*uE)).rgb;}
void main(){gl_FragColor=vec4(f(vec2(0.))*.2+(f(vec2(-1.))+f(vec2(1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.)))*.2,1.);}`);
const upM=fsMat(pU({uK:V(1)}),UVC+`uniform sampler2D t;uniform float uK;vec3 f(float x,float y){return texture2D(t,cl(vUv*uS+vec2(x,y)*uE)).rgb;}
void main(){gl_FragColor=vec4((f(-1.,0.)+f(1.,0.)+f(0.,1.)+f(0.,-1.)+2.*(f(-.6,-.6)+f(.6,.6)+f(-.6,.6)+f(.6,-.6)))/12.*uK,1.);}`,{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const LINZ='uniform vec2 uNF;float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}';
const uNF=V(new THREE.Vector2());
const aoM=GFX>1&&fsMat(pU({uNF,uP:V(new THREE.Vector2())}),UVC+LINZ+`uniform sampler2D t;uniform vec2 uP;
vec3 vp(vec2 u){float z=lz(textureLod(t,cl(u*uS),0.).r);return vec3((u*2.-1.)*uP*z,-z);}
void main(){vec3 p=vp(vUv);if(-p.z>75.||-p.z<1.3){gl_FragColor=vec4(1.,min(-p.z/90.,1.),0.,1.);return;}
 vec2 e=uE/uS;vec3 a=vp(vUv+vec2(e.x,0.))-p,b=p-vp(vUv-vec2(e.x,0.)),c=vp(vUv+vec2(0.,e.y))-p,d=p-vp(vUv-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float r=.9,o=0.,ph=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec2 k=min(vec2(r/-p.z)/uP*.5,vec2(.12));
 for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,g=ph+f*15.7;vec3 s=vp(vUv+vec2(cos(g),sin(g))*k*f)-p;float l=length(s)+1e-4;o+=max(0.,dot(s/l,n)-.12)*smoothstep(r*1.5,r*.3,l);}
 gl_FragColor=vec4(pow(clamp(1.-o/12.*2.6,0.,1.),1.4),min(-p.z/90.,1.),0.,1.);}`);
const abM=GFX>1&&fsMat(pU(),UVC+`uniform sampler2D t;void main(){vec2 c=texture2D(t,cl(vUv*uS)).rg;float s=c.r,w=1.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=texture2D(t,cl(vUv*uS+(vec2(float(i),float(j))-1.5)*uE)).rg;float k=step(abs(q.g-c.g),.004+c.g*.06);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
const rayA=GFX>1&&fsMat(pU({d:V(null)}),UVC+`uniform sampler2D t;uniform sampler2D d;void main(){vec2 u=cl(vUv*uS);vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(min(c,vec3(3.))*step(.99999,texture2D(d,u).r),1.);}`);
const rayB=GFX>1&&fsMat(pU({uC:V(new THREE.Vector2())}),UVC+`uniform sampler2D t;uniform vec2 uC;void main(){vec2 u=vUv,s=(uC-u)/26.*.85;u+=s*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 a=vec3(0.);float w=1.;for(int i=0;i<26;i++){a+=textureLod(t,cl(clamp(u,0.,1.)*uS),0.).rgb*w;w*=.955;u+=s;}gl_FragColor=vec4(a/15.,1.);}`);
// composição: exposição, bloom, ACES, correção de cor, sRGB (uma única vez); luminância no alfa para o FXAA
const cmM=fsMat(pU({b:V(null),ao:V(null),ry:V(null),uX:V(1),uBl:V(.1),uRy:V(0),uSh:V(v3()),uHi:V(v3(1,1,1)),uSat:V(1.08),uAsp:V(1.7)}),UVC+`uniform sampler2D t;uniform sampler2D b;uniform sampler2D ao;uniform sampler2D ry;uniform float uX;uniform float uBl;uniform float uRy;uniform vec3 uSh;uniform vec3 uHi;uniform float uSat;
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec2 u=cl(vUv*uS);vec3 c=texture2D(t,u).rgb;
 #ifdef AO
 vec2 a=texture2D(ao,u).rg;c*=mix(1.,mix(a.r,1.,smoothstep(.3,.8,a.g)),.9);if(uRy>0.)c+=texture2D(ry,u).rgb*uRy;
 #endif
 c+=texture2D(b,u).rgb*uBl;vec2 q=vUv-.5;c*=1.-.42*smoothstep(.14,.7,dot(q,q)*1.35);
 c=aces(max(c,0.)*uX/.6);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c+=uSh*(1.-l)*(1.-l)*.5;c*=mix(vec3(1.),uHi,l);
 c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c=mix(c,c*c*(3.-2.*c),.16);
 gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`,GFX>1?{defines:{AO:1}}:{});
const fxM=fsMat(pU(),UVC+`uniform sampler2D t;vec4 g(vec2 u){return texture2D(t,cl(u));}
void main(){vec2 u=vUv*uS,e=uE;vec4 M=g(u),N4=g(u+vec2(0.,e.y)),S4=g(u-vec2(0.,e.y)),E4=g(u+vec2(e.x,0.)),W4=g(u-vec2(e.x,0.));float m=M.a,n=N4.a,s=S4.a,E=E4.a,w=W4.a,hi=max(m,max(max(n,s),max(E,w))),lo=min(m,min(min(n,s),min(E,w))),r=hi-lo;vec3 c=M.rgb;
 if(r>max(.035,hi*.11)){float nw=g(u+vec2(-e.x,e.y)).a,ne=g(u+e).a,sw=g(u-e).a,se=g(u+vec2(e.x,-e.y)).a;
  float eh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*E),ev=abs(nw+ne-2.*n)+2.*abs(w+E-2.*m)+abs(sw+se-2.*s);bool H=eh>=ev;
  float l1=H?s:w,l2=H?n:E,g1=abs(l1-m),g2=abs(l2-m),st=H?e.y:e.x;bool s1=g1>=g2;if(s1)st=-st;float la=.5*((s1?l1:l2)+m),gs=.25*max(g1,g2);
  vec2 q=u,o=H?vec2(e.x,0.):vec2(0.,e.y);if(H)q.y+=st*.5;else q.x+=st*.5;vec2 a=q-o,b=q+o;float da=g(a).a-la,db=g(b).a-la;bool ra=abs(da)>=gs,rb=abs(db)>=gs;
  for(int i=0;i<5;i++){float k=i<1?1.5:i<3?2.:i<4?3.:6.;if(!ra){a-=o*k;da=g(a).a-la;ra=abs(da)>=gs;}if(!rb){b+=o*k;db=g(b).a-la;rb=abs(db)>=gs;}if(ra&&rb)break;}
  float d1=H?u.x-a.x:u.y-a.y,d2=H?b.x-u.x:b.y-u.y;bool dd=d1<d2;float po=-min(d1,d2)/(d1+d2)+.5;bool ok=((dd?da:db)<0.)!=(m<la);po=ok?po:0.;
  float av=(2.*(n+s+E+w)+nw+ne+sw+se)/12.,sb=clamp(abs(av-m)/r,0.,1.);sb=sb*sb*(3.-2.*sb);po=max(po,sb*sb*.6);vec2 f=u;if(H)f.y+=po*st;else f.x+=po*st;c=g(f).rgb;}
 else{vec3 k=(N4.rgb+S4.rgb+E4.rgb+W4.rgb)*.25;c+=clamp((c-k)*.35,-.03,.03);}
 c+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;gl_FragColor=vec4(c,1.);}`);
function ppSize(){const s=R.getDrawingBufferSize(new THREE.Vector2());ppW=s.x;ppH=s.y;if(!GFX)return;for(const r of [rtS,rtL,rtAO,rtAO2,rtR1,rtR2,...blo])if(r)r.dispose();
 const w=s.x,h=s.y,dt=new THREE.DepthTexture(w,h,THREE.UnsignedIntType),o={type:THREE.HalfFloatType,depthBuffer:true};
 rtS=GFX>1?new THREE.WebGLMultisampleRenderTarget(w,h,Object.assign({minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,stencilBuffer:false},o)):mkRT(w,h,o);rtS.depthTexture=dt;if(GFX>1)rtS.samples=4;
 rtL=mkRT(w,h);blo=[];let a=w>>1,b=h>>1;for(let i=0;i<4;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);blo.push(mkRT(a,b,HD))}
 if(GFX>1){rtAO=mkRT(w>>1,h>>1);rtAO2=mkRT(w>>1,h>>1);rtR1=mkRT(w>>2,h>>2,HD);rtR2=mkRT(w>>2,h>>2,HD)}}
onResize(ppSize);
function vpS(r){r.viewport.set(0,0,Math.ceil(r.width*RS),Math.ceil(r.height*RS))}
function pass(m,src,dst,tex_){const u=m.uniforms;u.t.value=tex_||src.texture;u.uE.value.set(1/src.width,1/src.height);if(dst)vpS(dst);fsq(m,dst)}
const _sp=v3();
function postChain(now){uS.value.set(RS,RS);uNF.value.set(cam.near,cam.far);
 bdM.uniforms.uK.value=1.15/Math.max(EXPO,.8);pass(bdM,rtS,blo[0]);for(let i=1;i<4;i++)pass(dnM,blo[i-1],blo[i]);
 for(let i=3;i>0;i--){upM.uniforms.uK.value=.85;pass(upM,blo[i],blo[i-1])}
 const c=cmM.uniforms;if(GFX>1){const e=cam.projectionMatrix.elements;aoM.uniforms.uP.value.set(1/e[0],1/e[5]);pass(aoM,rtS,rtAO,rtS.depthTexture);pass(abM,rtAO,rtAO2);c.ao.value=rtAO2.texture;
  _sp.copy(dayD).multiplyScalar(300).add(cam.position).project(cam);cam.getWorldDirection(_f);const f=_f.dot(dayD),k=sstep(.35,.8,f)*sstep(-.02,.06,dayD.y);c.uRy.value=k*.16;
  if(k>0){rayA.uniforms.d.value=rtS.depthTexture;pass(rayA,rtS,rtR1);rayB.uniforms.uC.value.set(_sp.x*.5+.5,_sp.y*.5+.5);pass(rayB,rtR1,rtR2);c.ry.value=rtR2.texture}}
 const y=dayD.y,go=sstep(-.12,.02,y)*(1-sstep(.1,.4,y));c.b.value=blo[0].texture;c.uX.value=EXPO;c.uBl.value=.16;
 c.uSh.value.set(.0+.006*go,.002,.010+.004*NIGHT);c.uHi.value.set(1.012+.02*go,1.,.985-.03*go);c.uSat.value=1.14-.14*NIGHT+.02*go;
 pass(cmM,rtS,rtL);pass(fxM,rtL,null)}

// ===== resolução dinâmica (só jogando, com histerese) =====
let drT=0,drN=0,drL=0,drLow=0,drHi=0,drF0=0,drLock=0;
function dynRes(now){const d=now-drL;drL=now;if(!playing||paused||d>400){drT=drN=0;return}drT+=d;if(++drN,drT<1000)return;const fps=drN*1000/drT;drT=drN=0;
 if(fps<35){drLow++;drHi=0}else if(fps>52){drHi++;drLow=0}else{drLow=Math.max(0,drLow-1);drHi=0}
 if(now<drLock)return;
 // se já reduziu bastante e não ganhou nada, o gargalo é o processador: devolve a nitidez e tenta de novo só daqui a pouco
 let n=RS;if(drLow>=3){if(RS>.99)drF0=fps;else if(RS<.82&&fps<drF0*1.07){drLock=now+45000;n=.95;drLow=0}if(!drLock||now>drLock){n=Math.max(.75,RS-.07);drLow=1}}else if(drHi>=8){n=Math.min(1,RS+.05);drHi=3}
 if(n!==RS){RS=n;if(!GFX){R.setPixelRatio(pxBase()*RS);R.setSize(innerWidth,innerHeight,false);ppH=cv.height}}}

let skyInit=0,clCv=.5;
function cloudAll(){clTile=0;clLs.copy(cloudL);clCv=uCv.value;for(let i=0;i<3;i++){clOff[clK].copy(windNow);cloudTiles(CLT*CLT)}} // troca brusca de horário (menu): refaz tudo de uma vez
// chamado pelo game.js no fim de cada quadro
function renderFrame(dt,now){
 zzD.x=cam.position.x;zzD.y=cam.position.y;zzD.z=cam.position.z;zzC.z+=((heightAt(P.position.x,P.position.z)||0)-zzC.z)*(skyInit?Math.min(1,dt*2):1);
 windNow.addScaledVector(wind,dt*.0022);
 if(!skyInit){skyInit=1;cv.style.filter='none';const v=$('vg');if(v&&GFX)v.style.opacity=0;cloudAll()}else if(cloudL.dot(clLs)<.86||Math.abs(uCv.value-clCv)>.2)cloudAll();else cloudTiles(2);clCv+=(uCv.value-clCv)*Math.min(1,dt);
 {const D=domeU,a=(clK+1)%3,b=(clK+2)%3;D.uCA.value=clRT[a].texture;D.uCB.value=clRT[b].texture;D.uMx.value=clTile/(CLT*CLT);D.uOA.value.subVectors(windNow,clOff[a]);D.uOB.value.subVectors(windNow,clOff[b])}
 if(!envRT)envInit();
 {const key=dayD.y*40+bio.neve*6+bio.deserto*3+bio.pantano*1.5;if(envStep<0&&Math.abs(key-envKey)>.35&&now>envT){const j=Math.abs(key-envKey)>6;envKey=key;envT=now+900;envStep=0;if(j)envAdvance(true)}if(envStep>=0)envAdvance(false)}
 starM.uniforms.uT.value=now/1000%1000;starM.uniforms.uPx.value=Math.max(1,ppH/720);
 {const t=dcyc*.012,c=Math.cos(t),s=Math.sin(t);starM.uniforms.uRot.value.set(c,0,s,s*.35,.937,-c*.35,-s*.937,.35,c*.937)}
 shadowsFit(now);weatherUpdate(dt,now);dynRes(now);
 if(!GFX){R.setRenderTarget(null);R.render(S,cam);return}
 if(!rtS)ppSize();vpS(rtS);R.setRenderTarget(rtS);R.render(S,cam);postChain(now);R.setRenderTarget(null)}
