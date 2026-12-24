// Núcleo: renderizador, cena, utilitários, carregamento e ganchos. Só o integrador edita este arquivo.
const $=id=>document.getElementById(id),pick=a=>a[Math.random()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a);
const CFG={mouse:100,move:100,theme:0,cyc:180,gfx:-1};
try{const j=JSON.parse(localStorage.getItem('zz_cfg')||'{}');for(const k in CFG)if(typeof j[k]=='number'&&isFinite(j[k]))CFG[k]=j[k]}catch(e){}
// primeira vez: vídeo integrado começa na qualidade baixa
if(CFG.gfx<0){CFG.gfx=1;try{const g=document.createElement('canvas').getContext('webgl'),e=g.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';if(/Intel|Radeon\(TM\) Graphics|Radeon\(TM\) \d10M|Vega|SwiftShader|Mali|Adreno/i.test(n))CFG.gfx=0;const x=g.getExtension('WEBGL_lose_context');x&&x.loseContext()}catch(e){}}
const _qs=new URLSearchParams(location.search);if(_qs.has('gfx'))CFG.gfx=+_qs.get('gfx');
CFG.theme=Math.max(0,Math.min(4,CFG.theme|0));CFG.cyc=Math.max(60,Math.min(600,CFG.cyc));CFG.gfx=Math.max(0,Math.min(2,CFG.gfx|0));
// GFX: 0 baixo, 1 médio, 2 alto (fixo durante a sessão)
const GFX=CFG.gfx;
// resolução interna limitada por orçamento de pixels, para telas grandes não derrubarem o FPS
const pxBase=()=>Math.min(devicePixelRatio,2,Math.sqrt([.5e6,.72e6,2.1e6][GFX]/Math.max(1,innerWidth*innerHeight)));
const cv=$('c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});R.setPixelRatio(pxBase());R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.9;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
// varyings 'flat' no Direct3D custam uma etapa extra por triângulo; esta convenção evita isso (mesma imagem, pois a face inteira tem o mesmo valor)
{const e=R.getContext().getExtension('WEBGL_provoking_vertex');if(e)e.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL)}
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.05,900);cam.rotation.order='YXZ';
// ganchos: onLoad(nome,async fn) baixa assets; onBuild(ordem,nome,fn) monta o mundo; onUpdate(fn(dt,now)) por quadro; onResize(fn(w,h))
const _load=[],_build=[],_upd=[],_rsz=[];
const onLoad=(n,f)=>_load.push({n,f}),onBuild=(o,n,f)=>_build.push({o,n,f}),onUpdate=f=>_upd.push(f),onResize=f=>_rsz.push(f);
function rs(){R.setPixelRatio(pxBase());R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();_rsz.forEach(f=>f(innerWidth,innerHeight))}addEventListener('resize',rs);
const col=h=>new THREE.Color(h).convertSRGBToLinear();
const M=c=>new THREE.MeshStandardMaterial({color:col(c),roughness:.88}),GL=()=>new THREE.MeshStandardMaterial({color:col(0x0f1722),roughness:.08,metalness:.9});
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tex=(c,rx,ry)=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t};
const obs=[],solid=[],fp=[],wm=[GL(),new THREE.MeshBasicMaterial({color:col(0xffc266)})];
const cast=(g)=>g.traverse(o=>{o.castShadow=true});
const b64=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer};
// carregadores (sempre use estes, nunca fetch direto)
let _bytes=0;
// na versão do link os assets vêm agrupados em .json (window.PACOTES); no repositório são arquivos comuns
const _pac=window.PACOTES?Promise.all(PACOTES.map(p=>fetch(p).then(r=>{if(!r.ok)throw Error('pacote '+p);return r.json()}))).then(l=>Object.assign({},...l)):null;
const pacBuf=async url=>{const m=_pac&&await _pac;return m&&m[url]?b64(m[url]):null};
const loadTex=async(url,o={})=>{const b=await pacBuf(url);return _loadTex(b?URL.createObjectURL(new Blob([b],{type:'image/'+url.split('.').pop().replace('jpg','jpeg')})):url,o)};
const _loadTex=(url,o)=>new Promise((ok,no)=>new THREE.TextureLoader().load(url,t=>{t.encoding=o.srgb?THREE.sRGBEncoding:THREE.LinearEncoding;if(o.repeat!==0){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.setScalar(o.repeat||1)}t.anisotropy=Math.min([2,4,8][GFX],R.capabilities.getMaxAnisotropy());ok(t)},undefined,()=>no(Error('textura '+url))));
const _models={};
const loadModel=url=>_models[url]||(_models[url]=new Promise((ok,no)=>{const l=new THREE.GLTFLoader();l.register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);p.textureLoader.setCrossOrigin('anonymous');return{name:'zz_img'}});const er=e=>no(Error('modelo '+url+' '+(e&&e.message||e)));pacBuf(url).then(b=>b?l.parse(b,'',ok,er):l.load(url,ok,undefined,er)).catch(er)}));
// colisão: obs={x,z,w,d,h?,r?,y?}: meia-largura w, meia-profundidade d, h altura a partir do chão, r rotação em Y, y0 base livre (vão embaixo)
const _cell=8,_grid=new Map();let _gn=0;
function _gridAdd(o){const e=o.r?Math.hypot(o.w,o.d):0,hw=(e||o.w)+1.5,hd=(e||o.d)+1.5;for(let a=Math.floor((o.x-hw)/_cell);a<=Math.floor((o.x+hw)/_cell);a++)for(let b=Math.floor((o.z-hd)/_cell);b<=Math.floor((o.z+hd)/_cell);b++){const k=a*4096+b;let q=_grid.get(k);q||_grid.set(k,q=[]);q.push(o)}}
function blocked(x,z,r,y){y=y||0;if(Math.abs(x)>H-4||Math.abs(z)>H-4)return true;if(deepWater(x,z))return true;while(_gn<obs.length)_gridAdd(obs[_gn++]);const q=_grid.get(Math.floor(x/_cell)*4096+Math.floor(z/_cell));if(!q)return false;for(const o of q){if(y>=(o.h||99))continue;let dx=x-o.x,dz=z-o.z;if(o.r){const c=Math.cos(o.r),s=Math.sin(o.r),t=dx*c-dz*s;dz=dx*s+dz*c;dx=t}if(Math.abs(dx)<o.w+r&&Math.abs(dz)<o.d+r)return true}return false}
// distância até o chão ao longo de um raio (Infinity se não bate)
function groundHit(o,d,max){for(let t=1;t<max;t+=1){if(o.y+d.y*t<heightAt(o.x+d.x*t,o.z+d.z*t)){let a=t-1,b=t;for(let i=0;i<6;i++){const m=(a+b)/2;o.y+d.y*m<heightAt(o.x+d.x*m,o.z+d.z*m)?b=m:a=m}return b}}return Infinity}
// geometria por primitivas
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_c=new THREE.Color();
function mg(parts){const ps=[],ns=[],cs=[];for(const p of parts){const g=p[0].clone();_q.setFromEuler(_e.set(p[2][0],p[2][1],p[2][2]));_m.compose(new THREE.Vector3(p[1][0],p[1][1],p[1][2]),_q,new THREE.Vector3(...(p[3]||[1,1,1])));g.applyMatrix4(_m);const n=g.toNonIndexed(),a=n.attributes.position.array,b=n.attributes.normal.array;_c.set(p[4]);let fk=1;for(let i=0;i<a.length;i+=3){if(i%9==0)fk=.88+Math.random()*.24;ps.push(a[i],a[i+1],a[i+2]);ns.push(b[i],b[i+1],b[i+2]);cs.push(_c.r*fk,_c.g*fk,_c.b*fk)}}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3));o.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));return o}
const C=(a,b,h,s)=>new THREE.CylinderGeometry(a,b,h,s||7),Sp=r=>new THREE.SphereGeometry(r,10,8),Bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),pt=(g,x,y,z,c,r,s)=>[g,[x,y,z],r||[0,0,0],s,c];
const LT=(pr,ps,pl)=>new THREE.LatheGeometry(pr.map(p=>new THREE.Vector2(p[0],p[1])),14,ps||0,pl||6.2832);
const PI2=Math.PI/2,dk=(c,k)=>{_c.set(c);return _c.multiplyScalar(k).getHex()};
const glowT=new THREE.CanvasTexture(cvs(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,240,200,1)');g.addColorStop(.25,'rgba(255,170,90,.55)');g.addColorStop(1,'rgba(255,120,60,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}));
const glow=(s,fog)=>{const p=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,fog:fog,depthWrite:false,blending:THREE.AdditiveBlending}));p.scale.set(s,s,1);return p};
