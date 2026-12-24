// Veículos abandonados: carrega o manifesto window.VEIC (v1, v2), monta as cenas do mapa e desenha com instâncias + LOD.
// VEIC_POS: {x,z,r,w,d,cat} de cada veículo (w,d = meias-medidas no chão, r = rotação em Y, igual a obs).
const VEIC_POS=[];
(()=>{
const MOD=[],INST=[],ALL=['grama','floresta','neve','pantano','deserto'];
const DIST0=[14,42,70][GFX],TRI0=[40000,130000,300000][GFX],HAS=p=>GFX>=p;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));

// ---------- ruído de sujeira (r nuvem larga, g manchas finas, b riscos verticais) ----------
const ruido=(()=>{const n=128,d=new Uint8Array(n*n*4);let s=77;const rn=()=>(s=(s*16807)%2147483647)/2147483647;
  const oct=(px,py)=>{const L=new Float32Array(px*py).map(rn);return(x,y)=>{const u=x/n*px,v=y/n*py,i=u|0,j=v|0,a=u-i,b=v-j,A=a*a*(3-2*a),B=b*b*(3-2*b),g=(p,q)=>L[(q%py)*px+p%px];return lerp(lerp(g(i,j),g(i+1,j),A),lerp(g(i,j+1),g(i+1,j+1),A),B)}};
  const a=[oct(4,4),oct(8,8),oct(16,16),oct(32,32)],b=[oct(16,16),oct(32,32),oct(64,64)],c=[oct(64,3),oct(32,2)];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;d[i]=255*(a[0](x,y)*.5+a[1](x,y)*.27+a[2](x,y)*.15+a[3](x,y)*.08);d[i+1]=255*(b[0](x,y)*.45+b[1](x,y)*.3+b[2](x,y)*.25);d[i+2]=255*(c[0](x,y)*.6+c[1](x,y)*.4);d[i+3]=255}
  const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
const uRuido={value:ruido};

// ---------- material: sujeira, ferrugem, cobertura da zona e lataria amassada, tudo por instância ----------
// iFx = sujeira, ferrugem, cobertura (1.x neve, 2.x areia, 3.x folhas/limo; fração = quanto), semente
// iAm = batida: x,z do centro (espaço do modelo), raio, profundidade
function sujar(m,tipo){m.defines=Object.assign(m.defines||{},{['ZV_'+tipo]:1});
  m.onBeforeCompile=s=>{s.uniforms.zR=uRuido;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 iFx;attribute vec4 iAm;varying vec4 vFx;varying vec4 vLp;')
     .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      float zAm=0.;vec3 zNo=vec3(sin(position.y*9.+position.x*5.),sin(position.z*8.+position.x*7.),sin(position.x*8.+position.y*6.));
      if(iAm.w>0.){zAm=smoothstep(iAm.z,0.,distance(position.xz,iAm.xy))*smoothstep(.2,.55,position.y);objectNormal=normalize(objectNormal+zNo*zAm*.55);}`)
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      if(zAm>0.){transformed.xz-=normalize(iAm.xy)*zAm*iAm.w*(.7+.3*zNo.x);transformed.y+=zAm*iAm.w*.12*zNo.y;}
      vFx=iFx;vLp=vec4(position,(mat3(instanceMatrix)*normal).y);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D zR;varying vec4 vFx;varying vec4 vLp;float zSu=0.;')
     .replace('#include <map_fragment>',`
      #ifdef ZV_MASC
       vec4 zX=mapTexelToLinear(texture2D(map,vUv));float zM=texture2D(roughnessMap,vUv).r;vec3 zT=diffuse;
       #if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
        zT*=vColor.rgb;
       #endif
       diffuseColor=vec4(zX.rgb*mix(vec3(1.),zT,zM),opacity);
      #else
       #include <map_fragment>
      #endif`)
     .replace('#include <color_fragment>',`
      #ifndef ZV_MASC
       #include <color_fragment>
      #endif
      vec2 zP=vec2(vLp.z+.6*vLp.x,vLp.y+.5*vLp.x-.12*vLp.z)+vFx.w*7.;
      vec3 zA=texture2D(zR,zP*.21).rgb,zB=texture2D(zR,zP*1.3+.37).rgb;
      float zBx=smoothstep(1.05,.1,vLp.y),zFe=0.,zUp=smoothstep(.25,.95,vLp.w);
      #ifndef ZV_VIDRO
       float zq=zA.r*.62+zB.g*.38+zBx*.09;float zl=.78-vFx.y*.36;zFe=smoothstep(zl,zl+.05,zq)*step(.02,vFx.y);
       #ifdef ZV_RESTO
        zFe*=.5;
       #endif
       diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085,.026,.01),vec3(.30,.105,.032),zB.r*zB.g*2.2),zFe*.93);
       diffuseColor.rgb*=1.-.35*smoothstep(zl-.06,zl,zq)*(1.-zFe)*step(.02,vFx.y);
      #endif
      float zRi=smoothstep(.5,.75,texture2D(zR,vec2(vLp.z*.35+vLp.x*.3,vLp.y*.12)+vFx.w).b);
      zSu=vFx.x*(zBx*(.55+.9*zB.g)+zUp*(.18+.5*zA.r)+zRi*.1+.12)*(.45+zA.r);
      #ifdef ZV_VIDRO
       zSu*=.62;
      #endif
      zSu=clamp(zSu,0.,.92);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.105,.078,.05),vec3(.2,.155,.105),zB.r),zSu);
      if(vFx.z>1.){float zt=floor(vFx.z),zk=fract(vFx.z);
       float zc=smoothstep(.62-.5*zk,.8-.42*zk,vLp.w*.62+(zA.r-.5)*.8+(zB.g-.5)*.35+.08)*min(1.,zk*2.);
       #ifdef ZV_VIDRO
        zc*=.75;
       #endif
       vec3 zC=zt<1.5?vec3(.74,.79,.86):zt<2.5?mix(vec3(.36,.24,.125),vec3(.5,.35,.2),zB.r):mix(vec3(.05,.07,.02),vec3(.17,.095,.035),smoothstep(.45,.6,zB.r));
       if(zt>2.5)zc*=smoothstep(.42,.56,zB.g);
       diffuseColor.rgb=mix(diffuseColor.rgb,zC,zc);zSu=max(zSu,zc);}
      zSu=max(zSu,zFe);`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.93,zSu);')
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-zSu;')
     .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef CLEARCOAT\nmaterial.clearcoat*=1.-min(1.,zSu*1.15);\n#ifdef ZV_MASC\nmaterial.clearcoat*=zM;\n#endif\n#endif')};
  return m}
const masc=(m,v)=>v.mascara||(m.name=='pintura'&&/\/civis\//.test(v.url));
const ehVidro=m=>/vidro|glass|window|windsh|janela/i.test(m.name)||(m.transparent&&m.opacity<.9);
function mkMat(m,v,lod){const pt=(v.pintura||[]).includes(m.name),lata=pt||m.name=='pintura',vd=!pt&&ehVidro(m),mil=v.cat=='militar'||v.cat=='trator',base={name:m.name,map:m.map||null,normalMap:lod?null:m.normalMap||null,roughnessMap:m.roughnessMap||null,metalnessMap:m.metalnessMap||null,aoMap:null,vertexColors:m.vertexColors,side:m.side,color:m.color.clone(),roughness:m.roughness,metalness:m.metalness,alphaTest:m.alphaTest||0};
  if(m.emissive&&(m.emissiveMap||m.emissive.r+m.emissive.g+m.emissive.b>0)){base.emissive=m.emissive.clone();base.emissiveMap=m.emissiveMap}
  let r;
  if(vd&&m.map){r=new THREE.MeshStandardMaterial({name:m.name,map:m.map,color:m.color.clone(),transparent:m.transparent,opacity:m.opacity,depthWrite:!m.transparent,roughness:.09,metalness:0,envMapIntensity:1.6,side:m.side,vertexColors:m.vertexColors});sujar(r,'VIDRO')}
  else if(vd){r=new THREE.MeshStandardMaterial({name:m.name,color:col(0x10161b),roughness:.045,metalness:.05,envMapIntensity:1.5,side:m.side});sujar(r,'VIDRO')}
  else if(lata&&!mil&&HAS(1)&&!lod){r=new THREE.MeshPhysicalMaterial({...base,clearcoat:.9,clearcoatRoughness:.1});if(!m.metalnessMap)r.metalness=Math.max(.35,Math.min(.6,m.metalness));if(!m.roughnessMap)r.roughness=Math.max(.36,m.roughness);sujar(r,'PINTURA')}
  else{r=new THREE.MeshStandardMaterial(base);if(pt&&!m.roughnessMap)r.roughness=mil?.78:.4;if(pt&&!m.metalnessMap)r.metalness=mil?.15:.45;sujar(r,pt?'PINTURA':'RESTO')}
  if(r.normalMap&&m.normalScale)r.normalScale.copy(m.normalScale);
  if(r.roughnessMap&&r.map&&masc(m,v))r.defines.ZV_MASC=1;if(pt)r.color.setRGB(1,1,1);
  r.userData.pt=pt;return r}

// ---------- achata um GLB: uma geometria por material ----------
function achata(sc,v,lod){sc.updateMatrixWorld(true);const by=new Map(),p=V3(),nm=new THREE.Matrix3();
  sc.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;const m=Array.isArray(o.material)?o.material[0]:o.material,k=m.name+'|'+(m.map?m.map.uuid:'')+'|'+m.color.getHex()+'|'+!!m.vertexColors;
    let q=by.get(k);if(!q)by.set(k,q={m,pos:[],nor:[],uv:[],cor:[],idx:[],n:0});
    const g=o.geometry,A=g.attributes;if(!A.normal)g.computeVertexNormals();const ler=a=>{const z=a.array||a.data.array,e=a.normalized?(z instanceof Int8Array?1/127:z instanceof Uint8Array?1/255:z instanceof Int16Array?1/32767:1/65535):1;return(i,c)=>(c==0?a.getX(i):c==1?a.getY(i):c==2?a.getZ(i):a.getW(i))*e};
    const P=ler(A.position),N=ler(g.attributes.normal),U=A.uv&&ler(A.uv),K=A.color&&ler(A.color);nm.getNormalMatrix(o.matrixWorld);
    for(let i=0;i<A.position.count;i++){p.set(P(i,0),P(i,1),P(i,2)).applyMatrix4(o.matrixWorld);q.pos.push(p.x,p.y,p.z);p.set(N(i,0),N(i,1),N(i,2)).applyMatrix3(nm).normalize();q.nor.push(p.x,p.y,p.z);U?q.uv.push(U(i,0),U(i,1)):q.uv.push(0,0);if(m.vertexColors)K?q.cor.push(K(i,0),K(i,1),K(i,2)):q.cor.push(1,1,1)}
    const I=g.index,c=I?I.count:A.position.count,fl=o.matrixWorld.determinant()<0;for(let i=0;i<c;i+=3){const a=I?I.getX(i):i,b=I?I.getX(i+1):i+1,d=I?I.getX(i+2):i+2;q.idx.push(q.n+a,q.n+(fl?d:b),q.n+(fl?b:d))}q.n+=A.position.count});
  return[...by.values()].map(q=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(q.uv,2));if(q.cor.length)g.setAttribute('color',new THREE.Float32BufferAttribute(q.cor,3));g.setIndex(q.idx);return{g,m:mkMat(q.m,v,lod),t:q.idx.length/3}})}
