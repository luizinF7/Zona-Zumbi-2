// Efeitos: sangue, faíscas, poeira, fumaça, explosões e manchas. Tudo em dois lotes (partículas e decalques), sem criar malhas durante o jogo.
// API: splat(p,n,mat) fxImpact(ponto,normal,tipo) fxSmoke(p,forca) fxExplosion(p,raio) fxGore(p,raio) fxAcid(p,fim) fxPool(p,tipo) fxDecal(p,normal,quadro,tam,vida)
// compatibilidade com o código antigo: pm/spm só identificam o tipo de respingo; pools ainda aceita {m,t}
const pg=new THREE.SphereGeometry(.035,4,3),pm=new THREE.MeshBasicMaterial({color:0x9a1010}),spm=new THREE.MeshBasicMaterial({color:0xffc98a}),prt=[],pools=[],plG=new THREE.CircleGeometry(.9,10),plM=new THREE.MeshBasicMaterial({color:0x4a0606,transparent:true,opacity:0,depthWrite:false});plM.visible=false;
const FXN=[220,480,800][GFX],FXK=[.45,.8,1][GFX];
const fP={n:0,p:new Float32Array(FXN*3),v:new Float32Array(FXN*3),c:new Float32Array(FXN*3),t:new Float32Array(FXN),T:new Float32Array(FXN),s0:new Float32Array(FXN),s1:new Float32Array(FXN),a:new Float32Array(FXN),g:new Float32Array(FXN),dr:new Float32Array(FXN),r:new Float32Array(FXN),w:new Float32Array(FXN),q:new Uint8Array(FXN),add:new Float32Array(FXN),st:new Float32Array(FXN),hit:new Uint8Array(FXN),fi:new Float32Array(FXN)};
let fxTexP=null,fxTexD=null,fxMesh=null,fxDec=null,fxShake=0,fxCur=0;
onLoad('efeitos',async()=>{[fxTexP,fxTexD]=await Promise.all([loadTex('assets/zumbis/part.webp',{srgb:false,repeat:0}),loadTex('assets/zumbis/decal.webp',{srgb:true,repeat:0})]);for(const t of[fxTexP,fxTexD])t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping});
const fA={};
onBuild(68,'efeitos',()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 for(const[n,k]of[['aP',4],['aC',4],['aR',3],['aV',3]]){const a=new THREE.InstancedBufferAttribute(new Float32Array(FXN*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);fA[n]=a}g.instanceCount=0;
 const m=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{tA:{value:null},uL:{value:new THREE.Color(1,1,1)}}]),fog:true,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,
  vertexShader:`attribute vec4 aP,aC;attribute vec3 aR,aV;varying vec2 vUv;varying vec4 vC;varying float vAd;
#include <fog_pars_vertex>
void main(){float q=aR.y;vec2 o=vec2(mod(q,4.),3.-floor(q/4.+.001));vUv=(o+position.xy*.496+.5)*.25;vC=aC;vAd=aR.z;vec4 mvPosition=viewMatrix*vec4(aP.xyz,1.);float s=aP.w;vec3 vv=mat3(viewMatrix)*aV;float l=length(vv.xy);vec2 e;
if(dot(aV,aV)>1e-6){vec2 d=l>1e-4?vv.xy/l:vec2(0.,1.);e=d*position.y*(s+l*.5)+vec2(d.y,-d.x)*position.x*s;}else{float c=cos(aR.x),n=sin(aR.x);e=mat2(c,n,-n,c)*position.xy*s;}
mvPosition.xy+=e;gl_Position=projectionMatrix*mvPosition;if(s>.15){vec4 k=projectionMatrix*(mvPosition+vec4(0.,0.,min(s*1.3,-mvPosition.z*.6),0.));gl_Position.z=k.z/k.w*gl_Position.w;}
#include <fog_vertex>
}`,
  fragmentShader:`uniform sampler2D tA;uniform vec3 uL;varying vec2 vUv;varying vec4 vC;varying float vAd;
#include <common>
#include <fog_pars_fragment>
void main(){vec4 t=texture2D(tA,vUv);float a=t.a*vC.a;if(a<.004)discard;vec3 c=t.rgb*vC.rgb*mix(uL,vec3(1.),vAd);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
if(vAd<.5){
#include <fog_fragment>
}
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vAd));}`});m.uniforms.tA.value=fxTexP;fxMesh=new THREE.Mesh(g,m);fxMesh.frustumCulled=false;fxMesh.renderOrder=8;S.add(fxMesh);decInit()});
// ---- emissor
function fxP(x,y,z,vx,vy,vz,o){let i;if(fP.n<FXN)i=fP.n++;else i=fxCur=(fxCur+1)%FXN;const k=i*3;fP.p[k]=x;fP.p[k+1]=y;fP.p[k+2]=z;fP.v[k]=vx;fP.v[k+1]=vy;fP.v[k+2]=vz;const c=o.c;fP.c[k]=c[0];fP.c[k+1]=c[1];fP.c[k+2]=c[2];fP.t[i]=0;fP.T[i]=o.T;fP.s0[i]=o.s;fP.s1[i]=o.e===undefined?o.s:o.e;fP.a[i]=o.a===undefined?1:o.a;fP.g[i]=o.g||0;fP.dr[i]=o.d||0;fP.r[i]=o.r===undefined?Math.random()*6.283:o.r;fP.w[i]=o.w||0;fP.q[i]=o.q;fP.add[i]=o.add||0;fP.st[i]=o.st||0;fP.hit[i]=o.hit||0;fP.fi[i]=o.fi||0}
function fxMv(a,b){for(const k of['p','v','c'])for(let j=0;j<3;j++)fP[k][a*3+j]=fP[k][b*3+j];for(const k of['t','T','s0','s1','a','g','dr','r','w','q','add','st','hit','fi'])fP[k][a]=fP[k][b]}
const RI=(a,b)=>a+(Math.random()*(b-a+1)|0),fxn=n=>Math.max(1,Math.round(n*FXK));
const BL=[.16,.006,.005],BLd=[.075,.003,.003],AC=[.32,.55,.03],PU=[.17,.13,.03],SM=[.55,.53,.5];
// ---- sangue
const _f1=new THREE.Vector3(),_f2=new THREE.Vector3(),_f3=new THREE.Vector3(),_fq=new THREE.Quaternion(),_fz=new THREE.Vector3(0,0,1);
function fxJato(p,dx,dy,dz,k,c,dq){c=c||BL;const n=fxn(3+k*3);for(let i=0;i<n;i++){const s=rnd(.4,2.4);fxP(p.x,p.y,p.z,dx*s+rnd(-.7,.7),dy*s+rnd(-.2,1.1),dz*s+rnd(-.7,.7),{c,T:rnd(.22,.45),s:rnd(.05,.1),e:rnd(.16,.34)*(.7+k*.25),q:RI(0,3),g:5,d:2.2,w:rnd(-3,3),a:.95})}
 for(let i=0,m=fxn(1+k);i<m;i++)fxP(p.x,p.y,p.z,dx*rnd(.3,1.4)+rnd(-.3,.3),rnd(-.1,.5),dz*rnd(.3,1.4)+rnd(-.3,.3),{c,T:rnd(.35,.7),s:.08,e:rnd(.3,.55)*(.7+k*.2),q:RI(4,5),d:3,a:.55,w:rnd(-1,1),fi:.04});
 for(let i=0,m=fxn(4+k*5);i<m;i++){const s=rnd(1.5,5);fxP(p.x,p.y,p.z,dx*s+rnd(-1.3,1.3),dy*s+rnd(.2,2.6),dz*s+rnd(-1.3,1.3),{c,T:1.6,s:rnd(.008,.02),q:10,g:9.8,st:.022,hit:dq||1})}}
