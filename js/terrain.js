// Terreno: relevo, materiais do chão, estradas, pontes e água.
// API: heightAt(x,z) altura onde se pisa · deepWater(x,z) fundo demais para andar · waterDepth(x,z) lâmina d'água em metros (0 = seco)
//      soilAt(x,z) => {grama,musgo,folhas,neve,lama,areia,rocha,cascalho,rachado} soma ~1 · TER (detalhes internos)
const TER=(()=>{
const HM=288,N=HM*2+1; // a grade vai de -288 a 288, 1 vértice por metro
// ruído de gradiente próprio (determinístico, não mexe em srnd)
const pm=new Uint8Array(512),gx=new Float32Array(256),gz=new Float32Array(256);
{let s=90210;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<256;i++){pm[i]=i;const a=r()*6.2832;gx[i]=Math.cos(a);gz[i]=Math.sin(a)}for(let i=255;i>0;i--){const j=r()*(i+1)|0,t=pm[i];pm[i]=pm[j];pm[j]=t}for(let i=0;i<256;i++)pm[i+256]=pm[i]}
function noise(x,z){const X=Math.floor(x),Z=Math.floor(z),fx=x-X,fz=z-Z,a=X&255,b=Z&255,A=pm[pm[a]+b],B=pm[pm[a+1&255]+b],C=pm[pm[a]+(b+1&255)],D=pm[pm[a+1&255]+(b+1&255)],u=fx*fx*fx*(fx*(fx*6-15)+10),v=fz*fz*fz*(fz*(fz*6-15)+10);
 const n0=gx[A]*fx+gz[A]*fz,n1=gx[B]*(fx-1)+gz[B]*fz,n2=gx[C]*fx+gz[C]*(fz-1),n3=gx[D]*(fx-1)+gz[D]*(fz-1);return(n0+(n1-n0)*u+(n2+(n3-n2)*u-n0-(n1-n0)*u)*v)*1.45}
const fbm=(x,z,o)=>{let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=noise(x,z)*a;t+=a;a*=.5;x=x*2.03+17.3;z=z*2.03-9.1}return s/t};
const ridge=(x,z,o)=>{let s=0,a=1,t=0;for(let i=0;i<o;i++){const n=1-Math.abs(noise(x,z));s+=n*n*a;t+=a;a*=.5;x=x*2.1+5.2;z=z*2.1+8.7}return s/t};
const mix=(a,b,t)=>a+(b-a)*t;
// afloramentos de rocha do deserto (0..1)
const mesa=(x,z)=>sstep(.3,.62,noise(x/46+3.7,z/46-8.2)+.12*noise(x/9,z/9));
// ---- relevo natural (sem estradas nem lotes) ----
function wild(x,z){const b=biomeAt(x,z),r=Math.hypot(x,z);let h=0;
 if(b.grama>.002)h+=b.grama*(.42*fbm(x/70,z/70,2)+.08*noise(x/13,z/13));
 if(b.floresta>.002)h+=b.floresta*(1.6+5.2*fbm(x/82+4,z/82-3,3)*sstep(90,150,r)+.35*noise(x/12,z/12));
 if(b.neve>.002){const k=sstep(100,215,r);h+=b.neve*(1.2+k*(2.5+11.5*Math.pow(Math.max(0,.5+.62*fbm(x/88-7,z/88+2,3)),1.25))+.5*noise(x/16,z/16))}
 if(b.deserto>.002){const wx=x+26*noise(x/88,z/88)+6*noise(x/31,z/31),wz=z+24*noise(x/80+9,z/80),u=(wx*.82+wz*.57)/41,f=u-Math.floor(u),du=f<.68?sstep(0,.68,f):1-sstep(.68,1,f),am=Math.max(0,.62+.75*noise(x/70+1,z/70+6)),m=mesa(x,z);h+=b.deserto*(.1+sstep(95,150,r)*(2.9*du*am*(1-m)+m*(4.6+1.5*noise(x/15,z/15)+.9*noise(x/6,z/6)))+.7*fbm(x/60,z/60,2))}
 if(b.pantano>.002){let p=-.74+.8*fbm(x/21,z/21,3)+.13*noise(x/5,z/5);h+=b.pantano*p}
 h=Math.max(h,-.55-.9*sstep(.3,.8,b.pantano));
 // lago, riacho e lagoa
 const dl=Math.hypot(x-LAKE.x,z-LAKE.z)+3.4*noise(x/17,z/17)+1.2*noise(x/6,z/6);
 if(dl<LAKE.r+14){const s=sstep(LAKE.r+14,LAKE.r-2,dl);h=mix(h,Math.min(h,-.98),s);if(dl<LAKE.r)h=Math.min(h,-1.02-3.4*sstep(LAKE.r,16,dl)-.35*sstep(LAKE.r,LAKE.r-7,dl))}
 const dp=Math.hypot(x-POND.x,z-POND.z)+2*noise(x/11,z/11);if(dp<POND.r+16){h=mix(h,Math.min(h,-.8),sstep(POND.r+16,POND.r+1,dp));if(dp<POND.r+1)h=Math.min(h,-.95-.6*sstep(POND.r+1,4,dp))}
 const dc=z>145&&z<228&&x<82&&x>-150?creekDist(x,z):99;if(dc<16){const q=dc+.9*noise(x/7,z/7);h=mix(h,Math.min(h,-.72),sstep(14,CREEK.w+.8,q));if(q<CREEK.w+1)h=Math.min(h,-.85-.72*sstep(CREEK.w+1,.8,q)-.12*noise(x/3,z/3))}
 return h+rim(x,z,b)}
// borda do mapa: encosta rochosa íngreme a partir de ~250 m
function rim(x,z,b){const e=Math.max(Math.abs(x),Math.abs(z))+5*noise(x/27,z/27)+1.8*noise(x/8,z/8);if(e<243)return 0;
 const amp=b.neve*20+b.floresta*15+b.grama*13+b.deserto*14+b.pantano*9.5,k=sstep(251,279,e);return amp*(.05*sstep(243,253,e)+.95*k)*(.72+.5*ridge(x/38,z/38,3))+k*2.2*noise(x/7,z/7)}