// perfil do veículo: 3 caixas (frente, meio, trás) para barrar tiros
function perfil(parts,dim){const z0=-dim[2]/2,N=12,h=new Float32Array(N),b=new Float32Array(N).fill(9),w=new Float32Array(N),wb=new Float32Array(N),hb=new Float32Array(N);
  for(const{g}of parts){const p=g.attributes.position.array,I=g.index.array;for(let i=0;i<I.length;i+=3)for(let u=0;u<=4;u++)for(let v=0;v<=4-u;v++){const a=u/4,c=v/4,e=1-a-c,f=k=>p[I[i]*3+k]*a+p[I[i+1]*3+k]*c+p[I[i+2]*3+k]*e,k=cl(((f(2)-z0)/dim[2]*N)|0,0,N-1),y=f(1);if(y>h[k])h[k]=y;if(y<b[k])b[k]=y;w[k]=Math.max(w[k],Math.abs(f(0)));if(y<dim[1]*.72){wb[k]=Math.max(wb[k],Math.abs(f(0)));hb[k]=Math.max(hb[k],y)}}}
  // rotor, pás e outras peças finas bem mais largas que o corpo não contam
  const lar=Math.max(...w)>1.6*wb.slice().sort()[N>>1]&&dim[0]>3.6;if(lar){w.set(wb);h.set(hb)}
  let best=null;const cst=(i,j)=>{let M=0,s=0;for(let k=i;k<j;k++)M=Math.max(M,h[k]);for(let k=i;k<j;k++)s+=M-h[k];return[s,M]};
  for(let i=1;i<N-1;i++)for(let j=i+1;j<N;j++){const A=cst(0,i),B=cst(i,j),C=cst(j,N),s=A[0]+B[0]+C[0];if(!best||s<best.s-.001)best={s,c:[[0,i,A[1]],[i,j,B[1]],[j,N,C[1]]]}}
  return best.c.map(([i,j,H])=>{let W=.1;for(let k=i;k<j;k++)W=Math.max(W,w[k]);return{z:z0+(i+j)/2*dim[2]/N,d:(j-i)*dim[2]/N,h:Math.max(.2,H-.12),w:Math.min(W,dim[0]/2)*1.9,lar}})}

onLoad('veículos',()=>Promise.all((window.VEIC||[]).map(async v=>{try{
  const[a,b]=await Promise.all([loadModel(v.url),v.urlLod?loadModel(v.urlLod).catch(()=>null):null]);
  const l0=achata(a.scene,v,0),l1=b?achata(b.scene,v,1):l0;delete _models[v.url];delete _models[v.urlLod];
  if(!l0.length)throw Error('modelo vazio');
  const bx=new THREE.Box3();l0.forEach(p=>{p.g.computeBoundingBox();bx.union(p.g.boundingBox)});const s=bx.getSize(V3());
  MOD.push({v,cat:v.cat||'carro',dim:[s.x,s.y,s.z],box:bx,lv:[l0,l1],tri:l0.reduce((n,p)=>n+p.t,0),caixas:null,uso:0,inst:[]})
 }catch(e){console.warn('Veículo ignorado: '+v.id,e.message||e)}})).then(()=>{const o=(window.VEIC||[]).map(v=>v.id);MOD.sort((a,b)=>o.indexOf(a.v.id)-o.indexOf(b.v.id))}));

