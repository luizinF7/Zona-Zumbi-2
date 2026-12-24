// Zumbis: modelos com esqueleto, animação, IA, cuspe e nascimento.
const Z=[],spits=[],hidZ=new THREE.MeshBasicMaterial();
// aparências por tipo; vida, velocidade e dano por tipo (n = normal)
const ZLOOK={n:['n1','n2','n3','n4'],r:['r'],t:['t'],b:['b'],s:['s'],k:['k'],a:['a']};
const ZCFG={n:{hp:4,dmg:8,walk:['andarA','andarB','andarC','andarD'],atk:['golpeA','golpeB','golpeC']},
 r:{hp:3,sp:4.3,dmg:8,walk:['correr'],atk:['golpeA','golpeC']},
 t:{hp:16,sp:1.5,dmg:18,sc:1.2,walk:['pesado'],atk:['golpeB'],firm:.25},
 b:{hp:9,sp:1.2,dmg:10,sc:1.06,walk:['andarC','pesado'],atk:['golpeA'],firm:.4},
 s:{hp:3,sp:2.2,dmg:8,walk:['andarA','andarB'],atk:['golpeA']},
 k:{hp:5,sp:3.2,dmg:14,walk:['disparar'],atk:['golpeC','golpeA'],lean:.3},
 a:{hp:10,sp:1.9,dmg:12,sc:1.04,walk:['pesado','andarB'],atk:['golpeB','golpeA'],firm:.3}};
const zT={},zClip={},zVel={},zPool={};
// ---- carregamento
onLoad('zumbis',async()=>{const ids=[...new Set(Object.values(ZLOOK).flat())],B='assets/zumbis/';const[an,...ms]=await Promise.all([loadModel(B+'anim.glb'),...ids.map(i=>loadModel(B+'z_'+i+'.glb'))]);
 for(const c of an.animations){const[n,v]=c.name.split('|');c.name=n;zClip[n]=c;zVel[n]=+v}ids.forEach((id,i)=>zPrep(id,ms[i]))});
// posições vêm em int16: a matriz de ligação devolve a escala em metros
const ZQ=2.2,zQM=new THREE.Matrix4().makeScale(ZQ,ZQ,ZQ);
const zU={uBrilho:{value:1}};
function zMaterial(m,tint){const q=new THREE.MeshStandardMaterial({skinning:true,map:m.map,normalMap:m.normalMap,side:THREE.DoubleSide,alphaTest:m.alphaTest||0,roughness:1,metalness:0,color:tint});q.shadowSide=THREE.DoubleSide;q.normalScale.set(1,-1);
 // textura "relevo": RG normal, B aspereza, A brilho próprio
 q.onBeforeCompile=s=>{s.uniforms.uBrilho=zU.uBrilho;s.fragmentShader='uniform float uBrilho;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','vec4 zN=texture2D(normalMap,vUv);float roughnessFactor=roughness*zN.b;').replace('#include <normal_fragment_maps>','vec3 mapN=vec3(zN.xy*2.-1.,0.);mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(1.-zN.a)*2.*uBrilho;')};q.customProgramCacheKey=()=>'zumbi';return q}
const ZTINT=[0xffffff,0xe9efe0,0xf2e6dc,0xd9dee6];
function zPrep(id,g){const lod=[],bones=[];let mat=null,skin=null;g.scene.traverse(o=>{if(o.isSkinnedMesh){lod[+o.name.slice(3)]=o.geometry;mat=o.material;skin=o.skeleton}});
 for(const q of lod)q.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.95,0),2.2);
 const t=mat.map;t.anisotropy=mat.normalMap.anisotropy=[1,4,8][GFX];
 const names=skin.bones.map(b=>b.name),heads=skin.boneInverses.map(m=>{const e=m.elements;return new THREE.Vector3(-e[12],-e[13],-e[14])}),par=skin.bones.map(b=>skin.bones.indexOf(b.parent));
 const T={id,lod,names,heads,par,inv:skin.boneInverses,mats:ZTINT.map(c=>zMaterial(mat,col(c))),ix:Object.fromEntries(names.map((n,i)=>[n,i])),clips:{}};
 // altura do quadril: as animações guardam a posição em "alturas de quadril"
 const hy=heads[0].y;for(const n in zClip){const c=zClip[n].clone();c.tracks=c.tracks.map(k=>{if(!k.name.endsWith('.position'))return k;const q=k.clone();q.values=q.values.map(v=>v*hy);return q});T.clips[n]=c}
 T.hits=zHits(T);zT[id]=T;zPool[id]=[]}