function splat(p,n,mt){if(!fxMesh)return;_f1.copy(p).sub(cam.position);const l=_f1.length()||1;_f1.multiplyScalar(1/l);
 if(mt===spm)return fxSparks(p,-_f1.x,-_f1.y+.3,-_f1.z,n*2);const c=mt&&mt!==pm?AC:BL;fxJato(p,_f1.x,_f1.y*.5+.12,_f1.z,Math.min(4,n/5),c,c===AC?2:1);
 if(c===BL)fxBehind(p,_f1,n)}
// respingo no chão atrás de quem levou o tiro (e na parede, se houver uma perto)
function fxBehind(p,d,n){const t=rnd(.5,1.5),x=p.x+d.x*t,z=p.z+d.z*t;_f2.set(x,heightAt(x,z),z);if(p.y-_f2.y<3)fxDecal(_f2,null,RI(0,5),rnd(.22,.42)+Math.min(.35,n*.03),26)}
// chamado na morte: a poça nasce quando o corpo assenta (fxPool), aqui só pinga
function fxBlood(p){if(!fxDec)return;for(let i=0;i<2;i++){const x=p.x+rnd(-.5,.5),z=p.z+rnd(-.5,.5);_f3.set(x,heightAt(x,z),z);fxDecal(_f3,null,RI(0,5),rnd(.15,.35),24)}}
function fxPool(p,ty){if(!fxDec)return;_f2.set(p.x,heightAt(p.x,p.z),p.z);fxDecal(_f2,null,ty=='b'?14:RI(6,7),ty=='t'?1.05:ty=='b'?1.5:rnd(.6,.85),34,2.6)}
function fxGore(p,s){if(!fxMesh)return;for(let i=0;i<fxn(3);i++)fxJato(p,rnd(-1,1),rnd(.2,1),rnd(-1,1),3,i%2?PU:BL,i%2?3:1);
 for(let i=0;i<fxn(12);i++)fxP(p.x+rnd(-.4,.4),p.y+rnd(-.4,.4),p.z+rnd(-.4,.4),rnd(-2,2),rnd(0,2),rnd(-2,2),{c:i%3?AC:PU,T:rnd(.9,1.9),s:.3,e:rnd(1,1.8)*s/2.6,q:RI(6,9),d:2.6,a:.42,w:rnd(-.6,.6),fi:.05});
 for(let i=0;i<fxn(20);i++)fxP(p.x,p.y,p.z,rnd(-5,5),rnd(2,7),rnd(-5,5),{c:i%2?BL:PU,T:1.8,s:rnd(.03,.08),q:RI(12,13),g:9.8,w:rnd(-9,9),hit:i%2?1:3});
 _f3.set(p.x,heightAt(p.x,p.z),p.z);fxDecal(_f3,null,14,s*.85,34);for(let i=0;i<4;i++){_f3.set(p.x+rnd(-2,2),0,p.z+rnd(-2,2));_f3.y=heightAt(_f3.x,_f3.z);fxDecal(_f3,null,i%2?14:RI(0,5),rnd(.4,.8),30)}
 fxShake=Math.max(fxShake,.5*Math.max(0,1-p.distanceTo(cam.position)/14))}