// ---------- escolha de modelo e de cor ----------
// modelos pesados são marcantes: no máximo 2 de cada (1 helicóptero)
const cabe=m=>m.uso<(m.v.id=='helicoptero'?1:/\/pesados\//.test(m.v.url)?2:99);
const zonaDe=(x,z)=>{const b=biomeAt(x,z);let k='grama';for(const n of ALL)if(b[n]>b[k])k=n;return k};
function escolhe(cats,zona,x,z,lote){let L=[];for(const c of cats.split('|')){L=MOD.filter(m=>m.cat==c&&m.v.id!='helicoptero'&&cabe(m)&&(lote||m.v.id!='coberto')&&(!zona||!m.v.zonas||m.v.zonas.includes(zona)));if(!L.length)L=MOD.filter(m=>m.cat==c&&m.v.id!='helicoptero'&&cabe(m)&&(lote||m.v.id!='coberto'));if(L.length&&srnd()<.75)break}
  if(!L.length)L=MOD.filter(m=>cats.split('|').includes(m.cat)&&m.v.id!='helicoptero'&&cabe(m)&&(lote||m.v.id!='coberto'));if(!L.length)return null;
  let b=null,bs=1e9;for(const m of L){let s=(m.uso+srnd(0,.9))/(m.v.peso||1);if(x!==undefined)for(const I of m.inst)s+=2.2*cl(1-Math.hypot(I.x-x,I.z-z)/34);if(s<bs){bs=s;b=m}}return b}
const PINT={civil:[0xe9e9e6,0xdcdcd8,0xb9bcbf,0x9a9ea3,0x6c7074,0x3b3e42,0x17181a,0x1c1d20,0x7c1d1a,0x9c2b22,0x1f3a63,0x2e5a86,0x27463a,0xb8a888,0x5e4632,0x7e8b8f],vivo:[0xc9a227,0xd8d4c6,0x2d5f8a,0x9c3a24,0x3c6b4a,0xcfd3d4],mil:[0x4b5138,0x555a40,0x3f4532],milA:[0xa08a62,0x94805c],trator:[0x2f6a35,0x9c2f22,0xc07a1e,0x2a5a94]};
function corDe(m,zona){const c=m.v.cores;if(c&&c.length)return col(spick(c));if(!(m.v.pintura||[]).length)return col(0xffffff);if(m.cat=='militar')return col(spick(zona=='deserto'?PINT.milA:PINT.mil));if(m.cat=='emergencia')return col(0xf0f0ec);if(m.cat=='trator')return col(spick(PINT.trator));return col(spick(/onibus|caminhao|barco|moto/.test(m.cat)?PINT.vivo:PINT.civil))}

// ---------- pose no relevo ----------
const vF=V3(),vR=V3(),vU=V3(),mA=new THREE.Matrix4(),mB=new THREE.Matrix4(),v0=V3();
// tomb: 0 em pé, 1/-1 deitado de lado, 2 de teto
function pose(m,x,z,r,o){const[lg,al,cp]=m.dim,t=o.tomb||0,s=Math.sin(r),c=Math.cos(r),lat=Math.abs(t)==1?al/2:lg*.42,lon=cp*.31,H=(a,b)=>heightAt(x+c*a-s*b,z-s*a-c*b);
  const h1=H(-lat,lon),h2=H(lat,lon),h3=H(-lat,-lon),h4=H(lat,-lon),sp=(h1+h2-h3-h4)/(4*lon),sr=(h2+h4-h1-h3)/(4*lat);
  vF.set(-s,sp+(o.pitch||0),-c).normalize();vR.set(c,sr+(o.roll||0),-s);vU.crossVectors(vR,vF).normalize();vR.crossVectors(vF,vU);
  const M=new THREE.Matrix4().makeBasis(vR,vU,vF.negate());let y=(h1+h2+h3+h4)/4;
  // em cima de lombada: nenhuma roda enterrada demais
  y=Math.max(y,Math.max(h1,h2,h3,h4)-.13)-(o.afunda||0)-.015;let cx=0,fw=lg/2,fd=cp/2,alt=al;
  if(t){mB.makeRotationZ(t==2?Math.PI-.07:t*(PI2+.06));let mn=9,ax=9,bx=-9,ay=0;for(const p of m.lv[1]){const a=p.g.attributes.position.array;for(let i=0;i<a.length;i+=3){v0.set(a[i],a[i+1],a[i+2]).applyMatrix4(mB);mn=Math.min(mn,v0.y);ay=Math.max(ay,v0.y);ax=Math.min(ax,v0.x);bx=Math.max(bx,v0.x)}}
    fw=(bx-ax)/2;alt=ay-mn;mB.premultiply(mA.makeTranslation(-(ax+bx)/2,-mn-.05,0));M.multiply(mB)}
  M.premultiply(mA.makeTranslation(x,o.y!==undefined?o.y:y,z));return{M,fw,fd,alt,y}}

// ---------- ocupação ----------
const cantos=(x,z,r,w,d)=>{const c=Math.cos(r||0),s=Math.sin(r||0);return[[-w,-d],[w,-d],[w,d],[-w,d]].map(p=>[x+p[0]*c+p[1]*s,z-p[0]*s+p[1]*c])};
function cruza(A,B){for(const Q of[A,B])for(let i=0;i<2;i++){const ex=Q[i+1][0]-Q[i][0],ez=Q[i+1][1]-Q[i][1],nx=ez,nz=-ex;let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of A){const t=p[0]*nx+p[1]*nz;a0=Math.min(a0,t);a1=Math.max(a1,t)}for(const p of B){const t=p[0]*nx+p[1]*nz;b0=Math.min(b0,t);b1=Math.max(b1,t)}if(a1<b0||b1<a0)return false}return true}
function livre(x,z,r,w,d,o={}){const mg=o.folga===undefined?.35:o.folga,C=cantos(x,z,r,w+mg,d+mg),R0=Math.hypot(w,d)+mg;
  if(Math.hypot(x,z)<14+R0||Math.abs(x)>H-6-R0||Math.abs(z)>H-6-R0)return false;
  if(!o.agua)for(const p of C.concat([[x,z]]))if(deepWater(p[0],p[1])||heightAt(p[0],p[1])<WATER_Y+.1)return false;
  if(o.foraRua)for(const p of C)if(roadDist(p[0],p[1])<-.4)return false;
  for(const q of VEIC_POS)if(Math.hypot(q.x-x,q.z-z)<R0+Math.hypot(q.w,q.d)&&cruza(C,cantos(q.x,q.z,q.r,q.w,q.d)))return false;
  for(const q of LOTS)if(Math.hypot(q.x-x,q.z-z)<R0+Math.hypot(q.w,q.d)+2&&cruza(C,cantos(q.x,q.z,q.r||0,q.w+.4,q.d+.4)))return false;
  for(const q of obs)if(Math.hypot(q.x-x,q.z-z)<R0+Math.hypot(q.w,q.d)&&cruza(C,cantos(q.x,q.z,q.r,q.w,q.d)))return false;
  return true}