// malhas de acerto: caixas orientadas por osso, medidas no próprio modelo
function zHits(T){const g=T.lod[2],P=g.attributes.position,J=g.attributes.skinIndex,W=g.attributes.skinWeight,I=T.ix,dom=[],G4=['getX','getY','getZ','getW'];for(let i=0;i<P.count;i++){let b=0,m=-1;for(let k=0;k<4;k++){const w=W[G4[k]](i);if(w>m){m=w;b=J[G4[k]](i)}}dom.push(b)}
 const def=[['head',['head','jaw','neck'],null,1],['spine2',['spine2','spine3','clavL','clavR'],null],['pelvis',['pelvis','spine1'],null]];for(const s of['L','R'])def.push(['arm'+s,['arm'+s],'fore'+s],['fore'+s,['fore'+s,'hand'+s,'mdA'+s,'ixA'+s],'hand'+s],['thigh'+s,['thigh'+s],'calf'+s],['calf'+s,['calf'+s,'foot'+s],'foot'+s]);
 const v=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
 return def.map(([b,src,to,head])=>{const o=T.heads[I[b]],set=new Set(src.map(n=>I[n])),ax=[[],[],[]];if(to)q.setFromUnitVectors(v.copy(T.heads[I[to]]).sub(o).normalize(),up);else q.identity();for(let i=0;i<P.count;i++)if(set.has(dom[i])){v.set(P.getX(i),P.getY(i),P.getZ(i)).multiplyScalar(ZQ/32767).sub(o).applyQuaternion(q);ax[0].push(v.x);ax[1].push(v.y);ax[2].push(v.z)}
  const r=ax.map(a=>{a.sort((x,y)=>x-y);const n=a.length,l=a[n*.03|0]||-.05,h=a[Math.min(n-1,n*.97|0)]||.05;return[l,h]});const geo=new THREE.BoxGeometry(r[0][1]-r[0][0]+.02,r[1][1]-r[1][0]+.02,r[2][1]-r[2][0]+.02);geo.translate((r[0][0]+r[0][1])/2,(r[1][0]+r[1][1])/2,(r[2][0]+r[2][1])/2);geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q.clone().invert()));geo.computeBoundingSphere();return{b:I[b],geo,head:head||0}})}
// ---- criação (corpo fora da cena é reaproveitado)
function zBody(id){const T=zT[id],c=zPool[id].find(o=>!o.g.parent);if(c){for(const k of[...c.g.children])if(k!==c.bd)c.g.remove(k);return c}const g=new THREE.Group(),bd=new THREE.Group(),bones=T.names.map((n,i)=>{const b=new THREE.Bone();b.name=n;b.position.copy(T.heads[i]);if(T.par[i]>=0)b.position.sub(T.heads[T.par[i]]);return b});T.par.forEach((p,i)=>{if(p>=0)bones[p].add(bones[i])});bd.add(bones[0]);g.add(bd);
 const sk=new THREE.Skeleton(bones,T.inv),lods=T.lod.map((geo,l)=>{const m=new THREE.SkinnedMesh(geo,T.mats[0]);m.bind(sk,zQM);m.castShadow=GFX>0||l<2;m.receiveShadow=GFX>0;m.visible=l==1;bd.add(m);return m});
 const parts=T.hits.map(h=>{const m=new THREE.Mesh(h.geo,hidZ);m.visible=false;m.userData.z=g;if(h.head)m.userData.head=1;bones[h.b].add(m);return m});
 const o={g,bd,bones,lods,parts,mx:new THREE.AnimationMixer(bd),T,act:{}};zPool[id].push(o);return o}