// ---- distância a uma estrada: [distância além da borda, x,z do ponto mais próximo no eixo] ----
const rq=[0,0,0];
function roadNear(r,x,z){let b=1e9;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],c=r.p[i],vx=c[0]-a[0],vz=c[1]-a[1];let t=((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz);t=t<0?0:t>1?1:t;const px=a[0]+vx*t,pz=a[1]+vz*t,d=(x-px)*(x-px)+(z-pz)*(z-pz);if(d<b){b=d;rq[1]=px;rq[2]=pz}}return rq[0]=Math.sqrt(b)-r.w}
// ---- monta as grades ----
let G=null,V=null,Y=null; // G: onde se pisa · V: relevo visual · Y: malha (afundada sob estradas e pontes)
function build(){if(G)return;const t0=performance.now();G=new Float32Array(N*N);V=new Float32Array(N*N);Y=new Float32Array(N*N);
 // relevo suavizado (grade de 4 m, borrado) que define o nível das estradas
 const c=4,n=N/c+2|0,A=new Float32Array(n*n);let s=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i*c-HM,z=j*c-HM,e=Math.max(Math.abs(x),Math.abs(z));A[j*n+i]=e>262?0:wild(x,z)-rim(x,z,biomeAt(x,z))}
 for(let k=0;k<5;k++){for(let j=0;j<n;j++)for(let i=0;i<n;i++){let q=0,w=0;for(let a=-2;a<=2;a++){const y=k&1?j+a:j,x=k&1?i:i+a;if(x<0||y<0||x>=n||y>=n)continue;q+=A[y*n+x];w++}s[j*n+i]=q/w}A.set(s)}
 const soft=(x,z)=>{const a=Math.max(0,Math.min(n-1.001,(x+HM)/c)),b=Math.max(0,Math.min(n-1.001,(z+HM)/c)),i=a|0,j=b|0,u=a-i,v=b-j,k=j*n+i;return Math.max(-.42,mix(mix(A[k],A[k+1],u),mix(A[k+n],A[k+n+1],u),v))+.06};
 // lotes e pontos de interesse: nível perto do da estrada vizinha, coerente entre vizinhos
 const fl=[...LOTS,...POIS].map(o=>{let y=soft(o.x,o.z),b=1e9,ry=0;for(const r of ROADS){const d=roadNear(r,o.x,o.z);if(d<b){b=d;ry=soft(rq[1],rq[2])}}const g=Math.max(0,b-Math.max(o.w,o.d));if(b<40){const m=.06+g*.13;y=Math.max(ry-m,Math.min(ry+m,y))}if(o.k=='pier')y=-.62;if(o.k=='mirante')y=wild(o.x,o.z);return{x:o.x,z:o.z,w:o.w+2.2,d:o.d+2.2,y,f:o.k=='pier'}});
 for(let k=0;k<30;k++)for(let i=0;i<fl.length;i++)for(let j=0;j<i;j++){const a=fl[i],b=fl[j],g=Math.hypot(Math.max(0,Math.abs(a.x-b.x)-a.w-b.w),Math.max(0,Math.abs(a.z-b.z)-a.d-b.d)),m=.03+g*.14,d=a.y-b.y;if(Math.abs(d)>m&&g<16){const q=(Math.abs(d)-m)*.5*Math.sign(d);a.y-=q;b.y+=q}}
 const cell=16,M=2*HM/cell+1|0,bk=Array.from({length:M*M},()=>[]);for(const o of fl)for(let a=Math.floor((o.x-o.w-17+HM)/cell);a<=(o.x+o.w+17+HM)/cell;a++)for(let b=Math.floor((o.z-o.d-17+HM)/cell);b<=(o.z+o.d+17+HM)/cell;b++)if(a>=0&&b>=0&&a<M&&b<M)bk[b*M+a].push(o);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i-HM,z=j-HM,k=j*N+i,h0=wild(x,z);let sw=0,sh=0,wb=1,dmin=1e9;const e=Math.max(Math.abs(x),Math.abs(z));
  for(const o of bk[(j/cell|0)*M+(i/cell|0)]){const L=8+Math.min(9,Math.abs(h0-o.y)*3),d=Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w),Math.max(0,Math.abs(z-o.z)-o.d));if(d<L){const t=1-sstep(0,L,d),w=t*t/(1.0001-t);sw+=w;sh+=w*o.y;wb*=1-t}}
  if(e<262)for(const r of ROADS){const q=r.bb||(r.bb=[Math.min(...r.p.map(v=>v[0]))-20,Math.max(...r.p.map(v=>v[0]))+20,Math.min(...r.p.map(v=>v[1]))-20,Math.max(...r.p.map(v=>v[1]))+20]);if(x<q[0]||x>q[1]||z<q[2]||z>q[3])continue;const d=roadNear(r,x,z);if(d<dmin)dmin=d;const y=soft(rq[1],rq[2]),L=(r.t=='terra'?5:7)+Math.min(7,Math.abs(h0-y)*1.8);if(d<L){const t=(1-sstep(1.1,L,d))*(1-sstep(249,259,e)),w=t*t/(1.0001-t);sw+=w;sh+=w*y;wb*=1-t}}
  let h=sw>0?h0*wb+(1-wb)*sh/sw:h0;
  // leito do riacho volta a cortar o aterro da estrada; a ponte passa por cima
  let g=h,y=h;
  for(const b of BRIDGES){const R=ROADS[b.road],dx=x-b.x,dz=z-b.z;if(dx*dx+dz*dz<b.len*b.len+60){roadNear(R,x,z);const lat=rq[0]+R.w,al=Math.hypot(rq[1]-b.x,rq[2]-b.z),bed=Math.min(h,h0),op=sstep(b.len-.2,b.len-2.6,al);h=mix(h,bed,op);y=h;if(lat<=b.w+.45&&al<=b.len+1){y=h-.1*(1-op);}else g=h}}
  // borda do aterro cortada pelo riacho longe das pontes
  if(dmin<1&&e<250&&!ROADS.some(r=>r.t=='terra'&&Math.hypot(x-r.p[r.p.length-1][0],z-r.p[r.p.length-1][1])<r.w+2.2))y-=.07*sstep(1,.2,dmin);
  V[k]=h;G[k]=g;Y[k]=y}
 TER.ms=performance.now()-t0}