// ---------- pôr no mundo ----------
const cxG=new THREE.BoxGeometry(1,1,1),cxM=new THREE.MeshBasicMaterial({visible:true}),GRP=new THREE.Group(),DES=new THREE.Group();DES.name='veiculos';
function caixa(M,x,y,z,w,h,d){const b=new THREE.Mesh(cxG,cxM);b.visible=false;b.matrixAutoUpdate=false;b.matrix.copy(M).multiply(mA.makeTranslation(x,y,z)).multiply(mB.makeScale(w,h,d));GRP.add(b);b.updateMatrixWorld(true);solid.push(b);return b}
const fumos=[],luzes=[];
function por(cats,x,z,r,o={}){const zona=o.zona||zonaDe(x,z),bz=biomeAt(x,z)[zona],m=o.mod||(MOD.find(q=>q.v.id==o.id&&cabe(q))||escolhe(cats,zona,x,z));if(!m||INST.length>=60)return null;
  const t=o.tomb||0,w=Math.abs(t)==1?m.dim[1]/2:m.dim[0]/2,d=m.dim[2]/2;if(!o.forca&&!livre(x,z,r,w,d,o))return null;
  const p=pose(m,x,z,r,o);m.uso++;
  const velho=o.velho===undefined?srnd(0,1)**1.6:o.velho,pr=/\/prov\//.test(m.v.url)?1:.4,cb={neve:1,deserto:2,floresta:3,pantano:3}[zona];
  const I={m,mat:p.M,x,z,r,c:V3(x,p.y+p.alt/2,z),rad:Math.hypot(p.fw,p.fd,p.alt/2),cor:corDe(m,zona),fx:[pr*cl(.35+.55*velho+(zona=='pantano'||zona=='deserto'?.2:0)),pr*cl(velho*1.05-.18+(zona=='pantano'?.15:0)),cb?cb+cl((.45+.45*velho+srnd(-.1,.1))*sstep(.35,.75,bz),0,.98):0,srnd()],am:o.am?[o.am[0]*m.dim[0]/2,o.am[1]*m.dim[2]/2,o.am[2],o.am[3]]:[0,0,0,0],lv:-1,d:0,p,o};
  if(velho>.6)I.cor.lerp(new THREE.Color(.25,.23,.2),.25*velho);
  INST.push(I);m.inst.push(I);VEIC_POS.push({x,z,r,w:p.fw,d:p.fd,cat:m.cat});  m.caixas=m.caixas||perfil(m.lv[1],m.dim);if(m.caixas[0].lar&&!t)for(const c of m.caixas)obs.push({x:x+Math.sin(r)*c.z,z:z+Math.cos(r)*c.z,w:c.w/2,d:c.d/2,h:Math.max(1.4,c.h),r});else obs.push({x,z,w:p.fw,d:p.fd,h:Math.max(1.4,p.alt),r});
  for(const c of m.caixas)caixa(p.M,0,c.h/2+.08,c.z,c.w,c.h,c.d);
  if(o.fumo)fumos.push({p:V3(0,m.dim[1]*.52,-m.dim[2]*.36).applyMatrix4(p.M),k:o.fumo});
  if(o.luz&&(o.luz!='sirene'||m.cat=='emergencia'))luzes.push({I,t:o.luz});
  return I}
// ponto da estrada mais próximo, com a direção da pista
function naRua(x,z){let b=1e9,k=null;for(const r of ROADS)for(let i=1;i<r.p.length;i++){const a=r.p[i-1],c=r.p[i],vx=c[0]-a[0],vz=c[1]-a[1],L=Math.hypot(vx,vz),t=cl(((x-a[0])*vx+(z-a[1])*vz)/(L*L)),px=a[0]+vx*t,pz=a[1]+vz*t,d=Math.hypot(x-px,z-pz);if(d<b){b=d;k={x:px,z:pz,dx:vx/L,dz:vz/L,w:r.w,d:d-r.w}}}return k}
const rumo=(dx,dz)=>Math.atan2(-dx,-dz);
// veículo na rua perto de (x,z), seguindo (hx,hz); lado>0 = direita do sentido
function rua(cats,x,z,hx,hz,lado,giro,o){const n=naRua(x,z);let dx=n.dx,dz=n.dz;if(dx*hx+dz*hz<0){dx=-dx;dz=-dz}return por(cats,n.x-dz*lado,n.z+dx*lado,rumo(dx,dz)+giro,o)}

// ---------- decalques que acompanham o relevo (sombra de contato, óleo, frenagem, cacos) ----------
const dcP=[],dcU=[],dcA=[],dcI=[];
function decal(x,z,r,w,d,q,al,nx=3,nz=6,lift=.035){const c=Math.cos(r),s=Math.sin(r),b=dcP.length/3,u0=(q%2)*.5,v0=q<2?.5:0;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const a=(i/nx*2-1)*w,e=(j/nz*2-1)*d,X=x+a*c+e*s,Z=z-a*s+e*c;dcP.push(X,heightAt(X,Z)+lift,Z);dcU.push(u0+.004+i/nx*.492,v0+.004+(1-j/nz)*.492);dcA.push(al)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=b+j*(nx+1)+i;dcI.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}}
const dcTex=()=>{const c=cvs(1024,1024,x=>{x.clearRect(0,0,1024,1024);let s=5;const rn=()=>(s=(s*16807)%2147483647)/2147483647;
  // 0: sombra de contato (cima esq.)
  const im=x.createImageData(512,512);for(let j=0;j<512;j++)for(let i=0;i<512;i++){const u=Math.abs(i/255.5-1),v=Math.abs(j/255.5-1),a=Math.max(0,u-.45)/.55,b=Math.max(0,v-.62)/.38,k=Math.max(0,1-Math.hypot(a,b));im.data[(j*512+i)*4+3]=255*k*k*(3-2*k)*.78}x.putImageData(im,0,0);
  // 1: óleo (cima dir.)
  for(let i=0;i<26;i++){const a=rn()*6.28,d=rn()*rn()*170,px=768+Math.cos(a)*d,py=256+Math.sin(a)*d,r=20+rn()*70*(1-d/200),g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(6,5,4,.55)');g.addColorStop(.75,'rgba(8,6,5,.4)');g.addColorStop(1,'rgba(8,6,5,0)');x.fillStyle=g;x.fillRect(512,0,512,512)}
  // 2: frenagem (baixo esq.)
  x.save();x.beginPath();x.rect(4,516,504,504);x.clip();for(const px of[70,392])for(let i=0;i<900;i++){const y=520+rn()*500,f=Math.min(1,(y-512)/160)*Math.min(1,(1024-y)/60);x.fillStyle='rgba(9,9,10,'+(.045*f*(.4+rn()))+')';x.fillRect(px+(rn()+rn())*24,y,2+rn()*7,20+rn()*70)}x.restore();
  // 3: cacos de vidro e plástico (baixo dir.)
  for(let i=0;i<900;i++){const a=rn()*6.28,d=Math.pow(rn(),.7)*235,px=768+Math.cos(a)*d,py=768+Math.sin(a)*d,t=.8+rn()*rn()*3.4;x.save();x.translate(px,py);x.rotate(rn()*6.28);const k=rn();x.fillStyle=k<.68?`rgba(${170+rn()*70},${200+rn()*50},${205+rn()*45},${.45+rn()*.5})`:k<.8?'rgba(96,16,10,.9)':k<.88?'rgba(120,66,16,.9)':'rgba(18,18,20,.95)';x.beginPath();x.moveTo(-t,-t*.5);x.lineTo(t*.7,-t*.7);x.lineTo(t*.4,t*.8);x.fill();x.restore()}});
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=[2,4,8][GFX];return t};

// ---------- barreiras, cones e sacos de areia ----------
const props={barreira:[],cone:[],saco:[]};
const geoP={barreira:()=>{const s=new THREE.Shape();[[-.3,0],[-.3,.12],[-.16,.36],[-.09,.82],[.09,.82],[.16,.36],[.3,.12],[.3,0]].forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));const g=new THREE.ExtrudeGeometry(s,{depth:2.36,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1});g.translate(0,0,-1.18);g.rotateY(PI2);return g},
 cone:()=>mg([pt(Bx(.38,.04,.38),0,.02,0,0x1c1c1c),pt(C(.13,.16,.2,12),0,.14,0,0xb83a10),pt(C(.09,.13,.16,12),0,.32,0,0xc9c9c4),pt(C(.06,.09,.16,12),0,.48,0,0xb83a10),pt(C(.025,.06,.16,12),0,.64,0,0xb83a10)]),
 saco:()=>{const g=new THREE.SphereGeometry(1,10,7),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*Math.pow(Math.abs(v),.62);p.setXYZ(i,f(p.getX(i))*.33,f(p.getY(i))*.115+.1,f(p.getZ(i))*.2)}g.computeVertexNormals();return g}};