function zAct(o,n){let a=o.act[n];if(!a){a=o.act[n]=o.mx.clipAction(o.T.clips[n],o.bd)}return a}
function mkZ(type){const C=ZCFG[type]||ZCFG.n,o=zBody(pick(ZLOOK[type]||ZLOOK.n)),g=o.g,mat=pick(type=='n'?o.T.mats:o.T.mats.slice(0,2));o.mx.stopAllAction();for(const n in o.act){o.act[n].reset().stop()}
 for(const m of o.lods)m.material=mat;const sy=(C.sc||1)*(type=='n'?rnd(.94,1.07):rnd(.98,1.03)),sx=sy*(type=='n'?rnd(.95,1.08):1);const gw=type=='b'?1.14:1;g.scale.set(sx*gw,sy,sx*gw);g.rotation.set(0,0,0);o.bd.rotation.set(0,0,0);o.bd.position.set(0,0,0);
 const sp=C.sp||rnd(1.7,2.5);let wn=pick(C.walk);const wa=zAct(o,wn);wa.reset();wa.setLoop(THREE.LoopRepeat,Infinity);wa.play();wa.time=Math.random()*wa.getClip().duration;const ts=Math.min(2.1,sp/(zVel[wn]*o.T.heads[0].y*sy));
 g.userData={type,hp:C.hp,sp,dmg:C.dmg,lp:rnd(0,2),lv:0,sh:rnd(1,2.5),ph:Math.random()*6,atk:0,dead:0,td:0,hit:0,bd:o.bd,parts:o.parts,sx,sc:sy,o,C,wa,ts,cur:wa,ac:null,at:0,yaw:0,hd:0,nav:0,av:0,acc:0,rc:0,rs:1,_h:0,_hp:C.hp,stk:0,px:0,pz:0,jaw:rnd(.02,.2),tl:rnd(-.16,.16),blood:0};
 return g}