// altura na malha (triângulos com a diagonal i,j+1 -> i+1,j, a mesma dos índices)
function at(A,x,z){let a=x+HM,b=z+HM;a=a<0?0:a>N-1.001?N-1.001:a;b=b<0?0:b>N-1.001?N-1.001:b;const i=a|0,j=b|0,u=a-i,v=b-j,k=j*N+i;if(u+v<=1){const h=A[k];return h+(A[k+1]-h)*u+(A[k+N]-h)*v}const h=A[k+N+1];return h+(A[k+N]-h)*(1-u)+(A[k+1]-h)*(1-v)}
return{wild,HM,N,noise,fbm,ridge,mesa,mix,rim,roadNear,rq,build,at,get G(){G||build();return G},get V(){G||build();return V},get Y(){G||build();return Y},ms:0}})();
let _tg=null;
function heightAt(x,z){_tg||(_tg=TER.G);let a=x+288,b=z+288;a=a<0?0:a>575.999?575.999:a;b=b<0?0:b>575.999?575.999:b;const i=a|0,j=b|0,u=a-i,v=b-j,k=j*577+i;if(u+v<=1){const h=_tg[k];return h+(_tg[k+1]-h)*u+(_tg[k+577]-h)*v}const h=_tg[k+578];return h+(_tg[k+577]-h)*(1-u)+(_tg[k+1]-h)*(1-v)}
function waterDepth(x,z){if(z<70||x>95)return 0;const d=WATER_Y-heightAt(x,z);return d>0?d:0}
function deepWater(x,z){return z>=70&&x<=95&&WATER_Y-heightAt(x,z)>.62}
onBuild(10,'relevo',()=>{TER.build()});
// ===================== visual =====================
(()=>{
const {HM,N,noise,fbm,mix}=TER,g2=R.capabilities.isWebGL2,CAM=['grama','musgo','folhas','neve','lama','areia','rocha','cascalho','rachado','asfalto'],DIR='assets/terreno/';
const CS=[512,1024,1024][GFX],NS=[256,512,768][GFX];
// ---- texturas: duas pilhas (Texture2DArray): cor+altura e normal+rugosidade+oclusão ----
let arrA=null,arrB=null;
const px=(img,s)=>{const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,s,s);return x.getImageData(0,0,s,s).data};
const mkArr=(d,s,an)=>{const t=new THREE.DataTexture2DArray(d,s,s,CAM.length);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=Math.min(an,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;t.onUpdate=()=>{t.image={data:null,width:s,height:s,depth:CAM.length}};return t};
onLoad('terreno',async()=>{if(!g2)return;const A=new Uint8Array(CS*CS*4*CAM.length),B=new Uint8Array(NS*NS*4*CAM.length);
 await Promise.all(CAM.map(async(n,l)=>{const[c,q,h]=await Promise.all(['_c.webp','_n.jpg','_h.jpg'].map(e=>loadTex(DIR+n+e)));
  let a=px(c.image,CS),b=px(h.image,CS),o=l*CS*CS*4;for(let i=0;i<a.length;i+=4){A[o+i]=a[i];A[o+i+1]=a[i+1];A[o+i+2]=a[i+2];A[o+i+3]=b[i]}
  a=px(q.image,NS);b=px(h.image,NS);o=l*NS*NS*4;for(let i=0;i<a.length;i+=4){B[o+i]=a[i];B[o+i+1]=a[i+1];B[o+i+2]=b[i+1];B[o+i+3]=a[i+2]}
  c.dispose();q.dispose();h.dispose()}));
 arrA=mkArr(A,CS,[2,4,8][GFX]);arrB=mkArr(B,NS,[1,2,4][GFX])});
let tCon,nCon,tTab,nTab;onLoad('pontes',async()=>{[tCon,nCon,tTab,nTab]=await Promise.all([loadTex(DIR+'concreto_c.webp',{srgb:true}),loadTex(DIR+'concreto_n.jpg'),loadTex(DIR+'tabuas_c.webp',{srgb:true}),loadTex(DIR+'tabuas_n.jpg')])});
// ruído repetível: R,G manchas suaves, B grão fino, A manchas médias
const NZ=256,pn=(x,y,p,s)=>{const X=Math.floor(x),Y=Math.floor(y),h=(a,b)=>{a=((a%p)+p)%p;b=((b%p)+p)%p;let n=(a*374761393+b*668265263+s*1274126177)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295},f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y);return mix(mix(h(X,Y),h(X+1,Y),u),mix(h(X,Y+1),h(X+1,Y+1),u),v)};
const pf=(x,y,p,s,o)=>{let q=0,a=1,t=0;for(let i=0;i<o;i++){q+=pn(x*p,y*p,p,s+i)*a;t+=a;a*=.5;p*=2}return q/t};
const mkNoise=()=>{const d=new Uint8Array(NZ*NZ*4),k=[[4,1,5],[4,9,5],[32,21,3],[9,33,4]];for(let c=0;c<4;c++){const f=new Float32Array(NZ*NZ);let a=9,b=-9;for(let j=0;j<NZ;j++)for(let i=0;i<NZ;i++){const v=f[j*NZ+i]=pf(i/NZ,j/NZ,k[c][0],k[c][1],k[c][2]);a=Math.min(a,v);b=Math.max(b,v)}for(let i=0;i<f.length;i++)d[i*4+c]=(f[i]-a)/(b-a)*255}
 const t=new THREE.DataTexture(d,NZ,NZ,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t};
// normal da água: soma de ruído repetível, derivada
const mkWaterN=()=>{const s=256,f=new Float32Array(s*s),d=new Uint8Array(s*s*4);for(let j=0;j<s;j++)for(let i=0;i<s;i++)f[j*s+i]=1-Math.abs(pf(i/s,j/s,6,51,4)*2-1)+.6*pf(i/s,j/s,14,77,3);for(let j=0;j<s;j++)for(let i=0;i<s;i++){const x=f[j*s+(i+1)%s]-f[j*s+(i+s-1)%s],y=f[((j+1)%s)*s+i]-f[((j+s-1)%s)*s+i],k=(j*s+i)*4;d[k]=128-x*900;d[k+1]=128-y*900;d[k+2]=255;d[k+3]=f[j*s+i]*140}for(let i=0;i<d.length;i++)d[i]=d[i];const t=new THREE.DataTexture(d,s,s,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
// ---- que solo há em cada ponto ----
const nearLot=(x,z)=>{let b=1e9,k=null;for(const o of LOTS){const d=Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w),Math.max(0,Math.abs(z-o.z)-o.d));if(d<b){b=d;k=o}}return[b,k]};
function soil(x,z,h,sl,W){W.fill(0);const n1=noise(x/23,z/23),n2=noise(x/8.5+4,z/8.5),n3=noise(x/57-6,z/57+3),e=Math.max(Math.abs(x),Math.abs(z)),b0=biomeAt(x,z);
 // fronteiras recortadas entre zonas
 const kz=['grama','floresta','neve','pantano','deserto'],B={};let t=0;kz.forEach((k,i)=>{let v=b0[k];if(v>.001&&v<.999){v=Math.max(0,v+.42*v*(1-v)*4*(.6*noise(x/14+i*7.3,z/14-i*3.1)+.55*noise(x/5-i*4.1,z/5+i*9.7)));v=v*v*v}B[k]=v;t+=v});for(const k of kz)B[k]/=t;
 if(B.grama>.004){const q=B.grama,rd=roadDist(x,z),[ld,lo]=nearLot(x,z);let c=.85*sstep(2.6,.3,rd+n2*1.2)+.55*sstep(.28,.62,n3+.4*n2)*sstep(105,70,Math.hypot(x,z));if(lo&&ld<9){const m=lo.k=='casa'?.55:.95;c=Math.max(c,m*sstep(lo.k=='casa'?3.2:7,.6,ld+n2*2))}c=Math.min(1,c);const m=(1-c)*Math.min(1,sstep(-.15,.45,n1+.4*n2)*.75+.5*sstep(7,2,rd)+2.6*c);W[7]+=q*c;W[1]+=q*m;W[0]+=q*Math.max(0,1-c-m)}
 if(B.floresta>.004){const q=B.floresta,m=.9*sstep(-.08,.4,n1+.45*n2),g=.6*sstep(.12,.5,-n1+.35*n2);W[1]+=q*m*.9;W[0]+=q*g*(1-m);W[2]+=q*(1-m*.9-g*(1-m))}
 if(B.neve>.004){const q=B.neve,m=.8*sstep(.38,.6,n1*.8+.45*n2)*sstep(.05,.3,sl+.12);W[3]+=q*(1-m);W[1]+=q*m*.45;W[7]+=q*m*.55}
 if(B.pantano>.004){const q=B.pantano,a=sstep(-.86,-.45,h+.2*n2),m=a*(.45+.4*sstep(-.2,.3,n1));W[4]+=q*(1-a);W[1]+=q*a*(.3+.45*sstep(-.3,.3,n1));W[0]+=q*a*(.35-.35*sstep(-.3,.3,n1));W[2]+=q*a*.35*sstep(.3,-.3,n1);W[4]+=q*a*(.35-.35*sstep(.3,-.3,n1)+.35-.45*sstep(-.3,.3,n1)+.35*sstep(-.3,.3,n1))}
 if(B.deserto>.004){const q=B.deserto,m=TER.mesa(x,z)*sstep(95,150,Math.hypot(x,z)),ro=sstep(.45,.75,m+.12*n2),ca=(1-ro)*sstep(.05,.35,m+.1*n2),cr=(1-ro-ca)*sstep(.75,.25,h+.3*n2)*sstep(-.25,.15,n3+.25*n1)*sstep(.16,.06,sl);W[6]+=q*ro;W[7]+=q*ca;W[8]+=q*cr;W[5]+=q*Math.max(0,1-ro-ca-cr)}
 const put=(i,a)=>{if(a>0){for(let k=0;k<9;k++)W[k]*=1-a;W[i]+=a}};
 for(const o of POIS){const d=Math.max(Math.abs(x-o.x)-o.w,Math.abs(z-o.z)-o.d);if(d<4){const a=sstep(3.5,-1,d+n2*2.4);if(o.k=='posto')put(7,a*.95);else if(o.k=='acampamento'){put(4,a*.75*sstep(11,6,Math.hypot(x-o.x,z-o.z)+2*n2))}else if(o.k=='clareira'){put(0,a*.8)}else if(o.k=='ruinas')put(8,a*.7);else if(o.k=='pier')put(7,a*.5)}}
 if(z>70&&x<95){const dc=creekDist(x,z),wd=WATER_Y-h;if(dc<11)put(4,.8*sstep(7.5,4.2,dc+n2*1.5));if(dc<5)put(7,.75*sstep(4.4,2.2,dc+n2));const dp=Math.hypot(x-POND.x,z-POND.z);if(dp<POND.r+9)put(x>40?1:4,.85*sstep(POND.r+8,POND.r+2,dp+n2*3)*sstep(WATER_Y+.05,WATER_Y+.35,h));if(wd>-.12)put(4,.9*sstep(-.12,.25,wd))}
 // encostas viram rocha; na neve só as mais íngremes, dunas não
 const rk=sstep(mix(.62,.7,B.deserto),mix(.98,1.05,B.deserto),sl+.22*n2);put(6,rk);
 if(e>240){const nr=Math.min(Math.abs(x),Math.abs(z));put(7,.9*sstep(246,253,e+n2*3)*sstep(17,8,nr+n1*4)*(1-rk));put(3,b0.neve*sstep(262,280,e)*sstep(.9,.5,sl)*.8)}
 let s=0;for(let k=0;k<9;k++)s+=W[k];for(let k=0;k<9;k++)W[k]/=s;return W}
let C1,C2;
const mkCtl=(n,st,half,hf)=>{const a=new Uint8Array(n*n*4),b=new Uint8Array(n*n*4),W=new Float32Array(9);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i*st-half,z=j*st-half,h=hf(x,z),sl=Math.hypot(hf(x+st,z)-hf(x-st,z),hf(x,z+st)-hf(x,z-st))/(2*st),k=(j*n+i)*4;soil(x,z,h,sl,W);for(let q=0;q<4;q++){a[k+q]=W[q+1]*255+.5;b[k+q]=W[q+5]*255+.5}}
 const f=d=>{const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};return[f(a),f(b),a,b]};
window.soilAt=(x,z)=>{const k=(Math.max(0,Math.min(N-1,Math.round(z+HM)))*N+Math.max(0,Math.min(N-1,Math.round(x+HM))))*4,a=C1,b=C2,o={grama:0,musgo:a[k]/255,folhas:a[k+1]/255,neve:a[k+2]/255,lama:a[k+3]/255,areia:b[k]/255,rocha:b[k+1]/255,cascalho:b[k+2]/255,rachado:b[k+3]/255};o.grama=Math.max(0,1-o.musgo-o.folhas-o.neve-o.lama-o.areia-o.rocha-o.cascalho-o.rachado);return o};
// ---- shader do chão ----
const HEAD=`
precision highp sampler2DArray;
uniform sampler2DArray tA,tB;uniform sampler2D tC1,tC2,tN;uniform vec3 uCt;
varying vec3 vW;varying vec3 vWN;
#ifdef ROAD
varying vec4 vR;varying vec4 vO;
#endif
float tRgh,tAOc,tSub;vec3 tWN;
const mat2 RM=mat2(.8,.6,-.6,.8);
float lin(float c){return c*(c*(c*.305306+.682171)+.012523);}vec3 lin3(vec3 c){return c*(c*(c*.305306+.682171)+.012523);}
float esc(int i){return i==0?.42:i==1?.27:i==2?.4:i==3?.24:i==4?.3:i==5?.2:i==6?.17:i==7?.36:i==8?.23:.22;}
vec4 cA(vec2 p,int i,float s,vec2 dx,vec2 dy){return textureGrad(tA,vec3(p*s,float(i)),dx*s,dy*s);}
vec4 cB(vec2 p,int i,float s,vec2 dx,vec2 dy){vec4 b=textureGrad(tB,vec3(p*s,float(i)),dx*s,dy*s);b.xy=vec2(b.x,1.-b.y)*2.-1.;return b;}
void camA(int i,vec2 p,vec2 dx,vec2 dy,float mk,float fr,out vec4 a){float s=esc(i);
#if GFX==0
 a=cA(p,i,s*mix(1.,.3,step(.5,fr)),dx,dy);
#else
 a=vec4(0.);if(fr<.995){if(mk<.99)a=cA(p,i,s,dx,dy);if(mk>.01){vec4 q=cA(RM*p+vec2(7.3,3.1),i,s,RM*dx,RM*dy);a=mk<.99?mix(a,q,mk):q;}}
 if(fr>.005)a=mix(a,cA(RM*p*.23+1.7,i,s,RM*dx*.23,RM*dy*.23),fr);
#endif
}
void camB(int i,vec2 p,vec2 dx,vec2 dy,float mk,float fr,out vec4 b){float s=esc(i);
#if GFX==0
 b=cB(p,i,s*mix(1.,.3,step(.5,fr)),dx,dy);
#else
 b=vec4(0.);if(fr<.995){if(mk<.99)b=cB(p,i,s,dx,dy);if(mk>.01){vec4 q=cB(RM*p+vec2(7.3,3.1),i,s,RM*dx,RM*dy);q.xy=q.xy*RM;b=mk<.99?mix(b,q,mk):q;}}
 if(fr>.005){vec4 q=cB(RM*p*.23+1.7,i,s,RM*dx*.23,RM*dy*.23);q.xy=q.xy*RM;b=mix(b,q,fr);}
#endif
}
`;
const MAPF=`
 vec2 xz=vW.xz,dxz=dFdx(xz),dyz=dFdy(xz);float dist=length(vW-cameraPosition);
 vec4 nA=texture(tN,xz/71.),nB=texture(tN,xz/11.3+.37);
 vec2 cuv=(xz+(nB.rg-.5)*2.6+uCt.x)*uCt.y+uCt.z;
 vec4 c1=texture(tC1,cuv),c2=texture(tC2,cuv);
 float w[9];w[0]=max(0.,1.-dot(c1,vec4(1.))-dot(c2,vec4(1.)));w[1]=c1.x;w[2]=c1.y;w[3]=c1.z;w[4]=c1.w;w[5]=c2.x;w[6]=c2.y;w[7]=c2.z;w[8]=c2.w;
 vec4 tp=vec4(0.);ivec3 id=ivec3(0);
 for(int i=0;i<9;i++){float v=w[i];if(v>tp.x){tp=vec4(v,tp.xyz);id=ivec3(i,id.xy);}else if(v>tp.y){tp=vec4(tp.x,v,tp.yz);id=ivec3(id.x,i,id.y);}else if(v>tp.z){tp=vec4(tp.xy,v,tp.z);id.z=i;}else if(v>tp.w)tp.w=v;}
#if GFX<2
 vec3 kw=vec3(tp.xy-tp.z,0.);
#else
 vec3 kw=tp.xyz-tp.w;
#endif
 kw/=kw.x+kw.y+kw.z+1e-5;kw=max(kw-.07,0.)/.93;
 float mk=smoothstep(.465,.535,nA.a+(nB.b-.5)*.25),fr=smoothstep(20.,62.,dist);
 vec3 N0=normalize(vWN);
 // rocha em paredes usa projeção lateral
 bool ax=abs(N0.x)>abs(N0.z);vec2 ps=ax?vec2(vW.z,-vW.y):vec2(vW.x,-vW.y);vec2 dxs=dFdx(vW.y)*vec2(0.,-1.)+(ax?vec2(dxz.y,0.):vec2(dxz.x,0.)),dys=dFdy(vW.y)*vec2(0.,-1.)+(ax?vec2(dyz.y,0.):vec2(dyz.x,0.));
 bool sd=N0.y<.74+(nB.a-.5)*.22;
 vec4 A[3];vec3 hb=vec3(0.);vec4 q4;
 float hh=0.;
#ifdef ROAD
 if(vO.w<.5&&abs(vR.x)<vR.z-2.2&&c1.z+c2.x<.12&&max(abs(xz.x),abs(xz.y))<236.){kw=vec3(0.);hh=.5;}
#endif
 for(int k=0;k<3;k++){A[k]=vec4(0.);if(kw[k]>.004){if(id[k]==6&&sd)camA(6,ps,dxs,dys,0.,fr,q4);else camA(id[k],xz,dxz,dyz,mk,fr,q4);A[k]=q4;hb[k]=kw[k]+q4.a*.55*smoothstep(0.,.25,kw[k]);}}
 float hm=max(hb.x,max(hb.y,hb.z))-.16;hb=max(hb-hm,0.);hb/=hb.x+hb.y+hb.z+1e-5;if(kw.x+kw.y+kw.z<.01)hb=vec3(0.);
 vec3 cr=vec3(0.),nw=vec3(0.);float rg=0.,ao=0.;
 float wetH=smoothstep(.62,.05,vW.y-(WY)+(nB.r-.5)*.16)*step(70.,vW.z)*step(vW.x,95.);
 float des=clamp(c2.x+c2.w+c2.y*.0,0.,1.),dsr=smoothstep(20.,110.,vW.x)*smoothstep(20.,110.,vW.z);
 vec3 snow=vec3(0.);
#if GFX>0
 if(c1.z>.02){ // ondulações de vento na neve
  vec2 e=vec2(.03,0.),s1=vec2(xz.x*.8+xz.y*.6,(-xz.x*.6+xz.y*.8)*.34);float t0=texture(tN,s1/9.).g,t1=texture(tN,s1/9.+e.xy).g,t2=texture(tN,s1/9.+e.yx).g;vec2 q=vec2(t0-t1,(t0-t2)*.34)*3.6*(1.-fr*.55);snow=vec3(q.x*.8-q.y*.6,0.,q.x*.6+q.y*.8);}
#endif
 for(int k=0;k<3;k++)if(hb[k]>.002){int i=id[k];vec4 b=vec4(0.,0.,.85,.9);bool s=i==6&&sd;if(fr>.97&&i!=6){}else if(s)camB(6,ps,dxs,dys,0.,fr,b);else camB(i,xz,dxz,dyz,mk,fr,b);
  vec3 c=lin3(A[k].rgb);float r=b.z,st=1.;
  if(i==0){c=mix(c,dot(c,vec3(.3,.59,.11))*vec3(1.18,1.02,.62),.2+.5*smoothstep(.35,.75,nA.g*.7+nB.a*.3));c*=mix(vec3(.66,.72,.6),vec3(1.5,1.17,.72),smoothstep(.22,.85,nA.r*.6+nB.r*.3+nB.b*.12))*.88;r=max(r,.78);}
  else if(i==1){c=mix(c,dot(c,vec3(.3,.59,.11))*vec3(1.14,1.,.7),.42);c*=.92*mix(vec3(.72,.76,.72),vec3(1.12,1.02,.86),nA.g);r=max(r,.8);}
  else if(i==2)c*=mix(.72,1.2,nA.r);
  else if(i==3){st=1.5;r=mix(.5,.8,nB.b);c*=mix(vec3(.6,.655,.75),vec3(.74,.745,.76),smoothstep(.25,.75,nA.g*.6+nB.a*.4));nw+=snow*hb[k];}
  else if(i==4){c*=mix(mix(vec3(.8,.76,.66),vec3(1.5,1.38,1.2),smoothstep(-.75,.1,vW.y)),vec3(.62,.62,.58),wetH)*mix(.75,1.2,nA.g);}
  else if(i==5){c=mix(c,dot(c,vec3(.3,.59,.11))*vec3(1.05,1.,.93),.22);c*=.86*mix(vec3(.88,.84,.8),vec3(1.1,1.06,1.),nA.r);st=1.25;r=max(r,.8);}
  else if(i==6){c*=mix(vec3(.85),vec3(1.5,1.02,.66),dsr)*mix(.75,1.2,nA.g);st=1.3;}
  else if(i==7)c*=mix(.78,1.14,nA.g);
  else c*=mix(vec3(.82),vec3(1.05),nA.r);
  cr+=c*hb[k];rg+=r*hb[k];ao+=b.w*hb[k];hh+=A[k].a*hb[k];
  vec3 T=s?(ax?vec3(0.,0.,1.):vec3(1.,0.,0.)):vec3(1.,0.,0.),Bt=s?vec3(0.,-1.,0.):vec3(0.,0.,1.);nw+=(T*b.x+Bt*b.y)*hb[k]*st;}
 cr*=mix(.86,1.1,nB.a)*mix(.7,1.,ao);
 tSub=smoothstep(.0,.06,(WY)-vW.y)*step(70.,vW.z)*step(vW.x,95.);
 // chão encharcado e poças
 if(wetH>.001){float pd=smoothstep(.0,.13,wetH*.92-hh*.55-nB.g*.3-nA.r*.34)*smoothstep(.965,.992,N0.y);cr*=mix(1.,.5,wetH);rg=mix(rg,mix(.42,.05,pd),wetH);nw*=1.-pd*.93;cr=mix(cr,cr*.55,pd);}
#ifdef ROAD
 ROADF
#endif
 tRgh=mix(clamp(rg,.04,1.),1.,tSub);tAOc=ao;tWN=normalize(N0+nw*NSTR);
 diffuseColor.rgb*=cr;
`;
// estrada: vR = lateral, comprimento, meia-largura, distância até o fim · vO = distância a outro asfalto, a estrada de terra, prioridade baixa, tipo
const ROADF=`
 float la=abs(vR.x),wd=vR.z,d0=la-wd;bool terra=vO.w>.5;
 if(vO.z>.5&&vO.x<0.)discard;if(d0>0.&&min(vO.x,vO.y)<min(0.,d0))discard;if(terra&&d0>0.&&vO.x<d0)discard;
 float ed=max(d0,2.-vR.w),en=(nB.r-.5)*.9+(nB.b-.5)*.5+(hh-.5)*.35;
 float edge=max(abs(xz.x),abs(xz.y));ed=max(ed,(edge-248.+nB.g*4.)*.6);
 vec4 nR=texture(tN,vR.xy/23.+.11);
 float cob=clamp((c1.z*1.05+c2.x*.95),0.,1.); // neve ou areia por cima
 if(!terra){
  float dj=ed;if(d0<0.||vO.x<0.)dj=min(ed,vO.x);
  float trk=exp(-pow((la-wd*.5)/(wd*.21),2.)); // trilhas dos pneus
  float m=smoothstep(.12,-.1,dj+en*.55+.12);
  vec2 uv=vec2(vR.x,vR.y),dux=dFdx(uv),duy=dFdy(uv);vec4 a=vec4(0.),b=vec4(0.),q;float rk=smoothstep(.45,.55,nR.a);
  camA(9,uv,dux,duy,rk,smoothstep(35.,90.,dist),a);camB(9,uv,dux,duy,rk,smoothstep(35.,90.,dist),b);
  // direção da estrada no mundo (gradiente da lateral)
  vec2 gx=normalize(vec2(dux.x*dyz.y-duy.x*dxz.y,duy.x*dxz.x-dux.x*dyz.x)+1e-9)*sign(dxz.x*dyz.y-dxz.y*dyz.x);vec2 gs=vec2(-gx.y,gx.x);if(dot(gs,vec2(dux.y*dyz.y-duy.y*dxz.y,duy.y*dxz.x-dux.y*dyz.x)*sign(dxz.x*dyz.y-dxz.y*dyz.x))<0.)gs=-gs;
  vec3 ac=lin3(a.rgb)*mix(.8,1.35,nA.r)*mix(.9,1.12,nB.a);float ar=mix(b.z,.78,.4);
  ac*=mix(1.,.8,trk*.8);ac*=mix(1.,.72,exp(-la*la*1.6)*smoothstep(.35,.7,nR.g)); // borracha e óleo
  // remendos retangulares
  vec2 cel=vec2(floor(vR.y/8.5),step(0.,vR.x));float h1=fract(sin(dot(cel,vec2(12.9898,78.233)))*43758.5453),h2=fract(h1*57.31),h3=fract(h1*913.7);
  if(h1>.7){vec2 c=vec2((cel.y*2.-1.)*wd*.5,(cel.x+.3+.4*h2)*8.5),hf=vec2(wd*(.18+.24*h3),.8+2.4*h2);vec2 e=abs(vR.xy-c)-hf+(nB.rg-.5)*.12;float rp=max(e.x,e.y),in1=smoothstep(.03,-.03,rp);ac=mix(ac,lin3(a.rgb)*mix(.5,.74,h3),in1);ar=mix(ar,.7,in1);ac*=1.-.6*smoothstep(.06,.0,abs(rp));b.xy*=mix(1.,.5,in1);}
  // buracos com brita
  float pot=smoothstep(.735,.775,nR.r*.72+nB.g*.36);vec4 ga,gb;if(pot>.01&&dist<90.){camA(7,xz,dxz,dyz,0.,0.,ga);camB(7,xz,dxz,dyz,0.,0.,gb);ac=mix(ac,lin3(ga.rgb)*.62,pot);b=mix(b,gb,pot);}ac*=1.-.5*smoothstep(.0,.5,pot)*(1.-pot)*2.;
  // pintura gasta
  float wr=nR.b*.5+nB.b*.5+nB.a*.25,ds=dist*.0009,fd=1.-pot,jx=smoothstep(3.4,3.9,vO.x);
  float lc=0.;if(wd>3.5){float g=.07;lc=smoothstep(.045+ds,.03,abs(la-.12))*mix(1.,step(.42,fract(vR.y/9.)),step(0.,vR.x));}else lc=smoothstep(.055+ds,.04,la)*step(.5,fract(vR.y/6.));
  float lb=smoothstep(.06+ds,.045,abs(la-(wd-.38)));
  float fx=0.;if(max(abs(xz.x),abs(xz.y))<95.&&wd>2.9){fx=step(1.1,vO.x)*step(vO.x,3.7)*step(la,wd-.45)*smoothstep(.27,.23,abs(fract(vR.x/1.0+.5)-.5));fx=max(fx,step(4.5,vO.x)*step(vO.x,4.9)*step(la,wd-.4));}
  float gast=smoothstep(.34,.62,wr+.18)*(1.-.45*trk);float gt=smoothstep(.62,.53,wr*.8+trk*.16+(nB.b-.5)*.22+(.5-a.a)*.2)*.85;
  vec3 am=vec3(.52,.33,.06),br=vec3(.55,.54,.5);float pl=max(lc*jx,0.)*gt;ac=mix(ac,am*mix(.7,1.,nB.b),pl);float pb=max(lb*jx,fx)*gt;ac=mix(ac,br*mix(.7,1.,nB.b),pb);ar=mix(ar,.6,max(pl,pb));
  // sujeira nas beiradas, neve/areia por cima
  float suj=smoothstep(-1.5,.1,dj+(nB.r-.5)*1.4);ac=mix(ac,ac*.55+cr*.4,suj*.75);
  float cq=cob*(.62+.5*nR.g+.45*(nB.r-.5)+.34*smoothstep(-2.,0.,dj)-.4*trk)+(nB.b-.5)*.22+(.5-a.a)*.12,cv=smoothstep(.43,.53,cq)*step(.02,cob);ac=mix(ac,ac*.5+cr*.12,smoothstep(.25,.45,cq)*step(.02,cob));ar=mix(ar,.35,smoothstep(.3,.45,cq)*c1.z);m*=1.-cv*.97;
  // poças rasas no pântano
  float pan=smoothstep(30.,120.,-xz.x+20.)*smoothstep(20.,110.,xz.y),pc=smoothstep(.6,.72,nR.g*.7+nB.g*.32)*pan;ar=mix(ar,.06,pc);ac*=1.-.5*pc;b.xy*=1.-.95*pc;
  vec3 an=vec3(gx.x,0.,gx.y)*b.x+vec3(gs.x,0.,gs.y)*b.y;
  cr=mix(cr,ac*mix(.7,1.,b.w),m);rg=mix(rg,ar,m);nw=mix(nw,an*.8,m);ao=mix(ao,b.w,m);
 }else{
  float rz=(la-.92-(nR.r-.5)*.25)/.3,rut=exp(-rz*rz),m=smoothstep(.35,-.45,ed+en*1.1),mid=smoothstep(.55,.1,la+(nR.g-.5)*.9);
  vec4 a,b,a2,b2;camA(4,xz,dxz,dyz,mk,fr,a);camB(4,xz,dxz,dyz,mk,fr,b);camA(7,xz,dxz,dyz,mk,fr,a2);camB(7,xz,dxz,dyz,mk,fr,b2);
  float g=smoothstep(.35,.65,nR.a*.8+(a2.a-a.a)*.45+.12);vec3 dc=mix(lin3(a.rgb)*mix(vec3(1.75,1.55,1.3),vec3(1.),wetH),lin3(a2.rgb),g)*mix(vec3(1.),vec3(2.1,1.85,1.6),dsr)*mix(.85,1.12,nA.r);
  float dr=mix(b.z,b2.z,g);dc*=1.-.32*rut;m*=1.-mid*.8*(1.-dsr*.6);
  float cv=smoothstep(.3,.6,cob*(.72+.4*nR.g-.5*rut));m*=1.-cv*.85;
  float pan=smoothstep(30.,120.,-xz.x+20.)*smoothstep(20.,110.,xz.y),pc=rut*smoothstep(.5,.62,nR.g+.12*nB.r)*pan;
  vec2 gx=normalize(vec2(dFdx(vR.x)*dyz.y-dFdy(vR.x)*dxz.y,dFdy(vR.x)*dxz.x-dFdx(vR.x)*dyz.x)+1e-9)*sign(dxz.x*dyz.y-dxz.y*dyz.x);
  vec2 bn=mix(b.xy,b2.xy,g)+gx*sign(vR.x)*(rz*rut)*-.75;dr=mix(dr,.05,pc);dc*=1.-.45*pc;bn*=1.-.92*pc;
  cr=mix(cr,dc*mix(.7,1.,mix(b.w,b2.w,g)),m);rg=mix(rg,dr,m);nw=mix(nw,vec3(bn.x,0.,bn.y),m);
 }
`;
const U={tA:{value:null},tB:{value:null},tN:{value:null}};
function chao(road,ct,cw){if(!g2)return M(0x5a5f3a);const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0,envMapIntensity:.8});m.defines=Object.assign({},m.defines,road?{ROAD:1}:{},{STANDARD:''});if(road){m.polygonOffset=true;m.polygonOffsetFactor=-1.5;m.polygonOffsetUnits=-6}
 const NST=['.9','1.05','1.1'][GFX];
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{tC1:{value:ct[0]},tC2:{value:ct[1]},uCt:{value:cw}});
  s.vertexShader=(road?'attribute vec4 aR;attribute vec4 aO;varying vec4 vR;varying vec4 vO;':'')+'varying vec3 vW;varying vec3 vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position+vec3(modelMatrix[3]);vWN=normal;'+(road?'vR=aR;vO=aO;':''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n#define GFX '+GFX+'\n'+HEAD).replace('#include <map_fragment>',MAPF.replace(/WY/g,WATER_Y.toFixed(3)).replace('NSTR',NST).replace(' ROADF',()=>road?ROADF:'')).replace('#include <roughnessmap_fragment>','float roughnessFactor=tRgh;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(tWN,0.)).xyz);').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=tAOc;reflectedLight.indirectSpecular*=tAOc*(1.-tSub);reflectedLight.directSpecular*=1.-tSub;')};
 m.customProgramCacheKey=()=>'zzchao'+(road?1:0);return m}