function fxAcid(p,end){if(!fxMesh)return;if(!end){if(Math.random()<.6)fxP(p.x+rnd(-.04,.04),p.y+rnd(-.04,.04),p.z+rnd(-.04,.04),rnd(-.2,.2),rnd(-.2,.2),rnd(-.2,.2),{c:AC,T:.35,s:.05,e:.13,q:RI(4,5),a:.6});return}
 _f1.copy(cam.position).sub(p).normalize();fxJato(p,_f1.x*.3,.8,_f1.z*.3,2.5,AC,2);const g=heightAt(p.x,p.z);if(p.y-g<.5){_f2.set(p.x,g,p.z);fxDecal(_f2,null,13,rnd(.45,.65),14)}for(let i=0;i<fxn(4);i++)fxP(p.x,p.y+.1,p.z,rnd(-.3,.3),rnd(.3,.8),rnd(-.3,.3),{c:[.4,.5,.2],T:rnd(.8,1.6),s:.1,e:.5,q:RI(6,9),d:1,a:.28,fi:.1})}
// ---- impactos
function fxSparks(p,dx,dy,dz,n){for(let i=0;i<fxn(n);i++){const s=rnd(2,8);fxP(p.x,p.y,p.z,dx*s+rnd(-2.2,2.2),dy*s+rnd(-1,2.6),dz*s+rnd(-2.2,2.2),{c:[5,rnd(1.6,3),.5],T:rnd(.12,.5),s:rnd(.006,.012),q:10,g:9.8,st:.03,add:1,hit:9})}fxP(p.x,p.y,p.z,0,0,0,{c:[4,2.6,1.2],T:.07,s:.12,e:.2,q:11,add:1})}
function fxDust(p,nx,ny,nz,n,c,s,a){for(let i=0;i<fxn(n);i++){const v=rnd(.3,1.9);fxP(p.x+nx*.04,p.y+ny*.04,p.z+nz*.04,nx*v+rnd(-.45,.45),ny*v+rnd(-.1,.5),nz*v+rnd(-.45,.45),{c,T:rnd(.5,1.2),s:.05*s,e:rnd(.25,.6)*s,q:RI(6,9),d:3.2,a:a||.5,g:-.15,w:rnd(-1,1),fi:.03})}}
function fxChips(p,nx,ny,nz,n,c,s,q){for(let i=0;i<fxn(n);i++){const v=rnd(1,3.6);fxP(p.x+nx*.03,p.y+ny*.03,p.z+nz*.03,nx*v+rnd(-1.3,1.3),ny*v+rnd(.2,2.4),nz*v+rnd(-1.3,1.3),{c,T:rnd(.5,1.1),s:rnd(.008,.026)*s,q:q||RI(12,13),g:9.8,w:rnd(-14,14),hit:9})}}
const FSUP={chao:0,grama:'grama',terra:'floresta',lama:'pantano',areia:'deserto',neve:'neve'};
const GND={grama:[.12,.095,.05],floresta:[.09,.07,.04],neve:[.85,.88,.95],pantano:[.06,.055,.03],deserto:[.48,.35,.2]};
// bioma dominante num ponto
function zonaEm(x,z){const b=biomeAt(x,z);let k='grama',m=-1;for(const q in b)if(b[q]>m){m=b[q];k=q}return k}
function fxImpact(p,n,ty){if(!fxMesh)return;let nx=0,ny=1,nz=0;if(n){nx=n.x;ny=n.y;nz=n.z}
 if(ty=='carne'){_f1.copy(p).sub(cam.position).normalize();fxJato(p,_f1.x,_f1.y*.5+.12,_f1.z,1.4);fxBehind(p,_f1,6);return}
 if(ty=='metal'){fxSparks(p,nx,ny,nz,12);fxDust(p,nx,ny,nz,2,SM,.6,.3);fxDecal(p,n,10,.055,20)}
 else if(ty=='madeira'){fxDust(p,nx,ny,nz,3,[.4,.29,.17],.8,.45);fxChips(p,nx,ny,nz,8,[.42,.27,.14],1.2,14);fxDecal(p,n,11,.1,20)}
 else if(ty=='parede'||ty=='concreto'||ty=='asfalto'||ty=='vidro'||ty=='pedra'){fxDust(p,nx,ny,nz,5,[.6,.57,.52],1.1,.55);fxChips(p,nx,ny,nz,8,[.5,.47,.43],1);if(Math.random()<.4)fxSparks(p,nx,ny,nz,3);fxDecal(p,n,8,rnd(.09,.13),22)}
 else{const b=FSUP[ty]||zonaEm(p.x,p.z),c=GND[b];if(ty=='agua'||deepWater(p.x,p.z)){fxDust(p,0,1,0,5,[.7,.8,.85],.9,.5);fxChips(p,0,1.6,0,8,[.6,.7,.75],1,0);return}fxDust(p,nx,ny,nz,5,c,1.3,.7);fxChips(p,nx,ny,nz,9,c.map(x=>x*.8),1.1);if(b!='neve')fxDecal(p,n,9,rnd(.1,.15),16)}}
