// Armas: tabela W, modelos em primeira pessoa (peças animáveis em w.pt, mãos com luva), inventário e armas largadas no chão.
// Espaço local da arma: -Z = cano, +Y = cima, +X = direita, origem no punho, metros reais.
// Modelos em assets/armas/<id>.glb: um nó por peça, já com o pivô certo; nó "lod" = versão leve para o chão.
// w.pt: mag slide bolt pump cyl barrel crane cover belt string shell shell1 shell2 hammer trigger carrier ejector (só o que a arma tem) + handL handR muzzle eject.
//  crane.rotation.z>0 abre o tambor para a esquerda · barrel.rotation.x<0 abre o cano (cano duplo e lança-granadas) · cover.rotation.x<0 abre a tampa ·
//  bolt da sniper: rotation.z>0 destrava, depois position.z+ recua · string.scale.z 1=armada .05=solta · peças guardam a pose de repouso em userData.p0 / userData.q0
const RC=[0xffffff,0xffffff,0x4aa8ff,0x4aa8ff,0xb06bff,0x4aa8ff,0xffc040,0xb06bff,0xffc040,0xffffff,0xb06bff,0xffc040];
// h = posição no quadril; sy = altura da linha de mira; adz = distância mirando; mzx/mzy = boca do cano (distância e altura)
const W=[
{id:'pistola',n:'PISTOLA',cls:'pistola',kind:'hitscan',rtype:'pente',mag:12,r0:60,dmg:1.3,rate:.18,auto:0,sp:.01,rl:1.3,rec:.03,zoom:52,fs:.8,h:[0.095,-0.1,-0.35],sy:.0392,rot:[.0097,0,0],adz:-.41,mzx:.18,mzy:.025,ej:[.012,.034,-.03]},
{id:'revolver',n:'REVÓLVER',cls:'revolver',kind:'hitscan',rtype:'tambor',mag:6,r0:30,dmg:4,rate:.5,auto:0,sp:.006,rl:2.4,rec:.06,kick:.09,zoom:52,fs:1.4,h:[0.1,-0.108,-0.36],sy:.0519,adz:-.42,mzx:.315,mzy:.004,ej:[0,.016,-.05]},
{id:'smg',n:'SMG',cls:'smg',kind:'hitscan',rtype:'pente',mag:30,r0:120,dmg:.8,rate:.075,auto:1,sp:.02,rl:1.7,rec:.01,zoom:50,fs:.9,h:[0.12,-0.165,-0.32],sy:.145,adz:-.27,mzx:.45,mzy:.077,ej:[.025,.09,-.16]},
{id:'ak',n:'AK-47',cls:'fuzil',kind:'hitscan',rtype:'pente',mag:30,r0:120,dmg:1.5,rate:.1,auto:1,sp:.014,rl:2,rec:.016,zoom:46,h:[0.12,-0.135,-0.31],sy:.0835,adz:-.3,mzx:.59,mzy:.03,ej:[.022,.05,-.13]},
{id:'m4',n:'M4',cls:'fuzil',kind:'hitscan',rtype:'pente',mag:30,r0:120,dmg:1.3,rate:.085,auto:1,sp:.01,rl:1.8,rec:.012,zoom:44,h:[0.12,-0.14,-0.31],sy:.1085,adz:-.26,mzx:.58,mzy:.045,ej:[.022,.045,-.11],dot:[0,.1085,-.07]},
{id:'escopeta',n:'ESCOPETA',cls:'escopeta',kind:'hitscan',rtype:'cartucho',mag:6,r0:24,dmg:.9,pel:8,rate:.85,auto:0,sp:.045,rl:2.8,rec:.09,kick:.1,zoom:58,fs:1.8,h:[0.12,-0.12,-0.31],sy:.054,adz:-.3,mzx:.725,mzy:.038,ej:[.02,.028,-.18]},
{id:'sniper',n:'SNIPER',cls:'sniper',kind:'hitscan',rtype:'ferrolho',mag:5,r0:20,dmg:7,rate:1.2,auto:0,sp:.02,rl:2.6,rec:.1,kick:.12,zoom:12,scope:1,fs:2.2,h:[0.12,-0.125,-0.31],sy:.076,adz:-.26,mzx:.95,mzy:.041,ej:[.015,.045,-.12]},
{id:'duplo',n:'CANO DUPLO',cls:'escopeta',kind:'hitscan',rtype:'cartucho',mag:2,r0:20,dmg:1.35,pel:12,rate:.28,auto:0,sp:.075,rl:1.9,rec:.12,kick:.14,zoom:60,fs:2.2,h:[.11,-.14,-.33],sy:.066,rot:[.008,0,0],adz:-.4,mzx:.46,mzy:.047,ej:[0,.05,-.14]},
{id:'lmg',n:'METRALHADORA',cls:'lmg',kind:'hitscan',rtype:'fita',mag:100,r0:200,dmg:1.5,rate:.078,auto:1,sp:.022,rl:4.2,rec:.014,zoom:50,fs:1.5,h:[0.13,-0.16,-0.3],sy:.119,adz:-.28,mzx:.71,mzy:.064,ej:[.035,.03,-.13]},
{id:'machete',n:'MACHETE',cls:'corpo',kind:'corpo',rtype:'nenhum',mag:1,r0:0,dmg:4,rate:.5,auto:1,sp:0,rl:.1,rec:.01,alc:2.3,zoom:64,fs:0,rot:[1,.3,-.75],h:[.19,-.2,-.4],sy:.2,adz:-.42,mzx:.6,mzy:0,ej:[0,0,0]},
{id:'besta',n:'BESTA',cls:'besta',kind:'projetil',rtype:'virote',mag:1,r0:18,dmg:9,vel:62,rate:.4,auto:0,sp:.004,rl:2.1,rec:.03,kick:.05,zoom:26,scope:1,fs:0,h:[0.125,-0.15,-0.3],sy:.093,adz:-.24,mzx:.66,mzy:.0445,ej:[0,.06,-.1]},
{id:'lancador',n:'LANÇA-GRANADAS',cls:'lancador',kind:'projetil',rtype:'cartucho',mag:1,r0:12,dmg:12,raio:5.5,vel:34,rate:.5,auto:0,sp:.008,rl:2.2,rec:.07,kick:.12,zoom:55,fs:1.6,h:[0.125,-0.15,-0.3],sy:.15,adz:-.3,mzx:.375,mzy:.078,ej:[0,.08,.0]}];
// geometria da mão já posada: soma ponderada das transformações rígidas de cada osso (feito uma vez, ao carregar)
function maoGeo(src,pose){const a=src.attributes,n=a.position.count,J=a.skinIndex||a.joints_0,Wt=a.skinWeight||a.weights_0,M={},p=new Float32Array(n*3),o=new Float32Array(n*3),v=new THREE.Vector3(),q=new THREE.Vector3(),r=new THREE.Vector3(),s=new THREE.Vector3();
  for(const b of pose)M[b[0]]={t:new THREE.Vector3(b[1],b[2],b[3]),q:new THREE.Quaternion(b[4],b[5],b[6],b[7]).normalize()};
  for(let i=0;i<n;i++){r.set(0,0,0);s.set(0,0,0);let w=0;for(let k=0;k<4;k++){const g=[Wt.getX,Wt.getY,Wt.getZ,Wt.getW][k].call(Wt,i),b=M[[J.getX,J.getY,J.getZ,J.getW][k].call(J,i)];if(!g||!b)continue;w+=g;r.addScaledVector(v.fromBufferAttribute(a.position,i).multiplyScalar(MAO_ESC).applyQuaternion(b.q).add(b.t),g);s.addScaledVector(q.fromBufferAttribute(a.normal,i).applyQuaternion(b.q),g)}
    r.multiplyScalar(1/(w||1)).toArray(p,i*3);s.normalize().toArray(o,i*3)}
  const g=new THREE.BufferGeometry();g.setIndex(src.index);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(o,3));g.setAttribute('uv',a.uv);return g}