// ---- malha em blocos de 64 m com 4 níveis de detalhe e saias ----
const BL=64,blocos=[];
const nrm=(A,x,z,o)=>{const i=Math.max(1,Math.min(N-2,Math.round(x+HM))),j=Math.max(1,Math.min(N-2,Math.round(z+HM))),k=j*N+i,dx=(A[k-1]-A[k+1])/2,dz=(A[k-N]-A[k+N])/2,l=32767/Math.hypot(dx,1,dz);o[0]=dx*l;o[1]=l;o[2]=dz*l};
function lodIndex(st){const n=BL/st,W=BL+1,ix=[];for(let j=0;j<BL;j+=st)for(let i=0;i<BL;i+=st){const a=j*W+i,b=a+st,c=a+W*st,d=c+st;ix.push(a,c,b,b,c,d)}const S0=W*W;for(let q=0;q<4;q++)for(let i=0;i<BL;i+=st){const e=t=>q==0?t:q==1?(BL)*W+t:q==2?t*W:t*W+BL,a=e(i),b=e(i+st),sa=S0+q*W+i,sb=S0+q*W+i+st;q==0||q==3?ix.push(a,b,sa,b,sb,sa):ix.push(a,sa,b,b,sa,sb)}return new THREE.BufferAttribute(new Uint16Array(ix),1)}
function blocosBuild(mat){const L=[1,2,4,8].map(lodIndex),W=BL+1,nv=W*W+4*W,o=[0,0,0],V=TER.V,Y=TER.Y;
 for(let bj=0;bj<9;bj++)for(let bi=0;bi<9;bi++){const p=new Float32Array(nv*3),q=new Int16Array(nv*4),x0=bi*BL-HM,z0=bj*BL-HM;let lo=1e9,hi=-1e9;
  const set=(k,i,j,dy)=>{const x=x0+i,z=z0+j,y=Y[(z+HM)*N+x+HM];p[k*3]=i-BL/2;p[k*3+1]=y-dy;p[k*3+2]=j-BL/2;nrm(V,x,z,o);q[k*4]=o[0];q[k*4+1]=o[1];q[k*4+2]=o[2];lo=Math.min(lo,y);hi=Math.max(hi,y)};
  for(let j=0;j<W;j++)for(let i=0;i<W;i++)set(j*W+i,i,j,0);for(let i=0;i<W;i++){set(W*W+i,i,0,1.6);set(W*W+W+i,i,BL,1.6);set(W*W+2*W+i,0,i,1.6);set(W*W+3*W+i,BL,i,1.6)}
  const pa=new THREE.BufferAttribute(p,3),na=new THREE.BufferAttribute(q,4,true),c=new THREE.Vector3(0,(lo+hi)/2,0),g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',na);g.setIndex(L[0]);g.boundingSphere=new THREE.Sphere(c,Math.hypot(BL/2*1.4143,(hi-lo)/2+1));g.boundingBox=new THREE.Box3(new THREE.Vector3(-BL/2,lo-2,-BL/2),new THREE.Vector3(BL/2,hi,BL/2));
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.position.set(x0+BL/2,0,z0+BL/2);m.updateMatrix();m.matrixAutoUpdate=false;m.renderOrder=2;m.name='chao';S.add(m);blocos.push({m,g,x:x0,z:z0,l:0})}
 const lim=[[28,80,170],[40,120,250],[72,180,330]][GFX];let f=0;
 const lod=()=>{const x=cam.position.x,z=cam.position.z,y=cam.position.y-heightAt(x,z);for(const b of blocos){const d=Math.hypot(Math.max(0,b.x-x,x-b.x-BL),Math.max(0,b.z-z,z-b.z-BL),Math.max(0,y-4)),l=d<lim[0]?0:d<lim[1]?1:d<lim[2]?2:3;if(l!=b.l){b.l=l;b.g.setIndex(L[l])}}};TER.lod=lod;TER.blocos=blocos;onUpdate(()=>{if(f++%6==0)lod()})}