function zType(){const r=Math.random();let c=0;for(const[t,mn,pr]of[['t',3,.08],['a',4,.08],['b',3,.07],['s',3,.08],['k',2,.09],['r',1,Math.min(.3,.1+wave*.04)]]){if(wave>=mn){c+=pr;if(r<c)return t}}return'n'}
// ---- nascer: fora da vista, entre 42 e 75 m, nunca na água funda
function zSpot(){const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let best=null;for(let i=0;i<48;i++){const a=Math.random()*6.283,r=rnd(42,75),dx=Math.cos(a),dz=Math.sin(a),x=P.position.x+dx*r,z=P.position.z+dz*r;if(deepWater(x,z)||blocked(x,z,.7,.2)||blocked(x,z,.7,.85))continue;const vis=dx*fx+dz*fz>.45;if(!vis)return[x,z];if(!zLine(x,z,P.position.x,P.position.z))return[x,z];if(!best||r>best[2])best=[x,z,r]}return best}
function spawnZ(type){const s=zSpot();if(!s)return;const g=mkZ(type);g.position.set(s[0],heightAt(s[0],s[1]),s[1]);const u=g.userData;u.px=s[0];u.pz=s[1];u.yaw=Math.atan2(P.position.x-s[0],P.position.z-s[1]);g.rotation.y=u.yaw;S.add(g);Z.push(g);return g}
// ---- caminho: campo de distâncias em grade em volta do jogador
const NC=.8,NW=Math.ceil(H*2/NC)+2,nGrid=new Int8Array(NW*NW),NR=56,NS=NR*2+1,nDist=new Uint16Array(NS*NS),nQ=new Uint16Array(NS*NS);let nObs=-1,nCx=0,nCz=0,nT=0;
const nI=v=>Math.floor((v+H)/NC);
function nBlk(i,j){if(i<0||j<0||i>=NW||j>=NW)return true;const k=i*NW+j;let v=nGrid[k];if(!v){v=nGrid[k]=blocked((i+.5)*NC-H,(j+.5)*NC-H,.38,.85)?2:1}return v==2}
function zLine(x0,z0,x1,z1){const dx=x1-x0,dz=z1-z0,n=Math.ceil(Math.hypot(dx,dz)/.7);for(let i=1;i<n;i++)if(nBlk(nI(x0+dx*i/n),nI(z0+dz*i/n)))return false;return true}
function navUpdate(){if(nObs!==obs.length){nObs=obs.length;nGrid.fill(0)}nCx=nI(P.position.x)-NR;nCz=nI(P.position.z)-NR;nDist.fill(65535);let h=0,t=0;const c=NR*NS+NR;nDist[c]=0;nQ[t++]=c;while(h<t){const k=nQ[h++],i=k/NS|0,j=k%NS,d=nDist[k]+1;for(let q=0;q<4;q++){const a=i+(q==0?1:q==1?-1:0),b=j+(q==2?1:q==3?-1:0);if(a<0||b<0||a>=NS||b>=NS)continue;const m=a*NS+b;if(nDist[m]!==65535)continue;if(nBlk(nCx+a,nCz+b))continue;nDist[m]=d;nQ[t++]=m}}}
const _nv=[0,0];
function navDir(x,z){let i=nI(x)-nCx,j=nI(z)-nCz;if(i<1||j<1||i>=NS-1||j>=NS-1)return null;let d=nDist[i*NS+j];if(d===65535){let b=65535,bi=0,bj=0;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const q=nDist[(i+a)*NS+j+c];if(q<b){b=q;bi=a;bj=c}}if(b===65535)return null;i+=bi;j+=bj;d=b}
 for(let s=0;s<4;s++){let b=d,bi=0,bj=0;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){if(i+a<0||j+c<0||i+a>=NS||j+c>=NS)continue;const q=nDist[(i+a)*NS+j+c];if(q>=b)continue;if(a&&c&&(nDist[(i+a)*NS+j]===65535||nDist[i*NS+j+c]===65535))continue;b=q;bi=a;bj=c}if(b===d)break;i+=bi;j+=bj;d=b}
 _nv[0]=(i+nCx+.5)*NC-H-x;_nv[1]=(j+nCz+.5)*NC-H-z;return _nv}
const zFree=(x,z,a)=>{const s=Math.sin(a),c=Math.cos(a);return!blocked(x+s*.8,z+c*.8,.45,.85)&&!blocked(x+s*1.8,z+c*1.8,.45,.85)};
// rumo desejado (ângulo); decide poucas vezes por segundo
function zHeading(q,u,dx,dz,d){const x=q.position.x,z=q.position.z,base=Math.atan2(dx,dz);if(d<34&&zLine(x,z,P.position.x,P.position.z)){u.av=0;return base}
 const n=navDir(x,z);if(n&&Math.hypot(n[0],n[1])>.05){u.av=0;return Math.atan2(n[0],n[1])}
 if(!u.av&&zFree(x,z,base))return base;
 for(let k=1;k<11;k++){for(const s of u.av?[u.av]:Math.random()<.5?[1,-1]:[-1,1])if(zFree(x,z,base+s*k*.3)){u.av=s;if(k==1&&Math.random()<.2)u.av=0;return base+s*k*.3}}
 u.av=-u.av;return base+rnd(-2,2)}