const matP={barreira:()=>new THREE.MeshStandardMaterial({color:col(0x9b978e),roughness:.92}),cone:()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}),saco:()=>new THREE.MeshStandardMaterial({color:col(0x8a7a5a),roughness:1})};
function prop(k,x,z,r,o={}){const y=heightAt(x,z)+(o.y||0);props[k].push(new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,r,o.rz||0,'YXZ')),V3(1,o.sy||1,1)));
  if(k=='barreira'){obs.push({x,z,w:1.2,d:.3,h:.85,r});caixa(props[k][props[k].length-1],0,.42,0,2.36,.8,.3);decal(x,z,r,1.6,.7,0,.75,2,2)}}
function sacos(x,z,r,n){for(let j=0;j<4;j++)for(let i=0;i<n-(j%2);i++){const a=(i-(n-1-(j%2))/2)*.6;prop('saco',x+Math.cos(r)*a,z-Math.sin(r)*a,r+srnd(-.12,.12),{y:j*.19,rz:srnd(-.05,.05)})}
  obs.push({x,z,w:n*.3,d:.25,h:.8,r});caixa(new THREE.Matrix4().compose(V3(x,heightAt(x,z),z),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),r),V3(1,1,1)),0,.4,0,n*.6,.78,.36);decal(x,z,r,n*.36,.6,0,.8,2,2)}