// ---- terreno distante ----
const farH=(x,z)=>{const e=Math.max(Math.abs(x),Math.abs(z));if(e<=HM-1)return heightAt(x,z);const b=biomeAt(x,z),c=HM-1,cx=Math.max(-c,Math.min(c,x)),cz=Math.max(-c,Math.min(c,z)),h=heightAt(cx,cz),k=sstep(0,150,e-c),q=sstep(0,400,e-c);return mix(h,(b.neve*34+b.floresta*24+b.grama*20+b.deserto*17+b.pantano*13)*(.55+.75*TER.ridge(x/170,z/170,4)),k)+q*55*Math.pow(TER.ridge(x/310+3,z/310,4),2)*(b.neve*1.5+b.floresta+b.grama+b.deserto*.7+b.pantano*.7)};
function longe(){const st=16,R0=800,n=2*R0/st+1,ct=mkCtl(201,8,800,farH),mat=chao(0,ct,new THREE.Vector3(800+4,1/(201*8),0)),id=new Int32Array(n*n).fill(-1),p=[],q=[],ix=[];
 const vt=(i,j)=>{const k=j*n+i;if(id[k]>=0)return id[k];const x=i*st-R0,z=j*st-R0,e=Math.max(Math.abs(x),Math.abs(z)),y=farH(x,z)-(e<HM?2.5:0),s=8;p.push(x,y,z);const v=new THREE.Vector3(farH(x-s,z)-farH(x+s,z),2*s,farH(x,z-s)-farH(x,z+s)).normalize();q.push(v.x,v.y,v.z);return id[k]=p.length/3-1};
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const x=i*st-R0+8,z=j*st-R0+8;if(Math.max(Math.abs(x),Math.abs(z))<HM-16)continue;const a=vt(i,j),b=vt(i+1,j),c=vt(i,j+1),d=vt(i+1,j+1);ix.push([a,c,b,b,c,d,x,z])}
 // quatro setores para o corte por visão
 for(let s=0;s<4;s++){const I=[];for(const t of ix){const w=Math.abs(t[6])>Math.abs(t[7])?(t[6]>0?0:1):(t[7]>0?2:3);if(w==s)I.push(t[0],t[1],t[2],t[3],t[4],t[5])}const mp=new Map(),pp=[],qq=[],jj=I.map(v=>{let k=mp.get(v);if(k===undefined){k=mp.size;mp.set(v,k);pp.push(p[v*3],p[v*3+1],p[v*3+2]);qq.push(q[v*3],q[v*3+1],q[v*3+2])}return k}),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(qq,3));g.setIndex(jj);g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.matrixAutoUpdate=false;m.renderOrder=3;m.name='longe';S.add(m)}}