function fxSmoke(p,k){if(!fxMesh)return;k=k||1;for(let i=0;i<fxn(2*k);i++)fxP(p.x,p.y,p.z,rnd(-.15,.15),rnd(.2,.6),rnd(-.15,.15),{c:SM,T:rnd(.5,1.1),s:.03*k,e:rnd(.14,.26)*k,q:RI(6,9),d:1.6,a:.2,w:rnd(-1,1),g:-.3,fi:.04})}
function fxExplosion(p,r){if(!fxMesh)return;r=r||4;const k=r/4,g=heightAt(p.x,p.z),y=Math.max(p.y,g+.3);
 fxP(p.x,y+.3*k,p.z,0,0,0,{c:[14,10,6],T:.13,s:1.6*k,e:3.4*k,q:11,add:1});fxP(p.x,y+.3*k,p.z,0,0,0,{c:[5,2.4,.8],T:.4,s:3*k,e:5.5*k,q:4,add:1,a:.5});
 for(let i=0;i<fxn(20);i++){const a=Math.random()*6.283,v=rnd(.5,5)*k;fxP(p.x,y,p.z,Math.cos(a)*v,rnd(.5,5)*k,Math.sin(a)*v,{c:[3.4,rnd(1.3,1.9),.7],T:rnd(.25,.65),s:.35*k,e:rnd(.9,1.6)*k,q:15,add:.85,d:4,w:rnd(-2,2),a:.9})}
 for(let i=0;i<fxn(26);i++){const a=Math.random()*6.283,v=rnd(.3,4)*k,d=rnd(.07,.3);fxP(p.x+rnd(-.4,.4)*k,y+rnd(0,.8)*k,p.z+rnd(-.4,.4)*k,Math.cos(a)*v,rnd(.6,4.4)*k,Math.sin(a)*v,{c:[d,d*.94,d*.87],T:rnd(1.6,4),s:.4*k,e:rnd(1.3,2.8)*k,q:RI(6,9),d:2.4,a:.72,g:-.45,w:rnd(-.5,.5),fi:.12})}
 const b=GND[zonaEm(p.x,p.z)];if(y-g<2){for(let i=0;i<fxn(14);i++){const a=i/14*6.283+rnd(-.2,.2),v=rnd(4,8)*k;fxP(p.x,g+.15,p.z,Math.cos(a)*v,rnd(.1,.8),Math.sin(a)*v,{c:b,T:rnd(.9,1.8),s:.3*k,e:rnd(1,1.7)*k,q:RI(6,9),d:3.6,a:.5,w:rnd(-.6,.6),fi:.03})}_f3.set(p.x,g,p.z);fxDecal(_f3,null,12,r*.62,45)}
 _f3.set(p.x,y,p.z);fxChips(_f3,0,2.4*k,0,26,b.map(x=>x*.7),3.2*k);for(let i=0;i<fxn(34);i++){const a=Math.random()*6.283,v=rnd(3,13);fxP(p.x,y,p.z,Math.cos(a)*v,rnd(1,11),Math.sin(a)*v,{c:[6,2.6,.6],T:rnd(.4,1.3),s:rnd(.012,.028),q:10,g:9.8,st:.03,add:1,hit:9})}
 fxShake=Math.max(fxShake,1.6*Math.max(0,1-p.distanceTo(cam.position)/(r*7)))}