// ---------- as cenas ----------
const CARRO='carro|suv|picape|van|taxi';
function cenas(){
  // 1. fuga para o norte: duas faixas paradas até o bloqueio militar
  for(const f of[-1,1]){let z=-95+(f<0?-2:0);const lista=f<0?['carro','suv','taxi','carro','picape','van','carro']:['suv','carro','onibus','carro','carro','caminhao','carro'];
    for(let i=0;i<lista.length&&z>-152;i++){const m=escolhe(lista[i]+'|carro|suv','grama',f*2,z-2);if(!m)continue;const L=m.dim[2];z-=L/2;const torto=srnd()<.28;
      rua('',naRua(0,z).x,z,0,-1,f*(2+srnd(-.15,.3)),srnd(-.07,.07)+(torto?f*srnd(-.32,-.15):0),{mod:m,folga:.1,velho:srnd(.1,.6),luz:i==1&&f>0?'pisca':i==3&&f<0?'farol':0,fumo:i==4&&f>0?.7:0});z-=L/2+srnd(1.5,3.4)}}
  rua('suv|carro',0,-118,0,-1,7.4,.35,{velho:.4});rua('picape|carro',0,-137,0,-1,-7.6,-.42,{velho:.3,roll:.04});rua('moto',0,-128,0,-1,0,.5,{folga:.05});
  {// 2. bloqueio militar
    const n=naRua(3,-162),r=rumo(-n.dx,-n.dz),lx=-n.dz,lz=n.dx,p=(a,b)=>[n.x+lx*a+n.dx*b,n.z+lz*a+n.dz*b],sg=n.dz>0?-1:1;
    [[-6.6,.1],[-4.1,-.05],[-1.55,.08],[3.4,-.1],[5.95,.06]].forEach(([a,g])=>{const q=p(a,srnd(-.15,.15));prop('barreira',q[0],q[1],r+g)});
    [[0,-3],[2.1,-3.4],[-2.2,-3],[1,1.8]].forEach(([a,b],i)=>{const q=p(a,-b*sg);prop('cone',q[0],q[1],i,i==3?{rx:PI2,y:.16}:{})});
    let q=p(-4.6,7*sg);por('militar',q[0],q[1],r+1.05,{id:'jipe',velho:.35,luz:'farol'});q=p(5.4,8.5*sg);por('militar',q[0],q[1],r-.5,{id:'obuseiro',velho:.3});q=p(-7.5,17*sg);por('caminhao|militar',q[0],q[1],r+.15,{velho:.45});q=p(7.2,-9*sg);por('emergencia|carro',q[0],q[1],r+.35,{id:'viatura',velho:.2,luz:'sirene'});
    q=p(8.4,.8*sg);sacos(q[0],q[1],r-.25,5);q=p(-9.3,.6*sg);sacos(q[0],q[1],r+.3,5);q=p(1.2,15*sg);sacos(q[0],q[1],r+PI2*.9,4)}
  {// 3. batida no cruzamento leste
    const a=por('van|suv|carro',85.6,1.2,rumo(1,.12),{velho:.15,am:[1,-.15,1.7,.5],luz:'pisca',roll:.03,folga:0,forca:0});const w=a?a.p.fw:1;
    por('carro',85.2,1.2+w+2.15,rumo(.1,-1)+.12,{velho:.1,am:[.15,-1,1.5,.62],fumo:1,luz:'farol',forca:1});
    por('carro|suv',78.6,-3,rumo(1,.3),{velho:.2,am:[-.7,-1,1.2,.35]});por('emergencia|van',96.5,-2.3,rumo(-1,.08),{id:'ambulancia',velho:.1,luz:'sirene'});
    decal(85.2,11.6,.1,.95,4.2,2,.9);decal(83.5,2.4,.4,2.6,2.6,3,1,4,4,.045);decal(86.4,4.3,1,1.5,1.5,1,.9,4,4);prop('cone',90,1.6,0);prop('cone',90.4,-.2,1);prop('cone',79.6,4,2,{rx:PI2,y:.16})}
  // 4. ônibus atravessado na avenida oeste, com um carro cravado na lateral
  {const b=por('onibus|caminhao',-52,1.6,.42,{velho:.4,am:[1,.35,1.6,.4],luz:'pisca'});if(b){por('carro',-52+b.p.fw+2.6,.2,rumo(-1,-.16),{velho:.25,am:[0,-1,1.4,.55],fumo:.6,forca:0,folga:-.1});decal(-46.5,1,rumo(-1,-.16),.95,3.4,2,.8);decal(-49.5,.8,.2,2,2,3,1,4,4,.045)}
   por('carro',-66,-2.1,rumo(1,0)+.1,{velho:.5});por('suv|carro',-38,2.1,rumo(-1,0)-.06,{velho:.4})}
  // 5. avenida sul: engavetamento curto e caminhão tombado no acostamento
  rua('carro',0,36,0,1,2.1,.06,{velho:.3});rua('picape|carro',0,44.5,0,1,1.9,-.28,{velho:.3,am:[.5,-1,1.3,.35]});rua('carro',0,66,0,-1,2.2,.1,{velho:.6});
  rua('caminhao|van',0,122,0,1,9,.5,{tomb:1,velho:.45,fumo:.5});decal(-4.5,113,rumo(-.35,1),1,5,2,.6);
  rua('carro|suv',-6,160,0,-1,2,.16,{velho:.6});rua('onibus|caminhao',-7,205,0,-1,-1.6,.3,{velho:.8});
  rua('emergencia|caminhao',0,101,0,1,2.2,-.12,{id:'bombeiros',velho:.3,luz:'sirene'});
  // 5b. helicóptero caído no campo, ainda fumegando; motorhome de quem tentou acampar
  if(MOD.some(m=>m.v.id=='helicoptero'))for(const[x,z]of[[-26,-124],[-34,-134],[-52,-128],[-44,-142],[-62,-150],[-70,-118],[48,-135],[60,-120]])if(por('',x,z,2.2,{id:'helicoptero',folga:.8,velho:.7,roll:.24,pitch:-.16,afunda:.15,foraRua:1,fumo:1.5}))break;
  rua('van|suv',-160,-184,-1,-1,-6.5,1.1,{id:'motorhome',velho:.6,foraRua:1});rua('van|suv',118,128,1,1,-6.2,.8,{id:'motorhome',velho:.8,foraRua:1});
  // 6. avenida norte dentro da cidade e leste
  rua('carro',0,-34,0,1,2.1,-.08,{velho:.4});rua('van|carro',0,-58,0,-1,2,.2,{velho:.3,luz:'farol'});rua('suv|carro',40,0,1,0,2.2,.05,{velho:.35});rua('taxi|carro',60,0,-1,0,2.1,-.35,{velho:.5});
  // 7. zonas: cada uma com os seus
  rua('caminhao|picape',130,2,1,0,2,-.12,{velho:.6});por('militar',158,12.5,1.9,{velho:.7,foraRua:1});
  rua('suv|picape',131,-138,1,-1,1.2,.25,{velho:.3});rua('carro|suv',182,-172,-1,1,5.6,.7,{tomb:-1,velho:.4,foraRua:1});rua('caminhao|van',152,-143,1,-1,-4.8,-.3,{velho:.5,foraRua:1});
  rua('picape|trator',-131,-124,-1,-1,1,-.2,{velho:.6,luz:'farol'});rua('trator|picape',-158,-176,-1,-1,-6,.9,{velho:.7,foraRua:1});rua('van|carro',-146,-158,1,1,4.6,-.5,{velho:1,afunda:.06,foraRua:1});
  rua('carro|picape',132,122,1,1,5.4,.6,{tomb:2,velho:1,pitch:-.13,afunda:.14,foraRua:1});rua('militar|caminhao',166,171,1,1,-5.6,-.4,{velho:.8,foraRua:1});rua('carro|suv',192,190,1,1,0,.2,{velho:1,afunda:.1});rua('moto',118,108,1,1,1.4,.9,{velho:.6});
  rua('picape|carro',-108,136,-1,1,.8,.3,{velho:.8,afunda:.08});rua('trator|van',-108,170,0,1,-6,.4,{velho:.9,foraRua:1,afunda:.08});rua('carro|suv',-124,203,-1,1,5,1.1,{velho:1,afunda:.16,roll:.1,foraRua:1});
  rua('carro',-150,-3,-1,0,-6.4,.5,{tomb:1,velho:.5,foraRua:1});rua('caminhao|van',-196,-8,1,0,2,.08,{velho:.6});rua('carro|suv',210,6,-1,0,2,-.1,{velho:.8});rua('suv|carro',3,-215,0,-1,-6.5,.6,{velho:.4,foraRua:1});
  // 8. barco no lago
  const b=MOD.find(m=>m.cat=='barco')&&escolhe('barco');if(b)for(let a=.6;a<6.8;a+=.4){const d=LAKE.r-13,x=LAKE.x+Math.cos(a)*d,z=LAKE.z+Math.sin(a)*d;if(heightAt(x,z)<WATER_Y-.35||deepWater(x,z)){const I=por('barco',x,z,a+.9,{mod:b,agua:1,forca:1,y:WATER_Y-(b.v.calado||.28),boia:1,velho:.4,zona:'grama'});if(I){I.c.y=WATER_Y+.4;break}}}
  // 9. casas, lojas e galpões
  const lt=LOTS.map(o=>[srnd()+(o.k=='predio'?.35:0),o]).sort((a,b)=>a[0]-b[0]);
  for(const[,o]of lt){const n=naRua(o.x,o.z);let ux=n.x-o.x,uz=n.z-o.z;Math.abs(ux)>Math.abs(uz)?(ux=Math.sign(ux),uz=0):(uz=Math.sign(uz),ux=0);const tx=-uz,tz=ux,rt=Math.abs(Math.round((o.r||0)/PI2))%2,ew=rt?o.d:o.w,ed=rt?o.w:o.d,eu=ux?ew:ed,et=ux?ed:ew;
    const ten=(cats,L)=>{for(const[a,b,g]of L){const m=escolhe(cats,zonaDe(o.x,o.z),o.x,o.z,1);if(!m)return;const lon=g%2?m.dim[0]/2:m.dim[2]/2,la=g%2?m.dim[2]/2:m.dim[0]/2,x=o.x+ux*(eu*a+(a==1?lon+.9:0))+tx*(b*(et+la+.8)),z=o.z+uz*(eu*a+(a==1?lon+.9:0))+tz*(b*(et+la+.8));if(por(cats,x,z,rumo(ux,uz)+g*PI2+srnd(-.05,.05),{mod:m,foraRua:1,velho:srnd()<.35?srnd(.6,1):srnd(.1,.5)}))return 1}};
    const s=srnd()<.5?1:-1,k=srnd();
    if(o.k=='casa'&&k<.62)ten(CARRO,[[.35,s,0],[.35,-s,2],[1,s*.45,2],[1,-s*.45,1]]);
    else if(o.k=='loja'){ten('carro|suv|van',[[1,s*.5,1],[1,-s*.5,2],[.3,s,0]]);if(k<.4)ten('van|picape|moto',[[.2,-s,2],[1,-s*.55,1]])}
    else if(o.k=='galpao')ten('caminhao|trator|van',[[1,s*.5,1],[.2,s,0],[.2,-s,2]]);
    else if(o.k=='predio'&&k<.5)ten(CARRO,[[1,s*.4,1],[1,-s*.5,1],[.3,s,0]])}
}
window.VEIC_DBG={DES,MOD,INST,fumos,luzes,livre};