// ---- estradas ----
const roadMs=[];TER.estradas=roadMs;
function estradas(mat){const NV=TER.V,o=[0,0,0];ROADS.forEach((r,ri)=>{const P=r.p,n=P.length,fech=P[0][0]==P[n-1][0]&&P[0][1]==P[n-1][1],terra=r.t=='terra',w=r.w,lat=terra?[-w-1.8,-w-1.2,-w-.6,-w,-1.3,0,1.3,w,w+.6,w+1.2,w+1.8]:[-w-2.2,-w-1.3,-w-.4,-w*.55,0,w*.55,w+.4,w+1.3,w+2.2],dir=[];
  for(let i=1;i<n;i++){const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);dir.push([(P[i][0]-P[i-1][0])/l,(P[i][1]-P[i-1][1])/l,l])}
  const tot=dir.reduce((a,d)=>a+d[2],0),mit=i=>{let a=dir[i-1],b=dir[i];if(fech&&(i==0||i==n-1)){a=dir[n-2];b=dir[0]}a=a||b;b=b||a;const mx=-(a[1]+b[1]),mz=a[0]+b[0],l=Math.hypot(mx,mz),k=l/2;return[mx/l/k,mz/l/k]};
  const rows=[];let s=0;for(let i=1;i<n;i++){const d=dir[i-1],m0=mit(i-1),m1=mit(i),nx=-d[1],nz=d[0],q=Math.round(d[2]/(GFX?1:2));for(let k=i==1?0:1;k<=q;k++){const t=k/q,al=t*d[2],a=k==0?m0:k==q?m1:[nx,nz];rows.push([P[i-1][0]+d[0]*al,P[i-1][1]+d[1]*al,a[0],a[1],s+al,nx,nz])}s+=d[2]}
  const asf=ROADS.filter((q,i)=>i!=ri&&q.t!='terra'),ter=ROADS.filter((q,i)=>i!=ri&&q.t=='terra'),dm=(L,x,z)=>{let b=40;for(const q of L)b=Math.min(b,TER.roadNear(q,x,z));return b};
  const bg=BRIDGES.filter(b=>b.road==ri),CH=GFX?72:40;
  for(let c0=0;c0<rows.length-1;c0+=CH){const c1=Math.min(rows.length-1,c0+CH),p=[],q=[],A=[],O=[],ix=[],m=lat.length;
   for(let i=c0;i<=c1;i++){const h=rows[i];for(let j=0;j<m;j++){let l=lat[j];for(const b of bg)if(Math.hypot(h[0]-b.x,h[1]-b.z)<b.len+1.2)l=Math.max(-b.w+.02,Math.min(b.w-.02,l));const x=h[0]+h[2]*l,z=h[1]+h[3]*l,onB=bg.some(b=>Math.hypot(h[0]-b.x,h[1]-b.z)<b.len+1.2);p.push(x,(onB?heightAt(h[0]+h[2]*l*.8,h[1]+h[3]*l*.8):TER.at(NV,x,z))+(j==0||j==m-1?.004:.014),z);if(onB)q.push(0,32767,0,0);else{nrm(NV,x,z,o);q.push(o[0],o[1],o[2],0)}
     A.push(l,h[4],w,terra?Math.min(tot-h[4],20):20);O.push(dm(asf,x,z),dm(ter,x,z),ri==1||ri==2||terra?1:0,terra?1:0)}}
   for(let i=0;i<c1-c0;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+1,c=a+m,d=c+1;ix.push(a,b,c,b,d,c)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int16Array(q),4,true));g.setAttribute('aR',new THREE.Float32BufferAttribute(A,4));g.setAttribute('aO',new THREE.Float32BufferAttribute(O,4));g.setIndex(ix);g.computeBoundingSphere();const M0=new THREE.Mesh(g,mat);M0.receiveShadow=true;M0.matrixAutoUpdate=false;M0.name='estrada';M0.renderOrder=1;S.add(M0);roadMs.push(M0)}})}