// ---- som
// voz sintetizada: cordas vocais (dente de serra com tremor) + sopro, por três filtros de boca
let gNz=null;function groan(d,pan,big){try{const t=aud.currentTime,b=big?rnd(42,55):rnd(68,125),L=rnd(.7,1.7),vol=.5*Math.pow(Math.max(0,1-d/38),1.6);if(vol<.004)return;
 if(!gNz){const n=aud.sampleRate*2|0;gNz=aud.createBuffer(1,n,aud.sampleRate);const c=gNz.getChannelData(0);for(let i=0;i<n;i++)c[i]=Math.random()*2-1}
 const o=aud.createOscillator(),ns=aud.createBufferSource(),ng=aud.createGain(),lf=aud.createOscillator(),lg=aud.createGain(),am=aud.createGain(),g=aud.createGain(),p=aud.createStereoPanner(),lp=aud.createBiquadFilter();
 o.type='sawtooth';o.frequency.setValueAtTime(b*rnd(.85,1.1),t);o.frequency.linearRampToValueAtTime(b*rnd(1.05,1.45),t+L*rnd(.25,.5));o.frequency.linearRampToValueAtTime(b*rnd(.6,.85),t+L);lf.frequency.value=rnd(17,31);lg.gain.value=.42;am.gain.value=.6;lf.connect(lg);lg.connect(am.gain);
 ns.buffer=gNz;ns.loop=true;ng.gain.value=.22;ns.connect(ng);ng.connect(am);o.connect(am);const k=big?.72:rnd(.88,1.12);for(const[f0,f1,q,v]of[[620,380,6,1],[1080,820,8,.55],[2450,2300,7,.2]]){const f=aud.createBiquadFilter(),h=aud.createGain();f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f1*k,t);f.frequency.linearRampToValueAtTime(f0*k,t+L*.4);f.frequency.linearRampToValueAtTime(f1*k,t+L);h.gain.value=v;am.connect(f);f.connect(h);h.connect(g)}
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+L*.22);g.gain.linearRampToValueAtTime(vol*.7,t+L*.6);g.gain.linearRampToValueAtTime(0,t+L);lp.type='lowpass';lp.frequency.value=5200-d*110;p.pan.value=pan;g.connect(lp);lp.connect(p);p.connect(aud.destination);for(const n of[o,ns,lf]){n.start(t);n.stop(t+L+.05)}}catch(e){}}
// ---- cuspe ácido
const spG=new THREE.SphereGeometry(.1,8,6),spM=new THREE.MeshBasicMaterial({color:col(0xb6ff3a)}),gasM=new THREE.MeshBasicMaterial({color:col(0x8fd13a)});
const _za=new THREE.Vector3(),_zb=new THREE.Vector3(),_zq=new THREE.Quaternion(),_zq2=new THREE.Quaternion(),_zY=new THREE.Vector3(0,1,0),_zX=new THREE.Vector3(1,0,0),_zZ=new THREE.Vector3(0,0,1);
function spit(q){const u=q.userData,m=new THREE.Mesh(spG,spM);if(u.o)u.o.bones[u.o.T.ix.jaw].getWorldPosition(m.position);else m.position.set(q.position.x,q.position.y+1.5,q.position.z);const v=_za.copy(cam.position).sub(m.position),t=v.length()/13;m.scale.set(1,1,1.8);v.y+=4.5*t*t*.5*.6;S.add(m);spits.push({m,v:v.normalize().multiplyScalar(13).clone(),t:0,q})}
function boom(p){const d=Math.hypot(p.x-P.position.x,p.z-P.position.z);_za.set(p.x,p.y+.9,p.z);window.fxGore?fxGore(_za,2.6):splat(_za,26,gasM);if(d<4.5){window.hudHurt&&hudHurt(p);hurt(Math.round(30*(1-d/4.5)))}}
// ---- quadro a quadro (r = vetor direita da câmera)
const zDeath={c:['morteC','morteD'],o:['morteA','morteB','morteC','morteD']};
function zDie(q,u){const o=u.o;u.dieS=1;const big=u.type=='t'||u.type=='a'||u.type=='b',n=big?pick(['morteA','morteD']):u.type=='r'||u.type=='k'?pick(['morteB','morteC','morteB']):pick(zDeath.o),a=zAct(o,n);a.reset();a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.setEffectiveTimeScale(big?1.15:rnd(1.3,1.7));a.setEffectiveWeight(1);a.play();if(u.cur&&u.cur!==a)a.crossFadeFrom(u.cur,.14,false);if(u.ac&&u.ac!==u.cur)u.ac.fadeOut(.12);u.cur=a;u.dT=a.getClip().duration/a.getEffectiveTimeScale()+.2;u.ry=q.rotation.y;u.sink=0;u.by=q.position.y}
function zPlay(u,n,dur){const a=zAct(u.o,n);a.reset();a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.setEffectiveTimeScale(a.getClip().duration/dur);a.setEffectiveWeight(1);a.play();a.crossFadeFrom(u.wa,.12,false);u.ac=a;u.at=dur}
function zEnd(u){if(!u.ac)return;u.wa.enabled=true;u.wa.setEffectiveWeight(1);u.wa.play();u.wa.crossFadeFrom(u.ac,.2,false);u.ac=null}
// ajustes por cima da animação: olhar para o jogador, mandíbula, tranco do tiro
function zPose(u,dt,now,near,dy,d){const o=u.o,B=o.bones,I=o.T.ix;const add=(n,ax,an)=>{const b=B[I[n]];b.quaternion.premultiply(_zq.setFromAxisAngle(ax,an))};
 for(const s of u.sv||[])s[0].quaternion.copy(s[1]);o.mx.update(dt);if(!u.sv)u.sv=['neck','head','spine2','spine1','jaw'].map(n=>[B[I[n]],new THREE.Quaternion()]);for(const s of u.sv)s[1].copy(s[0].quaternion);
 if(u.dead){add('jaw',_zX,.25);return}
 if(near){// inclinação atual da cabeça no referencial do corpo -> levanta o olhar
  _zq2.copy(B[0].quaternion);for(const n of['spine1','spine2','spine3','neck','head'])_zq2.multiply(B[I[n]].quaternion);_za.set(0,0,1).applyQuaternion(_zq2);const pit=Math.asin(Math.max(-1,Math.min(1,_za.y))),want=Math.atan2(dy,Math.max(1,d))+.02,k=Math.max(-.2,Math.min(1.15,want-pit))*Math.max(0,1-d/45);add('neck',_zX,-k*.45);add('head',_zX,-k*.5);add('head',_zZ,u.tl+Math.sin(now*.0011+u.ph)*.08)}
 if(u.C.lean)add('spine1',_zX,u.C.lean);
 const jw=u.ac?.42:u.jaw+Math.max(0,Math.sin(now*.0017+u.ph*3))*.16;add('jaw',_zX,jw);
 if(u.rc>0){add('spine2',_zX,-.55*u.rc);add('spine1',_zY,.5*u.rc*u.rs);add('head',_zX,-.35*u.rc)}}