const armaMats=[];let miraDot=null;
W.forEach(w=>{const g=w.vm=new THREE.Group();g.name=w.id;w.pt={};w.pt.muzzle=new THREE.Object3D();w.pt.muzzle.position.set(0,w.mzy,-w.mzx);w.pt.eject=new THREE.Object3D();w.pt.eject.position.set(...w.ej);g.add(w.pt.muzzle,w.pt.eject);w.lod=null});
let maoSrc=null;const armaGl={};
onLoad('mãos',async()=>{maoSrc=await loadModel('assets/armas/maos.glb')});
W.forEach(w=>onLoad(w.n.toLowerCase(),async()=>{armaGl[w.id]=await loadModel('assets/armas/'+w.id+'.glb')}));
onBuild(60,'armas',()=>{
  const an=Math.min([2,4,8][GFX],R.capabilities.getMaxAnisotropy()),prep=m=>{if(armaMats.includes(m))return m;armaMats.push(m);[m.map,m.normalMap,m.roughnessMap,m.metalnessMap].forEach(t=>{if(t)t.anisotropy=an});m.userData.c0=m.color.clone();m.envMapIntensity=1;return m};
  const ms={};let mm=null;if(maoSrc)maoSrc.scene.traverse(o=>{if(o.isMesh){ms[o.name]=o.geometry;mm=prep(o.material)}});if(mm){mm.metalness=0;mm.envMapIntensity=.7}
  for(const w of W){const g=w.vm,p=w.pt,gl=armaGl[w.id];
    if(gl){for(const n of [...gl.scene.children]){if(n.name=='lod'){w.lod=n;n.traverse(o=>{if(o.isMesh)prep(o.material)});continue}g.add(n);n.traverse(o=>{if(o.isMesh){prep(o.material);o.frustumCulled=false}else if(o.name&&o.name!='body'&&!o.name.endsWith('_m'))p[o.name]=o})}}
    else{const b=new THREE.Mesh(Bx(.04,.07,w.mzx),M(0x22252a));b.position.set(0,.02,-w.mzx/2);g.add(b);w.lod=b.clone()}
    for(const [k,s] of [['handR','D'],['handL','E']]){const ps=(MAOS[w.id]||{})[s];if(!ps||!mm)continue;const ge=maoGeo(ms['mao'+s],ps),c=MAOS[w.id]['c'+s],h=new THREE.Group(),me=new THREE.Mesh(ge,mm);ge.translate(-c[0],-c[1],-c[2]);h.position.set(...c);me.frustumCulled=false;h.add(me);h.name=k;g.add(h);p[k]=h}
    if(w.dot){// retículo holográfico: anel + ponto, com brilho acima de 1 para aparecer mesmo contra a neve
      const t=new THREE.CanvasTexture(cvs(128,128,x=>{x.strokeStyle=x.fillStyle='#fff';x.lineWidth=5;x.beginPath();x.arc(64,64,48,0,7);x.stroke();for(let k=0;k<4;k++){x.save();x.translate(64,64);x.rotate(k*PI2);x.fillRect(-2.5,40,5,20);x.restore()}x.beginPath();x.arc(64,64,7.5,0,7);x.fill()}));t.anisotropy=an;
      const d=miraDot=new THREE.Mesh(new THREE.PlaneGeometry(.0092,.0092),new THREE.MeshBasicMaterial({map:t,color:GFX?new THREE.Color(7,.12,.05):new THREE.Color(1,.08,.03),transparent:true,depthWrite:false,depthTest:false,fog:false,toneMapped:false}));d.renderOrder=9;d.position.set(...w.dot);d.frustumCulled=false;g.add(d)}
    if(w.rot){const b=new THREE.Group();b.name='base';b.rotation.set(...w.rot);b.add(...g.children);g.add(b)}
    for(const k in p){p[k].userData.p0=p[k].position.clone();p[k].userData.q0=p[k].quaternion.clone()}}
});
// a lanterna fica colada na arma: compensa para o metal não estourar à noite; ponto da mira só aparece alinhado
let _tq=-1;onUpdate(()=>{const t=torch.intensity;if(Math.abs(t-_tq)>.03){_tq=t;const k=1/(1+t*.55);for(const m of armaMats)m.color.copy(m.userData.c0).multiplyScalar(k)}if(miraDot){miraDot.material.opacity=adsT*adsT;miraDot.visible=adsT>.05}});
let cur=3,cw=W[3],wmod=null,swT=0,near=null;const drops=[];let snDone=0;
function setW(i){const w=W[i];if(wmod)gun.remove(wmod);wmod=w.vm;gun.add(wmod);fl.position.set(0,w.mzy,-w.mzx);fl.scale.setScalar(w.fs==null?1:Math.max(.001,w.fs));fli.position.set(0,w.mzy,-w.mzx-.1)}
function selW(i){if(!playing||!W[i]||!W[i].own||i==cur)return;W[cur].c=ammo;cur=i;cw=W[i];ammo=cw.c;reloading=0;setW(i);swT=1;ui()}
function initW(){snDone=0;W.forEach((w,i)=>{w.own=(i==0||i==3)?1:0;w.c=w.mag;w.res=w.r0});cur=3;cw=W[3];ammo=cw.c;setW(3)}
// arma no chão: modelo leve girando, com anel e feixe discreto na cor da raridade
const feixeT=new THREE.CanvasTexture(cvs(64,128,x=>{const d=x.createImageData(64,128);for(let j=0;j<128;j++)for(let i=0;i<64;i++){const u=(i-31.5)/32,v=j/127,q=(j*64+i)*4,a=Math.pow(Math.max(0,1-u*u),3)*Math.pow(v,1.6)*(1-Math.pow(v,14));d.data[q]=d.data[q+1]=d.data[q+2]=255;d.data[q+3]=255*a}x.putImageData(d,0,0)})),anelG=new THREE.RingGeometry(.53,.57,48),dropM={};
function mkDrop(p,i){const w=W[i],g=new THREE.Group(),m=new THREE.Group();if(w.lod){const l=w.lod.clone();l.position.z+=(w.mzx-.15)/2;l.visible=true;m.add(l);l.traverse(o=>{if(o.isMesh)o.castShadow=GFX>0})}m.scale.setScalar(w.mzx<.35?1.7:1.25);m.position.y=.7;
  const dm=dropM[RC[i]]||(dropM[RC[i]]=[new THREE.SpriteMaterial({color:col(RC[i]),map:feixeT,transparent:true,opacity:.32,blending:THREE.AdditiveBlending,depthWrite:false}),new THREE.MeshBasicMaterial({color:col(RC[i]),side:THREE.DoubleSide,transparent:true,opacity:.4,depthWrite:false})]);
  const bm=new THREE.Sprite(dm[0]),rg=new THREE.Mesh(anelG,dm[1]);bm.scale.set(.55,2.6,1);bm.position.y=1.3;rg.rotation.x=-PI2;rg.position.y=.06;g.add(m,bm,rg);g.position.set(p.x,heightAt(p.x,p.z),p.z);S.add(g);drops.push({g,m,i})}