// ---------- montagem ----------
let LUZ=null,FUM=null,CONE=null,spots=[],sirenes=[],ordem=[];
onBuild(40,'veículos',()=>{const sd=_sd;_sd=424243;try{cenas()}finally{_sd=sd}
  S.add(GRP,DES);
  for(const I of INST){const p=I.p,t=I.o.tomb;if(I.o.boia)continue;decal(I.x,I.z,I.r,p.fw*1.2+.08,p.fd*1.08+.08,0,1,4,8);if(!t&&srndOleo(I)>.72)decal(I.x+Math.sin(I.r)*-p.fd*.5,I.z-Math.cos(I.r)*p.fd*.5,I.fx[3]*6,1.1,1.1,1,.75,3,3)}
  if(dcP.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(dcP,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(dcU,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(dcP.length).map((_,i)=>i%3==1?1:0),3));g.setAttribute('aA',new THREE.Float32BufferAttribute(dcA,1));g.setIndex(dcI);
    const m=new THREE.MeshLambertMaterial({map:dcTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aA;varying float vA;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=aA;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vA;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vA;')};
    const q=new THREE.Mesh(g,m);q.renderOrder=1;q.receiveShadow=true;q.matrixAutoUpdate=false;DES.add(q)}
  // instâncias: por modelo e nível, os atributos são compartilhados entre as partes
  for(const m of MOD){const n=m.inst.length;if(!n){m.lv=null;continue}
    m.at=[0,1].map(l=>{const A={M:new THREE.InstancedBufferAttribute(new Float32Array(n*16),16),C:new THREE.InstancedBufferAttribute(new Float32Array(n*3),3),F:new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),D:new THREE.InstancedBufferAttribute(new Float32Array(n*4),4)};for(const k in A)A[k].setUsage(THREE.DynamicDrawUsage);
      A.im=m.lv[l].map(p=>{const g=l&&m.lv[0]===m.lv[1]?p.g.clone():p.g;g.setAttribute('iFx',A.F);g.setAttribute('iAm',A.D);const im=new THREE.InstancedMesh(g,p.m,n);im.instanceMatrix=A.M;if(p.m.userData.pt)im.instanceColor=A.C;im.count=0;im.visible=false;im.frustumCulled=false;im.matrixAutoUpdate=false;im.receiveShadow=true;if(p.m.transparent)im.renderOrder=3;DES.add(im);return im});return A})}
  // sombras: malha simples de todos os veículos, por setor de 52 m (parados, então fica pronta uma vez)
  const set=new Map(),v=V3();for(const I of INST){const k=Math.floor(I.x/52)*99+Math.floor(I.z/52);let q=set.get(k);if(!q)set.set(k,q=[]);const cy=I.m.dim[1]*.5;for(const p of I.m.lv[1]){const a=p.g.attributes.position.array,x=p.g.index.array;for(let i=0;i<x.length;i++){const j=x[i]*3;v.set(a[j]*.95,cy+(a[j+1]-cy)*.94,a[j+2]*.97).applyMatrix4(I.mat);q.push(v.x,v.y,v.z)}}}
  const sm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.FrontSide,shadowSide:THREE.DoubleSide});
  for(const q of set.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q,3));g.computeBoundingSphere();const o=new THREE.Mesh(g,sm);o.castShadow=true;o.matrixAutoUpdate=false;o.renderOrder=-5;DES.add(o);SOMB.push(o)}
  for(const k in props)if(props[k].length){const im=new THREE.InstancedMesh(geoP[k](),propMat(k),props[k].length);props[k].forEach((M,i)=>im.setMatrixAt(i,M));im.castShadow=im.receiveShadow=true;im.frustumCulled=false;DES.add(im)}
  ordem=INST.slice();montaLuzes();montaFumo()});
const SOMB=[],srndOleo=I=>(I.fx[3]*7.3)%1;
function propMat(k){const m=matP[k]();if(k!='cone')m.onBeforeCompile=s=>{s.uniforms.zR=uRuido;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLp;varying float vUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLp=position+instanceMatrix[3].xyz*.31;vUp=(mat3(instanceMatrix)*normal).y;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D zR;varying vec3 vLp;varying float vUp;').replace('#include <color_fragment>','#include <color_fragment>\nvec2 q=vec2(vLp.x+vLp.z*.7,vLp.y+vLp.z*.4);vec3 a=texture2D(zR,q*.4).rgb,b=texture2D(zR,q*2.7).rgb;diffuseColor.rgb*=.55+.5*a.r+.35*(b.g-.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.07,.05),smoothstep(.55,.8,a.r)*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.77,.84),smoothstep(.5,.75,vUp+(a.r-.5)+(b.g-.5)*.5)*.85);')};return m}

// ---------- luzes ----------
const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g};
// acha a superfície do modelo na altura do farol/lanterna
function pele(m,x,y,s){let b=0;for(const p of m.lv[1]){const a=p.g.attributes.position.array;for(let i=0;i<a.length;i+=3)if(Math.abs(a[i]-x)<.3&&Math.abs(a[i+1]-y)<.3)b=Math.max(b,a[i+2]*s)}return s*(b||m.dim[2]/2)}
function montaLuzes(){const P0=[],N0=[],C0=[],K=[],cone=[],cN=[],cI=[];
  const add=(I,x,y,z,nz,c,sz,tipo)=>{const p=V3(x,y,z).applyMatrix4(I.mat),n=V3(0,0,nz).transformDirection(I.mat);P0.push(p.x,p.y,p.z);N0.push(n.x,n.y,n.z);C0.push(...c);K.push(sz,tipo,I.fx[3]*6.28,nz?1:0);return[p,n]};
  for(const{I,t}of luzes){const m=I.m,[w,h,c]=m.dim,fa=(m.v.farol||[]).length?m.v.farol:[[-w*.36,h*.45,-c/2],[w*.36,h*.45,-c/2]],ly=fa[0][1],la=m.v.lanterna||[[-w*.38,ly+.06],[w*.38,ly+.06]];
    if(t=='farol'){I.fr=[];for(const f of fa){const z=pele(m,f[0],f[1],-1)-.03,[p,n]=add(I,f[0],f[1],Math.min(z,f[2]-.02),-1,[1,.86,.62],.62,0);I.fr.push({p,n});
        // facho
        const b=cone.length/3,L=11,rr=2.1,u=V3(0,1,0),a=V3().crossVectors(n,u).normalize(),e=V3().crossVectors(a,n);for(let i=0;i<=14;i++){const g=i/14*6.2832;for(const k of[0,1]){const R1=k?rr:.09,q=p.clone().addScaledVector(n,k*L).addScaledVector(a,Math.cos(g)*R1).addScaledVector(e,Math.sin(g)*R1*.6-k*.5);cone.push(q.x,q.y,q.z);cN.push(k)}if(i<14)cI.push(b+i*2,b+i*2+1,b+i*2+2,b+i*2+1,b+i*2+3,b+i*2+2)}}
      for(const f of la)add(I,f[0],f[1],pele(m,f[0],f[1],1)+.03,1,[1,.05,.02],.36,0);I.luz=1}
    if(t=='pisca'){for(const s of[-1,1]){const x=s*w*.42;add(I,x,ly,pele(m,x,ly,-1)-.02,-1,[1,.42,.04],.42,1);add(I,x,ly+.06,pele(m,x,ly+.06,1)+.02,1,[1,.36,.03],.42,1)}}
    if(t=='sirene'){let y=h+.06;add(I,-w*.22,y,-c*.12,0,[1,.04,.03],.85,2);add(I,w*.22,y,-c*.12,0,[.05,.16,1],.85,3)}}
  for(const f of fumos){P0.push(f.p.x,f.p.y-.15,f.p.z);N0.push(0,1,0);C0.push(1,.3,.05);K.push(.55*f.k,4,f.p.x,0)}
  if(P0.length){const g=quad(),A=(n,a,k)=>g.setAttribute(n,new THREE.InstancedBufferAttribute(new Float32Array(a),k));A('iP',P0,3);A('iN',N0,3);A('iC',C0,3);A('iK',K,4);g.instanceCount=P0.length/3;
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{t:{value:0},n:{value:0},fd:{value:.012}},
      vertexShader:`attribute vec3 iP,iN,iC;attribute vec4 iK;uniform float t,n,fd;varying vec2 u;varying vec3 c;void main(){u=position.xy;vec4 mv=viewMatrix*vec4(iP,1.);vec3 v=normalize(cameraPosition-iP);float d=length(mv.xyz),f=iK.w>0.?smoothstep(-.05,.75,dot(v,iN)):1.,a=n,k=iK.y;
       if(k>.5&&k<1.5)a*=step(.5,fract(t*.72+iK.z));else if(k>1.5&&k<2.5)a=max(n,.35)*step(.5,fract(t*1.6))*step(.3,fract(t*6.4));else if(k>2.5&&k<3.5)a=max(n,.35)*step(fract(t*1.6),.5)*step(.3,fract(t*6.4));else if(k>3.5)a*=.45+.3*sin(t*9.+iK.z)*sin(t*5.3);
       c=iC*a*f*exp(-d*fd);float s=iK.x*(1.+d*.022)*(.55+.45*f);mv.xyz*=1.-min(.25,.12/d+.004);mv.xy+=position.xy*s*step(.001,a*f);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`varying vec2 u;varying vec3 c;void main(){float r=length(u);if(r>1.)discard;float h=smoothstep(.17,.03,r),g=pow(1.-r,3.2)*.55,s=(1.-smoothstep(0.,.9,abs(u.x)))*exp(-abs(u.y)*42.)*.22;gl_FragColor=vec4(c*(g+s)+(c+vec3(.4)*max(c.r,max(c.g,c.b)))*h,1.);}`});
    LUZ=new THREE.Mesh(g,m);LUZ.frustumCulled=false;LUZ.renderOrder=6;DES.add(LUZ)}
  if(cone.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(cone,3));g.setAttribute('k',new THREE.Float32BufferAttribute(cN,1));g.setIndex(cI);
    CONE=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{n:{value:0}},vertexShader:'attribute float k;varying float v,d;void main(){v=k;vec4 m=viewMatrix*vec4(position,1.);d=length(m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float n;varying float v,d;void main(){float a=pow(1.-v,2.2)*.085*n*exp(-d*.018)*smoothstep(.5,3.,d);gl_FragColor=vec4(vec3(1.,.86,.64)*a,1.);}'}));CONE.frustumCulled=false;CONE.renderOrder=5;DES.add(CONE)}
  if(luzes.some(l=>l.t=='farol'))for(let i=0;i<GFX;i++){const s=new THREE.SpotLight(0xffdfae,0,34,.5,.75,1.2);s.position.set(0,-50,0);S.add(s,s.target);spots.push(s)}}

// ---------- fumaça ----------
function montaFumo(){if(!fumos.length)return;const N=[7,12,18][GFX],P0=[],K=[];for(const f of fumos)for(let i=0;i<N;i++){P0.push(f.p.x,f.p.y,f.p.z);K.push(i/N,Math.random(),Math.random(),f.k)}
  const tx=new THREE.CanvasTexture(cvs(128,128,x=>{for(let i=0;i<34;i++){const a=Math.random()*6.28,d=Math.random()*34,r=12+Math.random()*24,px=64+Math.cos(a)*d,py=64+Math.sin(a)*d,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}}));
  const g=quad();g.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(P0),3));g.setAttribute('iK',new THREE.InstancedBufferAttribute(new Float32Array(K),4));g.instanceCount=P0.length/3;
  FUM=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},m:{value:tx},c:{value:new THREE.Color(.3,.3,.3)},fd:{value:.01}},
    vertexShader:`attribute vec3 iP;attribute vec4 iK;uniform float t,fd;varying vec2 u;varying float a,sh;void main(){float l=fract(iK.x+t*.105),h=l*(4.6+iK.y*1.6)*iK.w;vec3 p=iP+vec3(sin(t*.5+iK.y*9.+l*3.)*.22*l+l*l*2.3,h,cos(t*.43+iK.z*9.+l*2.)*.2*l+l*l*1.1);
      vec4 mv=viewMatrix*vec4(p,1.);float s=(.24+l*1.5)*(.8+.4*iK.z)*iK.w,r=iK.y*6.28+t*.12*(iK.z-.5);vec2 q=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy;mv.xy+=q*s;u=position.xy*.5+.5;float d=length(mv.xyz);a=smoothstep(0.,.1,l)*pow(1.-l,1.4)*.62*exp(-d*fd)*smoothstep(.6,2.5,d);sh=.32+l*.55;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:'uniform sampler2D m;uniform vec3 c;varying vec2 u;varying float a,sh;void main(){float k=texture2D(m,u).a*a;if(k<.004)discard;gl_FragColor=vec4(c*sh,k);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'}));
  FUM.frustumCulled=false;FUM.renderOrder=4;DES.add(FUM)}