// ---- pontes ----
function pontes(){const mk=(m,n)=>new THREE.MeshStandardMaterial({map:m,normalMap:n,roughness:.9,envMapIntensity:.7}),mc=mk(tCon,nCon),mw=mk(tTab,nTab),uvB=(w,h,d,s)=>{const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,L=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;u.setXY(i,u.getX(i)*L[f][0]*s,u.getY(i)*L[f][1]*s)}return g};
 for(const b of BRIDGES){const R=ROADS[b.road];TER.roadNear(R,b.x,b.z);let dx=0,dz=1;for(let i=1;i<R.p.length;i++){const a=R.p[i-1],c=R.p[i];if((b.z-a[1])*(b.z-c[1])<=0){const l=Math.hypot(c[0]-a[0],c[1]-a[1]);dx=(c[0]-a[0])/l;dz=(c[1]-a[1])/l}}
  const ang=Math.atan2(dx,dz),y=heightAt(b.x,b.z),L=b.len+1,W=b.w,gs=[],add=(w,h,d,x,yy,z,s,rx,rz)=>{const g=uvB(w,h,d,s||.4);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,yy,z);gs.push(g)};
  if(b.t=='concreto'){add(2*W,.55,2*L,0,-.31,0);for(const s of[-1,1]){add(.5,.3,2*L,s*(W-.25),.12,0);for(let k=0;k<=8;k++){if(s>0&&(k==5))continue;add(.24,.72,.24,s*(W-.25),.6,-L+.3+k*(2*L-.6)/8,.7,0,s>0&&k==4?.22:0)}add(.2,.16,s>0?L*1.02:2*L,s*(W-.25),1.02,s>0?-L*.49:0);add(.14,.12,s>0?L*.96:2*L-.2,s*(W-.25),.66,s>0?-L*.5:0);if(s>0)add(.2,.16,L*.7,s*(W-.25),1.02,L*.65)}for(const s of[-1,1]){add(2*W-.6,2.6,.7,0,-1.75,s*(L-1.2));add(2*W-1.4,2.6,.6,0,-1.8,s*2.4)}}
  else{const np=Math.round(2*L/.32);for(let k=0;k<np;k++){const j=((k*7919)%13)/13-.5,z=-L+(k+.5)*2*L/np;if(k==9||k==31)continue;const g=uvB(2*W+.1+j*.35,.09,2*L/np-.03,.5);g.rotateY(j*.03);g.rotateZ(j*.012);g.translate(j*.07,-.035+j*.012,z);gs.push(g)}for(const x of[-W+.5,0,W-.5])add(.28,.34,2*L,x,-.27,0,.5);for(const s of[-1,1]){for(let k=0;k<=5;k++)add(.16,1.15,.16,s*(W+.02),.5,-L+.4+k*(2*L-.8)/5,.6,0,((k*5)%3-1)*.05);add(.07,.15,2*L-.4,s*(W+.02),1.,0,.6,.006*s);add(.07,.13,2*L-.4,s*(W+.02),.55,0,.6)}for(const z of[-L+1.6,L-1.6])for(const x of[-W+.4,W-.4])add(.3,2.6,.3,x,-1.6,z,.5)}
  const g=THREE.BufferGeometryUtils.mergeBufferGeometries(gs),m=new THREE.Mesh(g,b.t=='concreto'?mc:mw);m.position.set(b.x,y+(b.t=='concreto'?0:.0),b.z);m.rotation.y=ang;m.castShadow=m.receiveShadow=true;m.name='ponte';S.add(m);m.updateMatrixWorld();
  for(const s of[-1,1]){const ox=s*(W+(b.t=='concreto'?.3:.42)),c=Math.cos(ang),q=Math.sin(ang),o={x:b.x+ox*c,z:b.z-ox*q,w:b.t=='concreto'?.8:.62,d:L,h:1.1,r:ang};obs.push(o);const h=new THREE.Mesh(new THREE.BoxGeometry(.3,1.1,2*L),new THREE.MeshBasicMaterial());h.position.set(o.x,y+.5,o.z);h.rotation.y=ang;h.visible=false;S.add(h);h.updateMatrixWorld();solid.push(h)}}}