let zLast=0;
function zombiesUpdate(dt,now,r){
 if(now-nT>350){nT=now;navUpdate()}zLast=now;let corpses=0;const nb=Z.length;
 for(let i=nb-1;i>=0;i--){const q=Z[i],u=q.userData,dx=P.position.x-q.position.x,dz=P.position.z-q.position.z,d=Math.hypot(dx,dz)||.001;zLod(u,d);
  if(u.dead){corpses++;zDead(q,u,dt,now,i,d);continue}
  // levou tiro?
  if(u.hit!==u._h||u.hp<u._hp-.001){u._h=u.hit;u._hp=u.hp;u.rc=u.C.firm||1;u.rs=Math.random()<.5?1:-1}if(u.rc>0)u.rc=Math.max(0,u.rc-dt*4.5);
  if(!u.gr)u.gr=now+rnd(500,6000);if(now>u.gr){u.gr=now+rnd(3000,9000);if(d<35)groan(d,Math.max(-1,Math.min(1,-(dx*r.x+dz*r.z)/d)),u.type=='t')}
  let vm=u.sp*(1-.65*Math.min(1,u.rc*1.2));const reach=.85*u.sx+.6;
  if(u.type=='k'){u.lp-=dt;if(u.lp<=0&&d<13&&d>3&&!u.ac){u.lp=3.5;u.lv=.5;u.lY=0;zPlay(u,'salto',.62)}if(u.lv>0){u.lv-=dt;vm=15;u.lY=Math.sin(Math.max(0,1-u.lv/.5)*Math.PI)*.9}else u.lY=0}
  // ataque: arma o golpe e acerta no meio dele
  if(u.at>0){u.at-=dt;if(u.at<=0)zEnd(u)}
  if(u.type=='s'&&d<16&&d>reach){u.sh-=dt;if(u.sh<=0&&!u.ac){u.sh=2.6;u.sp1=.38;zPlay(u,'grito',1.1)}if(u.sp1>0){u.sp1-=dt;if(u.sp1<=0)spit(q)}}
  else if(d<=reach&&u.lv<=0){u.atk-=dt;if(u.atk<=0){u.atk=1;u.sw=.42;zPlay(u,pick(u.C.atk),.98)}}else if(u.atk>0)u.atk-=dt;
  if(u.sw>0){u.sw-=dt;if(u.sw<=0&&d<=reach+.45){window.hudHurt&&hudHurt(q.position);hurt(u.dmg);if(!playing)return}}
  const stop=d<=reach*.92||(u.type=='s'&&d<16&&d>reach&&u.ac)||(u.type=='s'&&d<9&&d>reach&&zLine(q.position.x,q.position.z,P.position.x,P.position.z));
  // rumo
  u.nav-=dt;if(u.nav<=0){u.nav=d<20?.14:.3;u.hd=u.lv>0?Math.atan2(dx,dz):zHeading(q,u,dx,dz,d)}
  const face=stop?Math.atan2(dx,dz):u.hd;let da=face-u.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));u.yaw+=da*Math.min(1,dt*(u.sp>3?9:6));q.rotation.y=u.yaw;
  if(!stop){const mv=u.ac&&u.lv<=0?.35:1,sx=Math.sin(u.hd)*vm*mv*dt,sz=Math.cos(u.hd)*vm*mv*dt;let ok=0;if(!blocked(q.position.x+sx,q.position.z,.42,.85)){q.position.x+=sx;ok=1}if(!blocked(q.position.x,q.position.z+sz,.42,.85)){q.position.z+=sz;ok=1}
   if(!ok){// encostou de quina: escorrega de lado
    const t=u.hd+(u.rs)*1.5,ex=Math.sin(t)*vm*dt,ez=Math.cos(t)*vm*dt;if(!blocked(q.position.x+ex,q.position.z+ez,.42,.85)){q.position.x+=ex;q.position.z+=ez}else u.rs=-u.rs}
   u.stk+=dt;if(u.stk>2.5){const m=Math.hypot(q.position.x-u.px,q.position.z-u.pz);u.px=q.position.x;u.pz=q.position.z;u.stk=0;if(m<.5&&!u.ac){u.av=-(u.av||1);u.rs=-u.rs;u.lost=(u.lost||0)+1}else u.lost=0;if((u.lost>2&&d>14)||d>105){const s=zSpot();if(s){q.position.x=u.px=s[0];q.position.z=u.pz=s[1];u.lost=0}}}}
  u.wa.setEffectiveTimeScale(stop?.25:u.ts*Math.max(.35,vm>u.sp?1.2:vm/u.sp));
  for(let j=i-1;j>=0;j--){const w=Z[j];if(w.userData.dead)continue;const ax=q.position.x-w.position.x,az=q.position.z-w.position.z;if(ax>1||ax<-1||az>1||az<-1)continue;const ad=Math.hypot(ax,az),mn=.42*(u.sx+w.userData.sx);if(ad<mn&&ad>.001){const p=(mn-ad)*.5,kx=ax/ad*p,kz=az/ad*p;if(!blocked(q.position.x+kx,q.position.z+kz,.4,.85)){q.position.x+=kx;q.position.z+=kz}if(!blocked(w.position.x-kx,w.position.z-kz,.4,.85)){w.position.x-=kx;w.position.z-=kz}}}
  q.position.y=heightAt(q.position.x,q.position.z)+(u.lY||0);
  // animação: longe atualiza menos vezes
  u.acc+=dt;const st=d<16?0:d<30?.045:d<48?.066:.1;if(u.acc>=st){zPose(u,u.acc,now,d<45,cam.position.y-q.position.y-1.55*u.sc,d);u.acc=0}}
 if(corpses>14){for(const q of Z)if(q.userData.dead&&!q.userData.sink){q.userData.sink=.001;break}}
 for(let i=spits.length-1;i>=0;i--){const o=spits[i],m=o.m;o.v.y-=4.5*dt;m.position.addScaledVector(o.v,dt);m.lookAt(_za.copy(m.position).add(o.v));o.t+=dt;window.fxAcid&&fxAcid(m.position,0);const g=heightAt(m.position.x,m.position.z);let end=0;if(m.position.distanceTo(cam.position)<.75){window.hudHurt&&hudHurt(_za.copy(m.position).sub(o.v));window.hudAcid&&hudAcid();hurt(10);end=1}else if(o.t>4||m.position.y<g+.06||blocked(m.position.x,m.position.z,.1,m.position.y-g))end=1;if(end){window.fxAcid&&fxAcid(m.position,1);S.remove(m);spits.splice(i,1);if(!playing)return}}
}
const zLodD=[[7,18],[13,32],[22,50]][GFX];
function zLod(u,d){const l=d<zLodD[0]?0:d<zLodD[1]?1:2;if(u.l!==l){u.l=l;u.o.lods.forEach((m,i)=>m.visible=i==l)}}
function zDead(q,u,dt,now,i,d){if(!u.dieS){zDie(q,u);if(u.lY)u.fall=u.lY}u.td+=dt;if(u.fall>0){u.fall=Math.max(0,u.fall-dt*4)}
 if(u.td<u.dT){zPose(u,dt,now,0,0,d);// deita acompanhando a inclinação do chão
  const x=q.position.x,z=q.position.z,e=.6,k=Math.min(1,u.td/.8);_za.set(heightAt(x-e,z)-heightAt(x+e,z),2*e,heightAt(x,z-e)-heightAt(x,z+e)).normalize();_zq.setFromUnitVectors(_zY,_za);_zq2.setFromAxisAngle(_zY,u.ry);_zq.multiply(_zq2);q.quaternion.copy(_zq2).slerp(_zq,k);q.position.y=heightAt(x,z)+(u.fall||0)}
 else if(!u.pool){u.pool=1;window.fxPool&&fxPool(u.o.bones[u.o.T.ix.spine2].getWorldPosition(_za),u.type)}
 if(u.td>16&&!u.sink)u.sink=.001;if(u.sink){u.sink+=dt;q.position.y-=dt*.22;if(u.sink>2.4){S.remove(q);Z.splice(i,1)}}}
// deixa programas e texturas prontos antes da primeira onda
onBuild(70,'zumbis',()=>{const gs=[];for(const id in zT){const T=zT[id];R.initTexture&&(R.initTexture(T.mats[0].map),R.initTexture(T.mats[0].normalMap));const o=zBody(id);o.lods.forEach(m=>m.visible=true);gs.push(o)}window.ZZ_AQ=()=>{for(const o of gs)S.add(o.g);return()=>{for(const o of gs){S.remove(o.g);o.lods.forEach((m,l)=>m.visible=l==1)}}}});