// ---------- por quadro ----------
const fr=new THREE.Frustum(),pm=new THREE.Matrix4(),iv=new THREE.Matrix4(),um=V3(1,1,1),sph=new THREE.Sphere();let qd=0,tt=0;
const noite=()=>{const h=typeof dcyc=='number'?dcyc:55;return cl(Math.max(sstep(98,128,h),1-sstep(2,16,h)))};
const porD=(a,b)=>a.d-b.d;
onUpdate((dt,now)=>{if(!INST.length)return;tt=(tt+dt)%3600;qd++;
  iv.compose(cam.position,cam.quaternion,um).invert();fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,iv));
  const zf=Math.tan(cam.fov*.0087266)/.6745,fg=S.fog,far=fg?(fg.isFogExp2?2.3/fg.density:Math.min(fg.far*1.02,[150,280,420][GFX])):400,px=cam.position.x,py=cam.position.y,pz=cam.position.z;
  for(const I of INST){if(I.o.boia){I.mat.elements[13]=I.p.M0y===undefined?(I.p.M0y=I.mat.elements[13]):I.p.M0y+Math.sin(tt*1.1)*.045}
    const e=Math.hypot(I.c.x-px,I.c.y-py,I.c.z-pz);sph.center.copy(I.c);sph.radius=I.rad;I.vis=e-I.rad<far&&fr.intersectsSphere(sph);I.d=e*zf-I.rad*.6}
  if(qd%12==1)ordem.sort(porD);let tri=0;
  for(const I of ordem){let l=-1;if(I.vis){l=I.d<DIST0*(I.lv==0?1.1:1)&&tri+I.m.tri<=TRI0?0:1;if(!l)tri+=I.m.tri}if(l!=I.lv||I.o.boia){I.lv=l;I.m.muda=1}}
  for(const m of MOD){if(!m.muda)continue;m.muda=0;for(let l=0;l<2;l++){const A=m.at[l];let n=0;for(const I of m.inst)if(I.lv==l){I.mat.toArray(A.M.array,n*16);I.cor.toArray(A.C.array,n*3);A.F.array.set(I.fx,n*4);A.D.array.set(I.am,n*4);n++}
    if(n)A.M.needsUpdate=A.C.needsUpdate=A.F.needsUpdate=A.D.needsUpdate=true;for(const im of A.im){im.count=n;im.visible=n>0}}}
  if(qd%15==1)for(const o of SOMB){const b=o.geometry.boundingSphere;o.visible=Math.hypot(b.center.x-P.position.x,b.center.z-P.position.z)<70+b.radius}
  const nt=noite();if(LUZ){LUZ.material.uniforms.t.value=tt;LUZ.material.uniforms.n.value=nt}
  if(CONE){CONE.visible=nt>.02;CONE.material.uniforms.n.value=nt}
  if(FUM){const u=FUM.material.uniforms;u.t.value=tt;if(fg)u.c.value.copy(fg.color).multiplyScalar(.55).addScalar(.02)}
  for(let i=0;i<spots.length;i++){const s=spots[i];let k=0,al=null;if(nt>.05)for(const I of ordem)if(I.luz&&I.d<70&&k++==i){al=I;break}
    if(s.userData.I!==al&&s.intensity>.02)s.intensity*=Math.max(0,1-dt*8);else{s.userData.I=al;if(al){const f=al.fr[0],g=al.fr[al.fr.length-1];s.position.copy(f.p).add(g.p).multiplyScalar(.5).addScaledVector(f.n,.15);s.target.position.copy(s.position).addScaledVector(f.n,10);s.target.position.y-=.9;s.target.updateMatrixWorld();s.intensity+=(2.4*nt-s.intensity)*Math.min(1,dt*6)}else s.intensity=0}}
});
})();