// ---- decalques: um único objeto; cada mancha é uma grade 5x5 assentada no relevo
const DN=[40,80,130][GFX],DG=5,DV=DG*DG,dS=[];let dNext=0;
function decInit(){const g=new THREE.BufferGeometry(),ix=[];for(let d=0;d<DN;d++){dS.push({on:0});for(let i=0;i<DG-1;i++)for(let j=0;j<DG-1;j++){const a=d*DV+i*DG+j;ix.push(a,a+DG,a+1,a+1,a+DG,a+DG+1)}}
 for(const[n,k]of[['position',3],['normal',3],['uv',2],['color',4]]){const a=new THREE.BufferAttribute(new Float32Array(DN*DV*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a)}g.setIndex(ix);
 const m=new THREE.MeshLambertMaterial({map:fxTexD,transparent:true,depthWrite:false,vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12});
 fxDec=new THREE.Mesh(g,m);fxDec.frustumCulled=false;fxDec.receiveShadow=GFX>0;fxDec.renderOrder=2;S.add(fxDec)}
function fxDecal(p,n,q,s,life,grow){if(!fxDec)return;const i=dNext;dNext=(dNext+1)%DN;const d=dS[i];d.on=1;d.t=0;d.T=life||20;d.x=p.x;d.y=p.y;d.z=p.z;d.s=s;d.q=q;d.r=Math.random()*6.283;d.g=grow||0;d.wall=n&&(n.y<.75||Math.abs(p.y-heightAt(p.x,p.z))>.25)?[n.x,n.y,n.z]:null;d.a=-1;decGeo(i,grow?.15:1)}
function decGeo(i,k){const d=dS[i],g=fxDec.geometry.attributes,P3=g.position,N=g.normal,U=g.uv,s=d.s*k,c=Math.cos(d.r)*s,n=Math.sin(d.r)*s,u0=(d.q%4)*.25,v0=.75-(d.q>>2)*.25;
 if(d.wall){_f1.set(d.wall[0],d.wall[1],d.wall[2]).normalize();_fq.setFromUnitVectors(_fz,_f1)}else{const e=.35;_f1.set(heightAt(d.x-e,d.z)-heightAt(d.x+e,d.z),2*e,heightAt(d.x,d.z-e)-heightAt(d.x,d.z+e)).normalize()}
 for(let a=0;a<DG;a++)for(let b=0;b<DG;b++){const v=i*DV+a*DG+b,x=a/(DG-1)*2-1,y=b/(DG-1)*2-1,X=x*c-y*n,Y=x*n+y*c;if(d.wall){_f2.set(X,Y,.012).applyQuaternion(_fq);P3.setXYZ(v,d.x+_f2.x,d.y+_f2.y,d.z+_f2.z)}else{const wx=d.x+X,wz=d.z+Y;P3.setXYZ(v,wx,heightAt(wx,wz)+.022,wz)}N.setXYZ(v,_f1.x,_f1.y,_f1.z);U.setXY(v,u0+(x*.49+.5)*.25,v0+(y*.49+.5)*.25)}
 P3.needsUpdate=N.needsUpdate=U.needsUpdate=true}
function decUpdate(dt){if(!fxDec)return;const C4=fxDec.geometry.attributes.color;let ch=0,any=0;for(let i=0;i<DN;i++){const d=dS[i];if(!d.on)continue;any=1;d.t+=dt;if(d.g&&d.t<d.g){const k=d.t/d.g;decGeo(i,.15+.85*(1-(1-k)*(1-k)))}else if(d.g){d.g=0;decGeo(i,1)}
  let a=d.t>d.T?0:Math.min(1,(d.T-d.t)/5);if(d.t>=d.T)d.on=0;a=Math.round(a*60)/60;if(a!==d.a){d.a=a;ch=1;const w=d.q<8||d.q==14?2.1:1;for(let v=i*DV;v<(i+1)*DV;v++)C4.setXYZW(v,w,w,w,a)}}if(ch)C4.needsUpdate=true;fxDec.visible=!!any}
// ---- quadro
const _fl=new THREE.Color();let fxLT=0;
function fxLight(){let r=0,g=0,b=0;const add=(c,k)=>{r+=c.r*k;g+=c.g*k;b+=c.b*k};S.traverseVisible(o=>{if(!o.isLight)return;if(o.isAmbientLight)add(o.color,o.intensity);else if(o.isHemisphereLight){add(o.color,o.intensity*.65);add(o.groundColor,o.intensity*.35)}else if(o.isDirectionalLight)add(o.color,o.intensity*.5)});_fl.setRGB(Math.min(2.2,r+.015),Math.min(2.2,g+.015),Math.min(2.2,b+.018))}
function fxUpdate(dt,now){if(!fxMesh)return;const pz=typeof paused!='undefined'&&playing&&paused;if(pz)dt=0;
 if(now>fxLT){fxLT=now+400;fxLight()}fxMesh.material.uniforms.uL.value.lerp(_fl,.2);
 const F=fP,A=fA.aP.array,B=fA.aC.array,Rr=fA.aR.array,V=fA.aV.array;
 for(let i=F.n-1;i>=0;i--){F.t[i]+=dt;const k=i*3;let dead=F.t[i]>=F.T[i];if(!dead){const dr=Math.max(0,1-F.dr[i]*dt);F.v[k]*=dr;F.v[k+1]=F.v[k+1]*dr-F.g[i]*dt;F.v[k+2]*=dr;F.p[k]+=F.v[k]*dt;F.p[k+1]+=F.v[k+1]*dt;F.p[k+2]+=F.v[k+2]*dt;
   if(F.hit[i]&&F.v[k+1]<0){const h=heightAt(F.p[k],F.p[k+2]);if(F.p[k+1]<h+.01){const q=F.hit[i];if(q==9){F.p[k+1]=h+.012;F.v[k+1]*=-.35;F.v[k]*=.5;F.v[k+2]*=.5;F.w[i]*=.4}else{dead=true;if(Math.random()<.22){_f3.set(F.p[k],h,F.p[k+2]);fxDecal(_f3,null,q==2?13:q==3?14:RI(0,5),rnd(.06,.2),q==2?9:18)}}}}}
  if(dead){F.n--;if(i<F.n)fxMv(i,F.n)}}
 const n=F.n;for(let i=0;i<n;i++){const k=i*3,j=i*4,u=F.t[i]/F.T[i],e=1-(1-u)*(1-u);A[j]=F.p[k];A[j+1]=F.p[k+1];A[j+2]=F.p[k+2];A[j+3]=F.s0[i]+(F.s1[i]-F.s0[i])*e;B[j]=F.c[k];B[j+1]=F.c[k+1];B[j+2]=F.c[k+2];B[j+3]=F.a[i]*(F.hit[i]?Math.min(1,(1-u)*5):(1-u)*(F.fi[i]?Math.min(1,F.t[i]/F.fi[i]):1)*Math.min(1,1.6-u*.6));Rr[k]=F.r[i]+F.w[i]*F.t[i];Rr[k+1]=F.q[i];Rr[k+2]=F.add[i];const s=F.st[i];V[k]=F.v[k]*s;V[k+1]=F.v[k+1]*s;V[k+2]=F.v[k+2]*s}
 fxMesh.geometry.instanceCount=n;fxMesh.visible=n>0;if(n)for(const a in fA){const t=fA[a];t.updateRange.count=n*t.itemSize;t.needsUpdate=true}
 decUpdate(dt);
 if(fxShake>.004&&playing&&!pz){const s=fxShake*.03;cam.rotation.x+=Math.sin(now*.071)*s;cam.rotation.z+=Math.sin(now*.053+1)*s;cam.rotation.y+=Math.sin(now*.063+2)*s;fxShake*=Math.max(0,1-dt*5)}
 for(let i=pools.length-1;i>=0;i--){const p=pools[i];p.t+=dt;if(p.t>14){S.remove(p.m);pools.splice(i,1)}}}