// ---- água ----
function agua(){const V=TER.V,Wn=mkWaterN(),x0=-232,z0=70,x1=96,z1=262,w=x1-x0+1,h=z1-z0+1,hd=new Uint16Array(w*h),toH=v=>{const f=new Float32Array(1),u=new Uint32Array(f.buffer);f[0]=v;const x=u[0],s=(x>>16)&0x8000,e=((x>>23)&255)-112,m=(x>>13)&1023;return e<=0?s:s|(e<<10)|m};
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)hd[j*w+i]=toH(WATER_Y-V[(j+z0+HM)*N+i+x0+HM]);const T=new THREE.DataTexture(hd,w,h,THREE.RedFormat,THREE.HalfFloatType);T.magFilter=T.minFilter=THREE.LinearFilter;T.generateMipmaps=false;T.needsUpdate=true;
 const st=4,p=[],ix=[];for(let z=z0;z<z1-2;z+=st)for(let x=x0;x<x1-2;x+=st){let a=9;for(let j=0;j<=st;j++)for(let i=0;i<=st;i++)a=Math.min(a,V[(z+j+HM)*N+x+i+HM]);if(a<WATER_Y){const k=p.length/3;p.push(x,0,z,x+st,0,z,x,0,z+st,x+st,0,z+st);ix.push(k,k+2,k+1,k+1,k+2,k+3)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((v,i)=>i%3==1?1:0),3));g.setIndex(ix);g.computeBoundingSphere();
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.06,metalness:0,transparent:true,depthWrite:false,envMapIntensity:.85}),u={tHd:{value:T},tWn:{value:Wn},tN:U.tN,uT:{value:0}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D tHd,tWn,tN;uniform float uT;varying vec3 vW;vec3 wN;`).replace('#include <map_fragment>',`
 vec2 xz=vW.xz;float dp=texture2D(tHd,(xz-vec2(${x0}.,${z0}.)+.5)/vec2(${w}.,${h}.)).r;if(dp<-.03)discard;
 float ds=length(vW-cameraPosition),ab=smoothstep(.1,2.2,dp);
 vec4 a=texture2D(tWn,xz*.37+vec2(uT*.03,uT*.019)),b=texture2D(tWn,vec2(xz.y,-xz.x)*.13+vec2(-uT*.012,uT*.017)),c=texture2D(tWn,xz*.047+vec2(uT*.006,-uT*.004));
 vec2 nn=((a.xy+b.xy)*.5-.502)*mix(.16,.34,ab)+(c.xy-.502)*.22;nn*=mix(1.,.35,smoothstep(20.,130.,ds));wN=normalize(vec3(nn.x,1.,nn.y));
 vec3 V=normalize(cameraPosition-vW);float fz=pow(1.-max(dot(V,wN),0.),5.),pth=max(dp,0.)/max(.25,V.y);
 vec3 sh=mix(vec3(.105,.095,.055),vec3(.018,.03,.022),smoothstep(0.,1.6,dp));
 float al=1.-exp(-pth*1.05);
 // espuma e sujeira na margem
 float ln=dp*9.-uT*.22+texture2D(tN,xz/9.).r*3.2,fo=smoothstep(.2,.02,dp)*smoothstep(.55,.95,sin(ln*1.7)*.5+.5)*smoothstep(.42,.68,texture2D(tN,xz/3.1+uT*.004).b);
 float bor=smoothstep(-.03,.03,dp);
 sh=mix(sh,vec3(.42,.42,.36),fo*.7);diffuseColor.rgb=sh;diffuseColor.a=clamp(max(max(al,.1+fz*1.1),fo*.6),0.,.985)*bor;`).replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(wN,0.)).xyz);')};
 const me=new THREE.Mesh(g,m);me.position.y=WATER_Y;me.renderOrder=2;me.receiveShadow=true;me.name='agua';S.add(me);TER.agua=me;onUpdate((dt,now)=>{u.uT.value=now/1000%10000})}
onBuild(20,'terreno',async()=>{TER.build();U.tA.value=arrA;U.tB.value=arrB;U.tN.value=mkNoise();const t0=performance.now(),V=TER.V;const ct=mkCtl(N,1,HM,(x,z)=>V[Math.max(0,Math.min(N-1,z+HM))*N+Math.max(0,Math.min(N-1,x+HM))]);C1=ct[2];C2=ct[3];TER.msSolo=performance.now()-t0;
 const cw=new THREE.Vector3(HM+.5,1/N,0);blocosBuild(chao(0,ct,cw));longe();estradas(chao(1,ct,cw));pontes();agua();TER.msVis=performance.now()-t0});
})();