function pickup(){if(!near||!playing)return;const i=near.i,w=W[i];S.remove(near.g);drops.splice(drops.indexOf(near),1);near=null;if(w.own){w.res+=w.kind=='corpo'?0:Math.max(w.mag*2,Math.ceil(w.r0/3));ui()}else{w.own=1;w.c=w.mag;w.res=w.r0;selW(i)}}
// saque [onda mínima, peso]: arma que o jogador ainda não tem sai mais; machete repetido não sai
const LOOT=[[1,1.5],[1,3],[1,3],[1,1.5],[2,2.5],[1,2.5],[2,1.5],[2,2.5],[4,1.6],[1,2],[3,2],[5,1.4]];
function rollW(){let t=0;const p=LOOT.map((l,i)=>{const w=W[i],v=wave<l[0]?0:w.own?(w.kind=='corpo'?0:l[1]*.4):l[1];t+=v;return v});let r=Math.random()*t;for(let i=0;i<p.length;i++)if((r-=p[i])<0)return i;return 3}
function mkKit(p,a){const kt=a?new THREE.Mesh(new THREE.BoxGeometry(.45,.3,.3),new THREE.MeshStandardMaterial({color:col(0xd9a21b),metalness:.3,roughness:.5})):new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),new THREE.MeshBasicMaterial({color:col(0x35e07a)}));kt.position.set(p.x,heightAt(p.x,p.z)+(a?.6:.8),p.z);if(a)kt.userData.a=1;S.add(kt);kits.push(kt)}
function dropLoot(p){if(!snDone&&wave>=2&&!W[6].own){snDone=1;mkDrop(p,6);banner('SNIPER DISPONÍVEL!');return}const ro=Math.random();if(ro<.12)mkKit(p,0);else if(ro<.3)mkKit(p,1);else if(ro<.5&&drops.length<12)mkDrop(p,rollW())}
