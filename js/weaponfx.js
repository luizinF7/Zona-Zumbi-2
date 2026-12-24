// Armas em ação: sons, tiro, dano, projéteis, cápsulas, recuo, poses e o sistema de recarga por etapas.
// Tudo mora em WFX; as funções globais no fim do arquivo são as que game.js chama.
// Fontes dos sons: assets/sons/CREDITOS.md (CC0).
const WFX=(()=>{
const V3=THREE.Vector3,lim=(x,a,b)=>x<a?a:x>b?b:x,sv=x=>x*x*(3-2*x);
// ---------------------------------------------------------------- SOM
// sprite -> nome -> [início s, duração s, instante do pico s]
const IDX={"tiros":{"pistola":[0.25,0.85,0.001],"revolver":[1.15,1.3,0.006],"smg":[2.5,0.6,0.001],"ak":[3.15,0.95,0.009],"fuzil":[4.15,0.85,0.011],"escopeta":[5.05,1.5,0.011],"sniper":[6.6,2.1,0.007],"lmg":[8.75,0.8,0.009],"lancador":[9.6,0.8333,0.004],"besta":[10.4833,0.45,0.008],"explosao":[10.9833,3.3333,0.029]},"mecanica":{"seco":[0.25,0.27,0.062],"pi-tira":[0.57,0.37,0.045],"pi-poe":[0.99,0.42,0.104],"pi-ferrolho":[1.46,0.43,0.202],"pi-solta":[1.94,0.32,0.042],"fz-tira":[2.31,0.45,0.222],"fz-poe":[2.81,0.44,0.294],"fz-puxa":[3.3,0.42,0.208],"fz-solta":[3.77,0.32,0.065],"ak-tira":[4.14,0.36,0.1],"ak-poe":[4.55,0.37,0.128],"ak-ferrolho":[4.97,0.61,0.398],"sm-tira":[5.63,0.38,0.23],"sm-poe":[6.06,0.54,0.285],"sm-ferrolho":[6.65,0.5,0.086],"sn-sobe":[7.2,0.28,0.129],"sn-puxa":[7.53,0.41,0.202],"sn-empurra":[7.99,0.44,0.19],"sn-desce":[8.48,0.34,0.082],"sn-tira":[8.87,0.38,0.028],"sn-poe":[9.3,0.41,0.292],"es-abre":[9.76,0.37,0.232],"es-fecha":[10.18,0.36,0.159],"es-cartucho1":[10.59,0.5,0.06],"es-cartucho2":[11.14,0.52,0.119],"es-cartucho3":[11.71,0.54,0.092],"tb-abre":[12.3,0.27,0.086],"tb-ejeta":[12.62,0.28,0.148],"tb-poe":[12.95,0.53,0.336],"tb-fecha":[13.53,0.39,0.15],"tb-gira":[13.97,0.42,0.115],"fi-tira":[14.44,0.29,0.095],"fi-poe":[14.78,0.52,0.29],"fi-ferrolho":[15.35,0.47,0.276],"fi-cinta":[15.87,0.6842,0.087],"fi-tampa":[16.6042,0.4435,0.067],"be-arma":[17.0977,0.96,0.536],"be-poe":[18.1077,0.375,0.235],"pano1":[18.5327,0.8916,0.492],"pano2":[19.4743,0.5277,0.27],"pente-cai1":[20.0519,0.8,0.034],"pente-cai2":[20.9019,0.6,0.052],"pente-cai3":[21.5519,0.524,0.023]},"mundo":{"capsula-duro1":[0.25,0.75,0.002],"capsula-duro2":[1.05,0.6,0.006],"capsula-duro3":[1.7,0.5,0.002],"capsula-mole1":[2.25,0.4823,0.018],"capsula-mole2":[2.7823,0.6087,0.017],"cartucho-cai":[3.441,0.32,0.015],"passo-duro1":[3.811,0.164,0.005],"passo-duro2":[4.025,0.1732,0.01],"passo-duro3":[4.2482,0.3,0.014],"passo-duro4":[4.5982,0.204,0.019],"passo-terra1":[4.8522,0.42,0.029],"passo-grama1":[5.3222,0.5,0.06],"passo-neve1":[5.8722,0.5,0.027],"passo-terra2":[6.4222,0.42,0.208],"passo-grama2":[6.8922,0.4831,0.048],"passo-neve2":[7.4253,0.5,0.065],"passo-terra3":[7.9753,0.42,0.016],"passo-grama3":[8.4453,0.5,0.08],"passo-neve3":[8.9953,0.5,0.028],"passo-terra4":[9.5453,0.42,0.012],"passo-grama4":[10.0153,0.5,0.077],"passo-neve4":[10.5653,0.5,0.084],"passo-agua1":[11.1153,0.55,0.06],"passo-agua2":[11.7153,0.55,0.26],"passo-agua3":[12.3153,0.55,0.164],"queda":[12.9153,0.2256,0.005],"bate-metal1":[13.1909,0.6,0.005],"bate-metal2":[13.8409,0.5,0.027],"bate-pedra1":[14.3909,0.35,0.002],"bate-pedra2":[14.7909,0.3739,0.005],"bate-terra":[15.2148,0.5333,0.015],"bate-madeira":[15.7981,0.2592,0.008],"bate-carne1":[16.1073,0.46,0.045],"bate-carne2":[16.6173,0.48,0.015],"cabeca":[17.1473,0.47,0.049],"golpe1":[17.6673,0.5,0.075],"golpe2":[18.2173,0.5,0.134],"golpe3":[18.7673,0.55,0.143]},"vento":{"vento":[0.25,13,8.383]}};
const SB={},VAR={};let bus=null,ecoA=0,ecoF=0,ganA,ganF,ventoG,ventoF,ventoN=null,uivoG,uivoF;
for(const s in IDX)for(const n in IDX[s]){const b=n.replace(/\d+$/,'');(VAR[b]=VAR[b]||[]).push(n);if(b!=n)VAR[n]=[n]}
const pico=n=>{const k=VAR[n][0];for(const s in IDX)if(IDX[s][k])return IDX[s][k][2];return 0};
// reserva sintetizada: só é usada se algum arquivo não carregar
function sintetiza(n){const sr=aud.sampleRate,tiro=IDX.tiros[n],d=n=='vento'?6:tiro?Math.min(2.5,tiro[1]):/^passo|^golpe|^pano/.test(n)?.35:/^capsula|metal/.test(n)?.4:.16,N=d*sr|0,b=aud.createBuffer(1,N,sr),o=b.getChannelData(0);
  const grave={pistola:.35,smg:.3,fuzil:.45,ak:.55,lmg:.6,revolver:.8,escopeta:1,sniper:1,lancador:1.1,explosao:1.6,besta:.2}[n]||0;let lp=0,l2=0;
  for(let i=0;i<N;i++){const t=i/sr,r=Math.random()*2-1;let v;
    if(n=='vento'){lp+=(r-lp)*.02;const f=Math.min(1,t/1,(d-t)/1);v=lp*4*f}
    else if(tiro){lp+=(r-lp)*(n=='explosao'||n=='lancador'?.06:.45);l2+=(r-l2)*.05;v=lp*Math.exp(-t*(n=='explosao'?3:16/(.4+grave)))*.8+l2*2.2*Math.exp(-t*5)*grave*.5+Math.sin(6.283*(45+90*Math.exp(-t*22))*t)*Math.exp(-t*(9/(.3+grave)))*grave*.8;v=Math.tanh(v*1.8)}
    else if(/^passo|^bate-terra|^bate-carne|^queda|^cabeca/.test(n)){lp+=(r-lp)*.12;v=lp*2.4*Math.exp(-t*20)*Math.min(1,t*200)}
    else if(/^golpe|^pano/.test(n)){lp+=(r-lp)*.25;v=lp*Math.sin(Math.PI*Math.min(1,t/d))*.8}
    else if(/^capsula|metal/.test(n))v=(Math.sin(t*6.283*4100)+.6*Math.sin(t*6.283*6730))*.35*Math.exp(-t*16)+(t>.13?Math.sin(t*6.283*4500)*.2*Math.exp(-(t-.13)*26):0);
    else{const k=t<.05?t:t-.055;v=(r*.6+Math.sin(k*6.283*1900)*.5)*Math.exp(-Math.abs(k)*(t<.05?170:90))}
    o[i]=v}
  return b}
async function carregaSons(){await Promise.all(Object.keys(IDX).map(async s=>{try{
    const r=await fetch('assets/sons/'+s+'.mp3');if(!r.ok)throw 0;const a=await aud.decodeAudioData(await r.arrayBuffer()),d=a.getChannelData(0),sr=a.sampleRate;
    // o clique de sincronismo em 50 ms mede o atraso do codificador
    let m=0,k=0;for(let i=0;i<sr*.2;i++){const v=Math.abs(d[i]);if(v>m){m=v;k=i}}const base=m>.02?k-Math.round(.05*sr):0;
    for(const n in IDX[s]){const[a0,du]=IDX[s][n],i0=base+Math.round(a0*sr),L=Math.round(du*sr),b=aud.createBuffer(1,L,sr);b.getChannelData(0).set(d.subarray(i0,Math.min(d.length,i0+L)));SB[n]=b}
  }catch(e){}}));
  for(const s in IDX)for(const n in IDX[s])if(!SB[n]){SB[n]=sintetiza(n);WFX.reserva=1}}
function eco(dur,dec,golpes,abaf){const sr=aud.sampleRate,b=aud.createBuffer(2,dur*sr|0,sr);for(let c=0;c<2;c++){const o=b.getChannelData(c);let lp=0;for(let i=0;i<o.length;i++){const t=i/sr;lp+=((Math.random()*2-1)-lp)*abaf;o[i]=lp*Math.exp(-t/dec)*Math.min(1,t*40)*.5}
  for(const[t,g]of golpes){const s=(t+c*.007)*sr|0;for(let i=0;i<sr*.03&&s+i<o.length;i++)o[s+i]+=(Math.random()*2-1)*g*Math.exp(-i/sr*110)}}return b}
function mesa(){if(bus)return bus;const C=aud.createDynamicsCompressor();C.threshold.value=-16;C.knee.value=14;C.ratio.value=5;C.attack.value=.002;C.release.value=.16;const out=aud.createGain();out.gain.value=.85;C.connect(out);out.connect(aud.destination);
  bus=aud.createGain();bus.connect(C);
  const manda=(b,g)=>{const e=aud.createGain(),k=aud.createConvolver();e.gain.value=g;k.buffer=b;e.connect(k);k.connect(C);return e};
  ganA=manda(eco(1.7,.42,[[.11,.5],[.19,.32],[.31,.24],[.47,.14]],.22),1);ganF=manda(eco(.55,.13,[[.012,.7],[.021,.6],[.034,.45]],.5),0);
  if(SB.vento){ventoN=aud.createBufferSource();ventoN.buffer=SB.vento;ventoN.loop=true;ventoF=aud.createBiquadFilter();ventoF.type='lowpass';ventoF.frequency.value=1800;ventoG=aud.createGain();ventoG.gain.value=0;uivoF=aud.createBiquadFilter();uivoF.type='bandpass';uivoF.Q.value=5;uivoF.frequency.value=420;uivoG=aud.createGain();uivoG.gain.value=0;ventoN.connect(ventoF);ventoF.connect(ventoG);ventoG.connect(C);ventoN.connect(uivoF);uivoF.connect(uivoG);uivoG.connect(C);ventoN.start()}
  return bus}
let vozes=0;const ultV={};
// som(nome,{v volume,t tom,p pan,pos ponto no mundo,at atraso s,e envio ao eco})
function som(n,o){try{o=o||0;const l=VAR[n];if(!l||vozes>44)return;let k=l[Math.random()*l.length|0];if(l.length>1&&k==ultV[n])k=l[(l.indexOf(k)+1)%l.length];ultV[n]=k;const b=SB[k];if(!b)return;const B=mesa();
  let v=o.v==null?1:o.v,p=o.p||0,corta=0;if(o.pos){const dx=o.pos.x-cam.position.x,dy=o.pos.y-cam.position.y,dz=o.pos.z-cam.position.z,d=Math.hypot(dx,dy,dz);v*=1/(1+Math.pow(d/(o.r||7),1.5));if(v<.004)return;p=d>.6?lim((dx*Math.cos(yaw)-dz*Math.sin(yaw))/d,-1,1)*.75:0;corta=d}
  const s=aud.createBufferSource(),g=aud.createGain(),q=aud.currentTime+(o.at||0);s.buffer=b;s.playbackRate.value=(o.t||1)*(1+(Math.random()-.5)*(o.j==null?.07:o.j));g.gain.value=v;let f=s;
  if(corta>12||o.lp){const w=aud.createBiquadFilter();w.type='lowpass';w.frequency.value=o.lp||Math.max(900,16000/(1+corta/18));f.connect(w);f=w}
  f.connect(g);let u=g;if(p&&aud.createStereoPanner){u=aud.createStereoPanner();u.pan.value=p;g.connect(u)}u.connect(B);
  const e=(o.e==null?.12:o.e)*v;if(e>.004){const h=aud.createGain();h.gain.value=o.e==null?.12:o.e;u.connect(h);h.connect(ganA);h.connect(ganF)}
  vozes++;s.onended=()=>{vozes--;u.disconnect();g.disconnect()};s.start(q)}catch(e){}}
// zona sob um ponto: serve para passos, cápsulas e impactos
function chao(x,z){const y=heightAt(x,z);if(typeof WATER_Y!='undefined'&&y<WATER_Y+.02&&(deepWater(x,z)||Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+30))return'agua';for(const o of LOTS)if(Math.abs(x-o.x)<o.w+.4&&Math.abs(z-o.z)<o.d+.4)return'concreto';const r=roadInfo(x,z);if(r.d<=0)return r.road.t=='terra'?'terra':'asfalto';const b=biomeAt(x,z);let m='grama',k=b.grama;for(const n in b)if(b[n]>k){k=b[n];m=n}return m=='deserto'?'areia':m=='pantano'?'lama':m=='floresta'?'terra':m}
const PASSO={agua:['passo-agua',.34,1],concreto:['passo-duro',.34,.95],asfalto:['passo-duro',.3,1],terra:['passo-terra',.3,1],grama:['passo-grama',.28,1],neve:['passo-neve',.42,.95],areia:['passo-neve',.24,.72,1500],lama:['passo-agua',.17,.7,1800]};
let fechado=0,cidade=0,ambT=0,passoN=0,noAr=0,vqueda=0;
function ambiente(dt,now){if(!bus&&!playing)return;const on=playing&&!paused;ambT-=dt;if(ambT>0)return;ambT=.4;mesa();const x=P.position.x,z=P.position.z,q=aud.currentTime;fechado=0;let n=0;for(const o of LOTS){const ax=Math.abs(x-o.x),az=Math.abs(z-o.z);if(ax<o.w-.1&&az<o.d-.1)fechado=1;if(ax<28&&az<28)n++}cidade=Math.min(1,n/3);
  ganA.gain.setTargetAtTime(fechado?.12:.35+cidade*.5,q,.15);ganF.gain.setTargetAtTime(fechado?1:cidade*.12,q,.15);
  if(ventoN){const b=biomeAt(x,z),raj=.75+.25*Math.sin(now/3100)+.15*Math.sin(now/1370),g=(b.grama*.1+b.floresta*.17+b.neve*.24+b.pantano*.08+b.deserto*.19)*raj*(fechado?.3:1);
    ventoG.gain.setTargetAtTime(on?g:g*.35,q,.8);ventoF.frequency.setTargetAtTime(fechado?500:b.floresta*6500+b.grama*3200+b.neve*1500+b.pantano*1300+b.deserto*2100,q,.8);uivoG.gain.setTargetAtTime(on&&!fechado?(b.neve*.5+b.deserto*.22)*raj:0,q,.8);uivoF.frequency.setTargetAtTime(330+160*Math.sin(now/2300)+b.neve*90,q,.9)}}
function passos(){const f=Math.floor(bobT/Math.PI);if(py>.05){noAr=1;vqueda=Math.min(vqueda,vy)}else if(noAr){noAr=0;const s=PASSO[chao(P.position.x,P.position.z)];som(s[0],{v:s[1]*1.5,t:s[2]*.85,lp:s[3],e:.05});som('queda',{v:.35,t:.9});pouso=Math.min(1,-vqueda/7);vqueda=0}
  if(f!=passoN){passoN=f;if(mvSp>1.2&&py<.05){const s=PASSO[chao(P.position.x,P.position.z)],k=lim(mvSp/7,.45,1.15);som(s[0],{v:s[1]*k,t:s[2]*(.96+.06*(f&1)),p:f&1?.14:-.14,lp:s[3],e:.05});if(mvSp>6.4&&Math.random()<.5)som('pano',{v:.1})}}}
let pouso=0;
// ---------------------------------------------------------------- PARTÍCULAS (fumaça, poeira, faísca): um único Points
const NP=[90,170,260][GFX],pp=new Float32Array(NP*3),pa=new Float32Array(NP*4),pc=new Float32Array(NP*3),pq=[];let pi=0,pGeo,pMesh,pMat;
for(let i=0;i<NP;i++)pq.push({t:0,d:1,vx:0,vy:0,vz:0,s0:0,s1:0,a:0,g:0,k:0,rv:0});
// tipo: 0 fumaça (mistura), 1 faísca/fogo (soma)
function puff(x,y,z,vx,vy,vz,d,s0,s1,a,r,g,b,fogo,grav,arr){const i=pi;pi=(pi+1)%NP;const q=pq[i];q.t=q.d=d;q.vx=vx;q.vy=vy;q.vz=vz;q.s0=s0;q.s1=s1;q.a=a;q.g=grav||0;q.k=arr==null?1.8:arr;q.rv=rnd(-.8,.8);pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=z;pc[i*3]=r;pc[i*3+1]=g;pc[i*3+2]=b;pa[i*4+2]=Math.random()*6.28;pa[i*4+3]=fogo?1:0}
function particulasUpd(dt){let on=0;for(let i=0;i<NP;i++){const q=pq[i],j=i*4;if(q.t<=0){if(pa[j+1]){pa[j]=pa[j+1]=0;on=1}continue}on=1;q.t-=dt;const k=1-Math.max(0,q.t)/q.d,ar=Math.max(0,1-q.k*dt);q.vx*=ar;q.vz*=ar;q.vy=q.vy*ar-q.g*dt;pp[i*3]+=q.vx*dt;pp[i*3+1]+=q.vy*dt;pp[i*3+2]+=q.vz*dt;pa[j]=q.s0+(q.s1-q.s0)*Math.sqrt(k);pa[j+1]=q.t<=0?0:q.a*Math.min(1,k*12)*Math.pow(1-k,1.3);pa[j+2]+=q.rv*dt}
  if(on){pMesh.visible=true;pGeo.attributes.position.needsUpdate=pGeo.attributes.color.needsUpdate=pGeo.attributes.dado.needsUpdate=true}else pMesh.visible=false}
// ---------------------------------------------------------------- CLARÃO, TRAÇANTE, CÁPSULA
const cl=new THREE.Group(),clP=[];let clT=0,clD=.05;
function texClarao(){return tex(cvs(512,512,(x)=>{for(let q=0;q<4;q++){const cx=128+(q&1)*256,cy=128+(q>>1)*256;x.save();x.beginPath();x.rect(cx-128,cy-128,256,256);x.clip();x.globalCompositeOperation='lighter';
   if(q<3){const n=[5,7,4][q];for(let i=0;i<n*5;i++){const m=i%5==0,a=i/5/n*6.283+rnd(-.22,.22),L=m?rnd(70,122):rnd(28,72),w=m?rnd(9,17):rnd(4,10),g=x.createLinearGradient(cx,cy,cx+Math.cos(a)*L,cy+Math.sin(a)*L);g.addColorStop(0,'rgba(255,246,214,.95)');g.addColorStop(.35,'rgba(255,205,110,.5)');g.addColorStop(1,'rgba(255,150,50,0)');x.fillStyle=g;x.beginPath();x.moveTo(cx-Math.sin(a)*w,cy+Math.cos(a)*w);x.quadraticCurveTo(cx+Math.cos(a)*L*.5-Math.sin(a)*w*.9,cy+Math.sin(a)*L*.5+Math.cos(a)*w*.9,cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.quadraticCurveTo(cx+Math.cos(a)*L*.5+Math.sin(a)*w*.9,cy+Math.sin(a)*L*.5-Math.cos(a)*w*.9,cx+Math.sin(a)*w,cy-Math.cos(a)*w);x.fill()}
     const g=x.createRadialGradient(cx,cy,0,cx,cy,95);g.addColorStop(0,'rgba(255,254,245,1)');g.addColorStop(.16,'rgba(255,236,170,.85)');g.addColorStop(.45,'rgba(255,185,90,.2)');g.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=g;x.fillRect(cx-128,cy-128,256,256)}
   else for(let i=0;i<60;i++){const u=Math.pow(Math.random(),1.2),r=(1-u)*26*Math.sin(Math.min(1,u*5+.25)*1.57)+4,px=cx-110+u*215,py2=cy+rnd(-1,1)*r*.7,g=x.createRadialGradient(px,py2,0,px,py2,r*1.3);g.addColorStop(0,`rgba(255,${225-u*60|0},${150-u*80|0},.4)`);g.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=g;x.fillRect(px-r*2,py2-r*2,r*4,r*4)}
   x.restore()}}),1,1)}
const NT=28,tr=[],trM=new THREE.Matrix4(),q1=new THREE.Quaternion(),v1=new V3(),v2=new V3(),v3=new V3(),EY=new V3(0,1,0),EZ=new V3(0,0,1);let trI=0,trMesh;
function tracante(a,b,larg){const L=a.distanceTo(b);if(L<4)return;const q=tr[trI];trI=(trI+1)%NT;q.a.copy(a);q.d.subVectors(b,a).divideScalar(L);q.L=L;q.p=Math.min(2.2,L*.2);q.w=larg||.011;q.on=1}
function tracantesUpd(dt){let n=0;for(let i=0;i<NT;i++){const q=tr[i];if(q.on){const c=Math.min(q.p+Math.min(9,q.L*.35),q.L),l=c-q.p;if(l<=.05){q.on=0}else{q1.setFromUnitVectors(EZ,q.d);v1.copy(q.a).addScaledVector(q.d,(q.p+c)/2);const w=q.w*(1+v1.distanceTo(cam.position)*.045);trM.compose(v1,q1,v2.set(w,w,l));trMesh.setMatrixAt(n++,trM)}q.p+=300*dt}}trMesh.count=n;trMesh.visible=n>0;if(n)trMesh.instanceMatrix.needsUpdate=true}
// corpos soltos: cápsulas e cartuchos (instanciados) e carregadores (objetos)
const NC=[24,48,80][GFX],cap=[];let capI=0,capM,carM;
for(let i=0;i<NC;i++)cap.push({p:new V3(),v:new V3(),q:new THREE.Quaternion(),e:new V3(),t:0,s:1,l:1,k:0,b:0,n:0});
for(let i=0;i<NT;i++)tr.push({a:new V3(),d:new V3(),L:0,p:0,w:0,on:0});
const dq=new THREE.Quaternion();
function gira(q,e,dt){const a=e.length()*dt;if(a<1e-5)return;dq.setFromAxisAngle(v3.copy(e).normalize(),a);q.premultiply(dq).normalize()}
// física comum: gravidade, quique no relevo, atrito; devolve 1 no primeiro toque no chão
function corpo(o,r,dt,qui){if(o.n>=9)return 0;o.v.y-=9.8*dt;o.p.addScaledVector(o.v,dt);gira(o.q,o.e,dt);const y=heightAt(o.p.x,o.p.z)+r;if(o.p.y<y){o.p.y=y;const f=!o.n;o.n++;if(o.v.y<-.5&&o.n<6){o.v.y*=-qui*rnd(.7,1.15);o.v.x*=.55;o.v.z*=.55;o.e.multiplyScalar(-.5);o.e.x+=rnd(-6,6);o.e.z+=rnd(-6,6)}else{o.n=9;v1.copy(EY).applyQuaternion(o.q);const h=Math.hypot(v1.x,v1.z);if(h>.02){v2.set(v1.x/h,0,v1.z/h);dq.setFromUnitVectors(v1,v2);o.q.premultiply(dq)}else o.q.setFromAxisAngle(EZ,1.571)}return f}return 0}
function ejeta(p,dir,tam,larg,cart,forca){const o=cap[capI];capI=(capI+1)%NC;o.p.copy(p);o.v.copy(dir).multiplyScalar(forca||rnd(1.7,2.5));o.v.x+=vx*.8+rnd(-.25,.25);o.v.y+=rnd(.9,1.6);o.v.z+=vz*.8+rnd(-.25,.25);o.q.copy(cam.quaternion).multiply(q1.setFromAxisAngle(v3.set(1,0,0),1.571));o.e.set(rnd(-22,22),rnd(-14,14),rnd(-22,22));o.t=9;o.l=tam;o.s=larg;o.k=cart;o.n=0}
function capsulasUpd(dt){let a=0,b=0;for(let i=0;i<NC;i++){const o=cap[i];if(o.t<=0)continue;o.t-=dt;if(corpo(o,o.s,dt,.42)){const s=chao(o.p.x,o.p.z),duro=s=='concreto'||s=='asfalto';if(s=='agua')o.t=.01;else som(o.k?'cartucho-cai':duro?'capsula-duro':'capsula-mole',{pos:o.p,v:o.k?.3:duro?.26:.16,r:3.5,t:o.l>.03?.86:1.06,e:.06})}
    const f=Math.min(1,o.t*2);v2.set(o.s*f,o.l*f,o.s*f);trM.compose(o.p,o.q,v2);o.k?carM.setMatrixAt(b++,trM):capM.setMatrixAt(a++,trM)}
  capM.count=a;carM.count=b;capM.visible=a>0;carM.visible=b>0;if(a)capM.instanceMatrix.needsUpdate=true;if(b)carM.instanceMatrix.needsUpdate=true}
// carregador que cai: cópias que dividem a geometria do original (3 por arma, reaproveitadas)
const soltos=[];
function larga(w,src,chave,vel){if(!src)return;const c=w[chave]||(w[chave]={i:0,l:[]});let o=c.l[c.i];if(!o){const m=src.clone(true);m.traverse(k=>{k.visible=true;k.castShadow=false});o={m,p:m.position,v:new V3(),q:m.quaternion,e:new V3(),n:0,t:0,r:.02};const s=src.getWorldScale(v1);m.scale.copy(s);c.l.push(o);soltos.push(o)}c.i=(c.i+1)%3;src.updateWorldMatrix(true,false);src.matrixWorld.decompose(o.p,o.q,v2);if(!o.m.parent)S.add(o.m);o.m.visible=true;o.v.set(vx*.7,-.6,vz*.7);if(vel)o.v.add(vel);o.e.set(rnd(-4,4),rnd(-3,3),rnd(-4,4));o.n=0;o.t=14}
function soltosUpd(dt){for(const o of soltos){if(o.t<=0)continue;o.t-=dt;if(corpo(o,o.r,dt,.22)){const s=chao(o.p.x,o.p.z);som(s=='concreto'||s=='asfalto'?'pente-cai':'bate-terra',{pos:o.p,v:.3,r:4,t:s=='concreto'||s=='asfalto'?1:1.4})}if(o.t<=0){S.remove(o.m)}}}
// ---------------------------------------------------------------- IMPACTO
function impacto(p,n,sup,som1){if(typeof fxImpact=='function')fxImpact(p,n,sup);else{
    if(sup=='carne')splat(p,5);else{const c={agua:[.55,.6,.62],neve:[.8,.84,.9],areia:[.6,.47,.3],terra:[.28,.2,.13],lama:[.16,.13,.08],grama:[.2,.18,.1],madeira:[.35,.25,.15],metal:[.4,.4,.4]}[sup]||[.42,.41,.39];
      for(let i=0;i<3;i++)puff(p.x,p.y,p.z,n.x*rnd(.5,2.2)+rnd(-.5,.5),n.y*rnd(.5,2.2)+rnd(0,.8),n.z*rnd(.5,2.2)+rnd(-.5,.5),rnd(.35,.8),.06,rnd(.35,.7),.5,c[0],c[1],c[2],0,.6,3);
      if(sup=='metal'||sup=='concreto')for(let i=0;i<4;i++)puff(p.x,p.y,p.z,n.x*3+rnd(-3,3),n.y*3+rnd(-1,3),n.z*3+rnd(-3,3),rnd(.12,.3),.05,.015,1,3,1.7,.6,1,9,1)}}
  if(som1)som(sup=='carne'?'bate-carne':sup=='metal'?'bate-metal':sup=='madeira'?'bate-madeira':sup=='concreto'||sup=='asfalto'?'bate-pedra':sup=='agua'?'passo-agua':'bate-terra',{pos:p,v:sup=='carne'?.7:.5,r:9})}
function montaFx(){
  const ft=tex(cvs(128,128,(x)=>{for(let i=0;i<46;i++){const a=Math.random()*6.28,r=Math.pow(Math.random(),.7)*34,s=rnd(12,30),g=x.createRadialGradient(64+Math.cos(a)*r,64+Math.sin(a)*r,0,64+Math.cos(a)*r,64+Math.sin(a)*r,s);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}}),1,1);ft.encoding=THREE.LinearEncoding;
  pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pp,3).setUsage(THREE.DynamicDrawUsage));pGeo.setAttribute('color',new THREE.BufferAttribute(pc,3).setUsage(THREE.DynamicDrawUsage));pGeo.setAttribute('dado',new THREE.BufferAttribute(pa,4).setUsage(THREE.DynamicDrawUsage));
  // alfa pré-multiplicado: fumaça cobre, fogo soma, no mesmo desenho
  pMat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{map:{value:null},luz:{value:1},esc:{value:360}}]),fog:true,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,
    vertexShader:`attribute vec4 dado;attribute vec3 color;varying vec3 vC;varying vec3 vD;uniform float esc;
#include <fog_pars_vertex>
void main(){vC=color;vD=dado.yzw;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=dado.y<=0.?0.:min(420.,dado.x*esc*projectionMatrix[1][1]/max(.08,-mvPosition.z));vD.x*=smoothstep(.12,.5,-mvPosition.z);
#include <fog_vertex>
}`,
    fragmentShader:`uniform sampler2D map;uniform float luz;varying vec3 vC;varying vec3 vD;
#include <fog_pars_fragment>
void main(){vec2 u=gl_PointCoord-.5;float c=cos(vD.y),s=sin(vD.y);u=vec2(u.x*c-u.y*s,u.x*s+u.y*c);float a=texture2D(map,u+.5).a*vD.x;if(vD.z>.5){float d=length(gl_PointCoord-.5);a=smoothstep(.5,.0,d);a*=a*vD.x*1.4;}if(a<.004)discard;gl_FragColor=vec4(vC*(vD.z>.5?1.:luz),1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,vD.z>.5?0.:a);}`});
  pMat.uniforms.map.value=ft;pMesh=new THREE.Points(pGeo,pMat);pMesh.frustumCulled=false;pMesh.visible=false;pMesh.renderOrder=5;S.add(pMesh);onResize((w,h)=>{pMat.uniforms.esc.value=h*R.getPixelRatio()/2});
  const ct=texClarao(),mk=(q,w,h)=>{const g=new THREE.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*.5+(q&1)*.5,u.getY(i)*.5+(q>>1?0:.5));return g},mt=new THREE.MeshBasicMaterial({map:ct,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,color:new THREE.Color(3,2.5,1.9)});
  for(let q=0;q<3;q++){const m=new THREE.Mesh(mk(q,.3,.3),mt);clP.push(m);cl.add(m)}
  for(let i=0;i<2;i++){const g=mk(3,.34,.15);g.rotateY(PI2);g.translate(0,0,-.15);const m=new THREE.Mesh(g,mt);m.rotation.z=i*PI2;cl.add(m)}
  cl.visible=false;cl.traverse(o=>{o.renderOrder=6;o.frustumCulled=false});
  const inst=(g,m,n)=>{const q=new THREE.InstancedMesh(g,m,n);q.count=0;q.visible=false;q.frustumCulled=false;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);S.add(q);return q};
  trMesh=inst(Bx(1,1,1),new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,1.5,.55),transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}),NT);
  // cápsula de latão: perfil torneado de altura 1 e raio 1
  const lat=(p,s)=>new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(a[0],a[1]-.5)),s);
  capM=inst(lat([[0,.02],[.86,.02],[1,0],[1,.04],[.82,.07],[.82,.1],[1,.14],[.97,.72],[.7,.82],[.7,1],[.55,1],[.55,.2]],9),new THREE.MeshStandardMaterial({color:col(0xc99a45),metalness:.75,roughness:.3,emissive:col(0x3a2408),side:THREE.DoubleSide}),NC);
  const cg=mg([[lat([[0,0],[1.06,0],[1.06,.04],[1,.05],[1,.24]],10),[0,0,0],[0,0,0],[1,1,1],0xc99a45],[lat([[1,.24],[1,.95],[.8,1],[.4,.94],[0,.94]],10),[0,0,0],[0,0,0],[1,1,1],0x9c1d14]]);{const a=cg.attributes.color.array;for(let i=0;i<a.length;i++)a[i]=Math.pow(a[i],2.2)}
  carM=inst(cg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.15,side:THREE.DoubleSide}),NC);
  montaProj();montaMao()}
// ---------------------------------------------------------------- PERFIL DE CADA ARMA
// tiro/som: gravação; pre: peças da recarga; cap [comprimento, raio, é cartucho]; c curso da peça móvel; al [começa a perder, perde tudo] em m; mn dano mínimo
// pad: recuo que fica na mira [subida, lado fixo, amplitude lateral, frequência]; tr mola [recuo z, giro x, giro z]; bl abertura por tiro; ar alcance
const PERF={
 pistola:{s:'pistola',pre:'pi',cf:1,cap:[.019,.0048],c:.034,al:[18,55],mn:.45,pad:[1,.12,.35,1.9],tr:[1,1.5,1],bl:.55,ar:130,lz:2.2},
 revolver:{s:'revolver',pre:'tb',cap:[.033,.0056],c:0,al:[28,75],mn:.5,pad:[1,.2,.3,2.4],tr:[1.25,2.1,1.6],bl:.8,ar:150,lz:3},
 smg:{s:'smg',pre:'sm',cap:[.019,.0048],c:.06,al:[16,45],mn:.4,pad:[.75,.1,.9,.8],tr:[.75,.55,.8],bl:.2,ar:120,lz:1.8},
 fuzil:{s:'fuzil',pre:'fz',cap:[.045,.0048],c:.075,al:[55,140],mn:.7,pad:[.85,-.22,.45,.55],tr:[.85,.6,.7],bl:.24,ar:200,lz:2.3},
 ak:{s:'ak',pre:'ak',cf:1,cap:[.039,.0056],c:.085,al:[50,130],mn:.7,pad:[1.05,.38,.6,.42],tr:[1.05,.85,1.1],bl:.3,ar:190,lz:2.7},
 escopeta:{s:'escopeta',pre:'es',cap:[.062,.0098,1],c:.09,al:[9,34],mn:.18,pad:[.6,.15,.4,3.1],tr:[1.35,1.7,1.5],bl:.35,ar:70,lz:3.6},
 sniper:{s:'sniper',pre:'sn',cap:[.052,.006],c:.085,al:[400,500],mn:1,pad:[.65,.12,.25,2.2],tr:[1.4,1.5,1.2],bl:.5,ar:420,lz:3.6},
 lmg:{s:'lmg',pre:'fi',cap:[.051,.006],c:.08,al:[60,150],mn:.7,pad:[.7,-.12,.9,.33],tr:[.8,.5,1.1],bl:.16,ar:200,lz:3},
 besta:{s:'besta',pre:'be',c:0,al:[400,500],mn:1,pad:[.4,0,.1,1],tr:[.7,.8,.5],bl:.2,ar:200,lz:0},
 lancador:{s:'lancador',pre:'tb',cap:[.046,.02],c:0,al:[400,500],mn:1,pad:[.6,.1,.2,1.5],tr:[1.3,1.6,1.1],bl:.4,ar:200,lz:1.6},
 corpo:{s:'golpe',al:[9,9],mn:1,pad:[0,0,0,1],tr:[0,0,0],bl:0,ar:3,lz:0}};
const perf=w=>w._pf||(w._pf=PERF[/AK/.test(w.n)?'ak':w.cls]||PERF.fuzil);
// deixa qualquer arma utilizável, mesmo sem os campos do contrato (modelos antigos)
function garante(w){if(w._ok)return w._ok;const u=w.n.toUpperCase();
  if(!w.cls)w.cls=/PIST/.test(u)?'pistola':/REV/.test(u)?'revolver':/SMG/.test(u)?'smg':/ESCOP|DUPLO/.test(u)?'escopeta':/SNIP/.test(u)?'sniper':/METRAL/.test(u)?'lmg':/BESTA/.test(u)?'besta':/GRANAD/.test(u)?'lancador':/FACA|MACH/.test(u)?'corpo':'fuzil';
  if(!w.kind)w.kind=w.cls=='corpo'?'corpo':w.cls=='besta'||w.cls=='lancador'?'projetil':'hitscan';
  if(!w.rtype)w.rtype={revolver:'tambor',escopeta:'cartucho',sniper:'ferrolho',lmg:'fita',besta:'virote',lancador:'tambor',corpo:'nenhum'}[w.cls]||'pente';
  if(!w.pt){const p=w.pt={},c=w.vm.children;p.muzzle=new THREE.Object3D();p.muzzle.position.set(0,w.mzy||.03,-(w.mzx||.5));p.eject=new THREE.Object3D();p.eject.position.set(.03,(w.mzy||.03),-.03);w.vm.add(p.muzzle,p.eject);if(c.length>=4){p.handR=c[2];p.handL=c[3]}}
  const p=w.pt,r={rl:w.rl,pos:{},rot:{},qx:{}};w.vm.updateMatrixWorld(true);const inv=w.vm.matrixWorld.clone().invert(),bx=new THREE.Box3();
  for(const k in p){const o=p[k];if(!o||!o.isObject3D)continue;r.pos[k]=o.position.clone();r.rot[k]=o.rotation.clone();if(o.children.length||o.isMesh){bx.setFromObject(o).applyMatrix4(inv);r.qx[k]={a:bx.min.clone(),b:bx.max.clone(),c:bx.getCenter(new V3())}}}
  // ponto da palma no repouso (nos modelos antigos a mão tem a origem na arma)
  if(p.handL)r.maoL=r.pos.handL.lengthSq()>1e-5?r.pos.handL.clone():new V3(-.015,w.lh?w.lh[1]:-.05,-(w.lh?w.lh[0]:.25));
  if(p.handR)r.maoR=r.pos.handR.lengthSq()>1e-5?r.pos.handR.clone():new V3(.015,w.rh?w.rh[1]:-.05,-(w.rh?w.rh[0]:-.05));
  return w._ok=r}
// ---------------------------------------------------------------- RAIO: filtro por esfera antes do raycast
const ray=new THREE.Raycaster(),alvos=[],hits=[],sol=[],H0={t:0,z:null,head:0,p:new V3(),n:new V3(),sup:'',o:null,parte:null};let solN=0,solA=new Float32Array(0);
function solidos(){if(solN>=solid.length)return;if(solA.length<solid.length*4){const n=new Float32Array(solid.length*8);n.set(solA);solA=n}for(;solN<solid.length;solN++){const m=solid[solN],j=solN*4;let r=1e9;if(m.geometry&&!m.isInstancedMesh){m.updateWorldMatrix(true,false);if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();const b=m.geometry.boundingSphere;v1.copy(b.center).applyMatrix4(m.matrixWorld);solA[j]=v1.x;solA[j+1]=v1.y;solA[j+2]=v1.z;r=b.radius*m.matrixWorld.getMaxScaleOnAxis()+.05}solA[j+3]=r}}
const porDist=(a,b)=>a.distance-b.distance;
// distância até o relevo: passos proporcionais à altura livre, com o último trecho sempre conferido
function relevo(o,d,max){let t=0,a=0;for(let i=0;i<90&&t<max;i++){const f=o.y+d.y*t-heightAt(o.x+d.x*t,o.z+d.z*t);if(f<0){if(!i)return 0;let b=t;for(let k=0;k<7;k++){const m=(a+b)/2;o.y+d.y*m<heightAt(o.x+d.x*m,o.z+d.z*m)?b=m:a=m}return b}a=t;t=t+lim(f*.7,.45,7);if(t>=max&&a<max-.001)t=max-.0005}return 1e9}
// primeiro obstáculo sólido ou chão ao longo de o+d*t
function parede(o,d,max,h){solidos();ray.ray.origin.copy(o);ray.ray.direction.copy(d);ray.near=0;ray.far=max;sol.length=0;for(let i=0;i<solN;i++){const j=i*4,r=solA[j+3];if(r<1e8){const x=solA[j]-o.x,y=solA[j+1]-o.y,z=solA[j+2]-o.z,t=x*d.x+y*d.y+z*d.z;if(t<-r||t>max+r)continue;const q=x*x+y*y+z*z-t*t;if(q>r*r)continue}sol.push(solid[i])}
  hits.length=0;h.t=max;h.o=null;h.sup='';if(sol.length){ray.intersectObjects(sol,false,hits);if(hits.length){const k=hits[0];h.t=k.distance;h.o=k.object;h.p.copy(k.point);if(k.face)h.n.copy(k.face.normal).transformDirection(k.object.matrixWorld);else h.n.copy(d).negate();if(h.n.dot(d)>0)h.n.negate();h.sup=k.object.userData.sup||'concreto'}}
  const g=d.y>.6?1e9:relevo(o,d,h.t);if(g<h.t){h.t=g;h.o=null;h.p.copy(o).addScaledVector(d,g);const e=.4,y=heightAt(h.p.x,h.p.z);h.n.set(y-heightAt(h.p.x+e,h.p.z),e,y-heightAt(h.p.x,h.p.z+e)).normalize();h.sup=chao(h.p.x,h.p.z)}return h}
// zumbis no caminho, do mais perto ao mais longe (um acerto por zumbi; a cabeça tem preferência se colada)
const zh=[];for(let i=0;i<8;i++)zh.push({z:null,t:0,head:0,p:new V3()});
function zumbis(o,d,max,folga){alvos.length=0;for(const z of Z){const u=z.userData;if(u.dead||!u.parts)continue;const s=u.sc||1,x=z.position.x-o.x,y=z.position.y+s-o.y,k=z.position.z-o.z,t=x*d.x+y*d.y+k*d.z,r=1.45*Math.max(1,s,u.sx||1)+(folga||0);if(t<-r||t>max+r||x*x+y*y+k*k-t*t>r*r)continue;for(const m of u.parts)alvos.push(m)}
  if(!alvos.length)return 0;ray.ray.origin.copy(o);ray.ray.direction.copy(d);ray.near=0;ray.far=max;hits.length=0;ray.intersectObjects(alvos,false,hits);let n=0;
  for(const h of hits){const z=h.object.userData.z;if(!z)continue;let q=null;for(let i=0;i<n;i++)if(zh[i].z===z)q=zh[i];if(q){if(h.object.userData.head&&h.distance<q.t+.12)q.head=1;continue}if(n>=zh.length)break;q=zh[n++];q.z=z;q.t=h.distance;q.head=h.object.userData.head?1:0;q.p.copy(h.point)}return n}
let hmT=0;
function marca(){const h=$('hm');if(!h)return;h.style.opacity=1;clearTimeout(hmT);hmT=setTimeout(()=>h.style.opacity=0,90)}
// aplica dano; dx,dz = direção do empurrão
function fere(z,dmg,head,p,dx,dz,emp,quieto){const u=z.userData;if(u.dead)return;u.hit=performance.now();u.hitHead=head?1:0;u.hp-=dmg*(head?(u.type=='a'?1.3:3):1);
  if(p){if(typeof fxImpact=='function')fxImpact(p,v3.set(-dx,.25,-dz).normalize(),'carne');else splat(p,head?10:5);if(!quieto)som(head?'cabeca':'bate-carne',{pos:p,v:.75,r:10})}
  const kb=(u.type=='t'||u.type=='a'||u.type=='b'?.1:.3)*(emp==null?1:emp);if(kb&&!blocked(z.position.x+dx*kb,z.position.z+dz*kb,.5)){z.position.x+=dx*kb;z.position.z+=dz*kb}
  marca();
  if(u.hp<=0&&!u.dead){u.dead=1;u.td=0;kills++;score+=(head?150:100)*({t:3,b:2,s:2,k:2,a:3}[u.type]||1);if(u.type=='b')boom(z.position);
    if(typeof fxPool!='function'&&typeof plG!='undefined'){const pl=new THREE.Mesh(plG,plM);pl.rotation.x=-PI2;pl.position.set(z.position.x,z.position.y+.05,z.position.z);pl.scale.setScalar(.2);S.add(pl);pools.push({m:pl,t:0})}
    dropLoot(z.position);ui()}}
const dir=new V3(),fim=new V3(),mz=new V3(),mira=new V3();
function direcao(sp){dir.set(0,0,-1).applyQuaternion(cam.quaternion);if(sp){const a=Math.random()*6.283,r=sp*Math.sqrt(Math.random())*1.3;v1.set(Math.cos(a)*r,Math.sin(a)*r,0).applyQuaternion(cam.quaternion);dir.add(v1).normalize()}return dir}
const queda=(pf,d)=>d<=pf.al[0]?1:Math.max(pf.mn,1-(1-pf.mn)*(d-pf.al[0])/(pf.al[1]-pf.al[0]));
// um projétil instantâneo. sp dispersão, dmg dano, tr desenha traçante, perf quantos zumbis atravessa
function raio(sp,dmg,tr,q){const w=cw,pf=perf(w);direcao(sp);const h=parede(cam.position,dir,pf.ar,H0),n=zumbis(cam.position,dir,h.t),atr=q||(w.cls=='sniper'?3:1),l=Math.hypot(dir.x,dir.z)||1;let d=dmg,i=0;
  for(;i<n&&i<atr;i++){const k=zh[i];fere(k.z,d*queda(pf,k.t),k.head,k.p,dir.x/l,dir.z/l,w.pel?.35:1,i>0||w.pel);d*=.65}
  const parou=n>=atr&&n>0;if(parou)fim.copy(zh[atr-1].p);else{fim.copy(cam.position).addScaledVector(dir,Math.min(h.t,pf.ar));if(h.t<pf.ar)impacto(h.p,h.n,h.sup,!w.pel||Math.random()<.3)}
  if(tr){w.pt.muzzle.getWorldPosition(mz);tracante(mz,fim,w.cls=='sniper'?.02:.011)}return n}
// ---------------------------------------------------------------- PROJÉTEIS
const proj=[];let projI=0,grG;
function montaProj(){const p=[[0,-.035],[.018,-.035],[.02,-.03],[.02,0],[.019,.012],[.013,.03],[.004,.038],[0,.038]].map(a=>new THREE.Vector2(a[0],a[1]));grG=new THREE.LatheGeometry(p,12);grG.rotateX(-PI2);grG=new THREE.Mesh(grG,new THREE.MeshStandardMaterial({color:col(0x5c6b3a),metalness:.5,roughness:.4}));
  for(let i=0;i<14;i++)proj.push({m:null,k:0,v:new V3(),p:new V3(),t:0,on:0,w:null,ar:0,rec:0})}
function haste(w){const g=new THREE.Group(),a=w.pt.mag;if(a&&a.children.length){const c=a.clone(true);c.position.set(0,0,0);c.rotation.set(0,0,0);c.visible=true;const q=w._ok.qx.mag,o=w._ok.pos.mag;c.position.set(o.x-q.c.x,o.y-q.c.y,o.z-q.a.z);c.scale.setScalar(1);const e=w.vm.getWorldScale(v1);g.add(c);g.scale.copy(e)}else{const m=new THREE.Mesh(C(.004,.004,.42,6),M(0x8a8f94));m.rotation.x=PI2;m.position.z=.21;g.add(m)}return g}
function lanca(w,sp){let q=null;const k=w.cls=='besta'?1:2;for(let i=0;i<proj.length;i++){projI=(projI+1)%proj.length;const c=proj[projI];if(!c.on){q=c;break}}q=q||proj[projI=(projI+1)%proj.length];if(q.k!=k||q.w!=w||!q.m){if(q.m&&q.m.parent)q.m.parent.remove(q.m);q.m=k==1?haste(w):grG.clone();q.k=k;q.w=w}if(q.m.parent)q.m.parent.remove(q.m);S.add(q.m);q.m.visible=true;
  direcao(sp);const h=parede(cam.position,dir,120,H0),n=zumbis(cam.position,dir,h.t);mira.copy(cam.position).addScaledVector(dir,n?zh[0].t:Math.max(6,h.t));
  // nasce no cano, mas mira no ponto do centro da tela; se o cano estiver dentro de algo, nasce na câmera
  w.pt.muzzle.getWorldPosition(q.p);v2.subVectors(q.p,cam.position);const L=v2.length();v2.divideScalar(L);if(parede(cam.position,v2,L+.05,H0).t<L)q.p.copy(cam.position);q.v.subVectors(mira,q.p).normalize().multiplyScalar(w.vel||(k==1?62:32));const g=k==1?5:9.8,tq=mira.distanceTo(q.p)/(w.vel||40);if(k==1)q.v.y+=Math.min(1.2,g*tq*.5);else q.v.y+=1.2;q.t=0;q.ar=0;q.on=1;q.rec=0;return q}
function explode(p,raioE,dmg){if(typeof fxExplosion=='function')fxExplosion(p,raioE);else{for(let i=0;i<26;i++){const a=Math.random()*6.28,s=rnd(1,7);puff(p.x,p.y+.3,p.z,Math.cos(a)*s,rnd(1,7),Math.sin(a)*s,rnd(.25,.6),.5,rnd(1.4,3),1,3.2,1.5,.45,1,1,3)}for(let i=0;i<24;i++){const a=Math.random()*6.28,s=rnd(.5,3.5);puff(p.x,p.y+.3,p.z,Math.cos(a)*s,rnd(.6,3),Math.sin(a)*s,rnd(1.2,2.8),.8,rnd(2.4,4.5),.55,.12,.11,.1,0,-.25,1.6)}}
  som('explosao',{pos:p,v:1.5,r:26,e:.7});const dj=p.distanceTo(cam.position);treme=Math.min(1,treme+(typeof fxShake=='number'?.7:1.6)/(1+dj*.22));
  for(const z of Z){const u=z.userData;if(u.dead)continue;const dx=z.position.x-p.x,dy=z.position.y+1-p.y,dz=z.position.z-p.z,d=Math.max(0,Math.hypot(dx,dy,dz)-.5);if(d>=raioE)continue;const l=Math.hypot(dx,dz)||1;fere(z,dmg*(d<raioE*.3?1:Math.max(.15,1-(d-raioE*.3)/(raioE*.7))),0,null,dx/l,dz/l,3.2*(1-d/raioE))}
  const dp=Math.hypot(P.position.x-p.x,P.position.y+py+1-p.y,P.position.z-p.z);if(dp<raioE*.85&&playing)hurt(Math.round(45*(1-dp/(raioE*.85))))}
function projUpd(dt){for(const q of proj){if(!q.on)continue;q.t+=dt;if(q.on==2){if(q.k==1&&q.rec&&q.t>.6&&q.m.parent===S&&Math.hypot(q.m.position.x-P.position.x,q.m.position.z-P.position.z)<1.1&&Math.abs(q.m.position.y-cam.position.y)<2.2){q.on=0;S.remove(q.m);q.w.res++;som('be-poe',{v:.3});ui()}else if(q.t>45||!q.m.parent){q.on=0;q.m.parent&&q.m.parent.remove(q.m)}continue}
    q.v.y-=(q.k==1?5:9.8)*dt;const V=q.v.length(),L=V*dt;v1.copy(q.v).divideScalar(V);dir.copy(v1);const h=parede(q.p,dir,L,H0),n=zumbis(q.p,dir,h.t,.1);
    if(n){const k=zh[0],l=Math.hypot(dir.x,dir.z)||1;if(q.k==1){fere(k.z,q.w.dmg,k.head,k.p,dir.x/l,dir.z/l,1.6);q.m.position.copy(k.p).addScaledVector(dir,.16);q.m.quaternion.setFromUnitVectors(v2.set(0,0,-1),dir);k.z.attach(q.m);q.on=2;q.t=0;q.rec=0}else{q.on=0;S.remove(q.m);explode(k.p,q.w.raio||5,q.w.dmg)}continue}
    if(h.t<L){if(q.k==1){impacto(h.p,h.n,h.sup,1);som('bate-madeira',{pos:h.p,v:.6,t:1.3});q.m.position.copy(h.p).addScaledVector(dir,.1);q.m.quaternion.setFromUnitVectors(v2.set(0,0,-1),dir);q.on=2;q.t=0;q.rec=1}
      else if(q.ar<4){/* muito perto para armar: quica */q.v.addScaledVector(h.n,-1.5*q.v.dot(h.n)).multiplyScalar(.45);q.p.copy(h.p).addScaledVector(h.n,.05);q.ar+=1.6;som('bate-metal',{pos:h.p,v:.4,t:.8})}
      else{q.on=0;S.remove(q.m);v2.copy(h.p).addScaledVector(h.n,.15);explode(v2.clone(),q.w.raio||5,q.w.dmg)}continue}
    q.p.addScaledVector(dir,L);q.ar+=L;q.m.position.copy(q.p);q.m.quaternion.setFromUnitVectors(v2.set(0,0,-1),dir);if(q.k==2){q.m.rotateZ(q.t*14);if(Math.random()<dt*40)puff(q.p.x,q.p.y,q.p.z,0,.2,0,.6,.05,.3,.3,.7,.7,.7)}if(q.t>8){if(q.k==2)explode(q.p.clone(),q.w.raio||5,q.w.dmg);q.on=0;S.remove(q.m)}}}
// ---------------------------------------------------------------- LINHA DO TEMPO: canais com quadros-chave e eventos
// canais: px py pz rx ry rz arma · hx hy hz hr mão esquerda · Hx Hy Hz mão direita · mx my mz mr carregador · mo carregador oculto · ob objeto na mão
//         sl slide/peça móvel · bo br ferrolho (recuo, giro) · pu bomba · cx tambor aberto · cr giro do tambor · ba cano aberto · ta tampa · st corda
const CAN='px py pz rx ry rz hx hy hz hr Hx Hy Hz Hr mx my mz mr mo ob sl bo br pu cx cr ba ta st'.split(' '),DEG={mo:1,ob:1},POS={},MIS={};for(const c of CAN)POS[c]=MIS[c]=0;
function Linha(w){const r=garante(w),o={},T={w,dur:0,c:[],e:[],i:0,inter:0,vazia:0,
  k(c,...a){let q=o[c];if(!q){o[c]=q={c,k:DEG[c]?[]:[0,0]};T.c.push(q)}for(const v of a)q.k.push(v);return T},
  pose(t,p){for(const c in p)T.k(c,t,p[c]);return T},
  // mão esquerda / direita num ponto da arma (V3) ou null = repouso
  mao(t,p,g){const m=r.maoL;if(!m)return T;T.k('hx',t,p?p.x-m.x:0).k('hy',t,p?p.y-m.y:0).k('hz',t,p?p.z-m.z:0);T.k('hr',t,g||0);return T},
  // g gira o antebraço para baixo, para não cobrir a arma
  dir(t,p,g){const m=r.maoR;if(!m)return T;return T.k('Hx',t,p?p.x-m.x:0).k('Hy',t,p?p.y-m.y:0).k('Hz',t,p?p.z-m.z:0).k('Hr',t,p?(g==null?-.45:g):0)},
  ev(t,f){T.e.push([t,f]);return T},
  som(t,n,p){const at=t-pico(n)/((p&&p.t)||1);T.e.push([Math.max(0,at),()=>som(n,p),1]);return T},
  fim(d){T.dur=d;T.e.sort((a,b)=>a[0]-b[0]);return T}};return T}
function amostra(T,t){for(const q of T.c){const k=q.k,n=k.length;let v;if(DEG[q.c]){v=0;for(let i=0;i<n;i+=2)if(t>=k[i])v=k[i+1]}else if(t>=k[n-2])v=k[n-1];else{let i=0;while(i<n-2&&k[i+2]<=t)i+=2;const d=k[i+2]-k[i];v=d<=0?k[i+3]:k[i+1]+(k[i+3]-k[i+1])*sv(lim((t-k[i])/d,0,1))}if(DEG[q.c])POS[q.c]=v;else POS[q.c]+=v}}
// ---------------------------------------------------------------- MUNIÇÃO: o total (arma + reserva) nunca muda na recarga
function tiraPente(w,camara){const f=camara&&ammo>0?1:0;w.res+=ammo-f;ammo=f;w._sp=1;ui()}
function poeMun(w,n){const t=Math.min(n==null?w.mag:n,w.mag-ammo,w.res);ammo+=t;w.res-=t;w._sp=0;ui();return t}
const V=(x,y,z)=>new V3(x,y,z);
let maoOb={},car0=null;// objetos que a mão esquerda carrega: 1 cartucho 2 granada 3 carregador rápido 4 dois cartuchos
function montaMao(){const sg=W.find(w=>w.cls=='escopeta'&&w.pt.shell);const g=new THREE.Group(),car=(x,y,z)=>{const m=new THREE.Mesh(carM.geometry,carM.material);m.scale.set(.0098,.062,.0098);m.rotation.x=-PI2;m.position.set(x,y,z);return m},lt=capM.material;const o={};
  if(sg)car0=()=>{const h=garante(sg),c=sg.pt.shell.clone(true),q=h.qx.shell.c,r=h.pos.shell,k=new THREE.Group();c.visible=true;c.position.set(r.x-q.x,r.y-q.y,r.z-q.z);k.add(c);return k};const car2=(x,y,z)=>{if(!car0)return car(x,y,z);const k=car0();k.position.set(x,y,z);return k};
  o[1]=car2(0,.045,-.05);o[2]=grG.clone();o[2].position.set(0,.05,-.045);o[3]=new THREE.Group();{const b=new THREE.Mesh(C(.02,.02,.014,14),new THREE.MeshStandardMaterial({color:col(0x17181a),metalness:.4,roughness:.5}));b.rotation.x=PI2;o[3].add(b);for(let i=0;i<6;i++){const a=i*1.0472,m=new THREE.Mesh(capM.geometry,lt);m.scale.set(.0056,.034,.0056);m.rotation.x=-PI2;m.position.set(Math.cos(a)*.0125,Math.sin(a)*.0125,-.022);o[3].add(m)}o[3].position.set(0,.045,-.055)}
  o[4]=new THREE.Group();o[4].add(car2(-.0125,.045,-.05),car2(.0125,.045,-.05));o[5]=new THREE.Group();o[5].position.set(0,.02,-.1);
  for(const k in o){o[k].visible=false;g.add(o[k])}maoOb={g,o}}
// ---------------------------------------------------------------- RECARGAS
// ponto p depois de girar a em torno do pivô o (eixo x ou z)
const girX=(p,o,a)=>{const y=p.y-o.y,z=p.z-o.z,c=Math.cos(a),s=Math.sin(a);return V(p.x,o.y+y*c-z*s,o.z+y*s+z*c)},girZ=(p,o,a)=>{const x=p.x-o.x,y=p.y-o.y,c=Math.cos(a),s=Math.sin(a);return V(o.x+x*c-y*s,o.y+x*s+y*c,p.z)};
const ANG={guin:1.45,tampa:1.15,ferr:1.1};
const angCano=w=>w.cls=='lancador'?.4:.62;
// pontos da arma: M pega do carregador, B bolso, F puxador do ferrolho
function pontos(w){const q=w._ok.qx,p={},m=q.mag,b=q.bolt||q.slide;p.B=V(-.13,-.33,.04);p.M=m?V(m.c.x-.012,m.a.y+(m.b.y-m.a.y)*.22,m.c.z+.005):V(-.02,-.1,-.06);p.F=b?V(b.c.x,b.b.y+.01,b.b.z-.01):V(0,.06,.02);return p}
function rPente(w,vazia,resume){const T=Linha(w),pf=perf(w),u=w._ok.rl,p=pontos(w),pre=pf.pre,pist=w.cls=='pistola',lon=!pist,a=lon?1:.75;let t=0;
  const incl={px:-.05*a,py:pist?.05:.045,pz:pist?-.05:.03,rx:pist?.22:.2,ry:lon?.1:.05,rz:lon?-.42:-.3};
  T.pose(.16*u,incl);T.som(.05*u,'pano',{v:.16});
  if(!resume){T.mao(0,null).mao(.16*u,p.M,.2).som(.2*u,pre+'-tira',{v:.5}).ev(.2*u,()=>tiraPente(w,1));
    T.pose(.2*u,{...incl,rx:incl.rx+.03});
    T.k('my',.2*u,0,.29*u,-.13).k('mz',.2*u,0,.29*u,lon?.035:.012).k('mr',.2*u,0,.29*u,lon?.25:.05);T.mao(.29*u,V(p.M.x,p.M.y-.13,p.M.z+.03),.2);
    T.k('mo',0,0,.29*u,1).ev(.29*u,()=>larga(w,w.pt.mag,'_sm'));T.mao(.36*u,p.B,.5);t=.36*u}
  else{T.k('mo',0,1);T.mao(0,null).mao(.2*u,p.B,.5);t=.2*u}
  // pente novo sobe do bolso junto com a mão
  const o=p.B.clone().sub(p.M);T.k('mx',t,o.x,t+.2*u,-.02,t+.26*u,0,t+.31*u,0).k('my',t,o.y,t+.2*u,-.15,t+.26*u,-.06,t+.31*u,0).k('mz',t,o.z,t+.2*u,.04,t+.26*u,.012,t+.31*u,0).k('mr',t,.5,t+.2*u,.28,t+.26*u,.06,t+.31*u,0);
  T.k('mo',t+.01,0);T.mao(t+.2*u,V(p.M.x-.02,p.M.y-.15,p.M.z+.04),.3).mao(t+.26*u,V(p.M.x,p.M.y-.06,p.M.z+.012),.2).mao(t+.31*u,p.M,.2);
  const ti=t+.31*u;T.som(ti,pre+'-poe',{v:.6});T.ev(ti,()=>{poeMun(w);tranco(.012,.05)});
  // batida no fundo
  T.pose(ti-.02*u,{...incl,py:incl.py-.004});T.mao(ti+.05*u,V(p.M.x,p.M.y-.05,p.M.z),.2).mao(ti+.09*u,p.M,.2).ev(ti+.09*u,()=>{tranco(.01,.035);som('bate-madeira',{v:.12,t:1.7})});T.pose(ti+.09*u,{...incl,py:incl.py+.012,rx:incl.rx+.03});
  let f=ti+.13*u;
  if(vazia){const s=w._ok.qx.bolt?'bo':'sl';
    if(pist){/* slide preso atrás: solta com o polegar */T.pose(f+.08*u,{px:-.03,py:.03,pz:-.03,rx:.14,ry:.12,rz:-.16}).mao(f+.1*u,null).k('sl',0,1,f+.13*u,1,f+.155*u,0).som(f+.15*u,'pi-solta',{v:.65}).ev(f+.155*u,()=>tranco(-.012,-.03));f+=.17*u}
    else if(pre=='fz'){/* batida no retém do ferrolho com a mão esquerda */const R=V(-.045,p.F.y-.035,p.F.z-.1);T.pose(f+.1*u,{px:-.04,py:.045,pz:.02,rx:.16,ry:.12,rz:-.3}).mao(f+.1*u,V(R.x-.05,R.y,R.z),.3).mao(f+.15*u,R,.3).mao(f+.2*u,V(R.x-.03,R.y,R.z),.3).k('bo',0,0).som(f+.15*u,'fz-solta',{v:.75}).ev(f+.15*u,()=>{tranco(-.012,.02);mo.vr-=.9});f+=.2*u}
    else{const c=pf.c,esq=p.F.x<-.012,X=q=>esq?T.mao(...q):T.dir(q[0],q[1]),Fx=V(p.F.x+(esq?-.01:.012),p.F.y-.005,p.F.z),inc2={px:-.035,py:.04,pz:.03,rx:.12,ry:.08,rz:esq?-.22:.3};if(!esq)T.mao(f+.12*u,null).dir(f,null);T.pose(f+.1*u,inc2);X([f+.12*u,Fx,-.2]);X([f+.2*u,V(Fx.x,Fx.y,Fx.z+c),-.2]);X([f+.26*u,V(Fx.x+(esq?-.03:.03),Fx.y,Fx.z+c+.03),-.2]);
      T.k(s,f+.12*u,0,f+.2*u,1,f+.215*u,1,f+.24*u,0);T.som(f+.237*u,pre+'-ferrolho',{v:.6});T.ev(f+.24*u,()=>tranco(-.01,.03));T.pose(f+.21*u,{...inc2,pz:.045,rx:.15});f+=.3*u;if(!esq)T.dir(f+.1*u,null)}}
  const d=f+.17*u;T.mao(d-.03*u,null);T.pose(d,{px:0,py:0,pz:0,rx:0,ry:0,rz:0});return T.fim(d)}
function rTambor(w,vazia,resume){const T=Linha(w),u=w._ok.rl*(vazia?1:.88),q=w._ok.qx.cyl,c=q?q.c:V(0,.01,-.06),p=pontos(w),gasto=w.mag-ammo,ab=w._ok.pos.crane?girZ(c,w._ok.pos.crane,ANG.guin):V(c.x-.038,c.y-.017,c.z),C0=V(ab.x-.03,ab.y-.02,ab.z);let t=0;
  T.pose(.12*u,{px:-.05,py:.03,pz:-.05,rx:.12,ry:.12,rz:-.3}).som(.05*u,'pano',{v:.14});
  T.mao(.1*u,V(c.x-.035,c.y-.02,c.z),.2).k('cx',.12*u,0,.19*u,1).mao(.19*u,C0,.3).som(.15*u,'tb-abre',{v:.75});
  if(!resume){T.pose(.3*u,{px:-.06,py:.05,pz:-.07,rx:.85,ry:.1,rz:-.25}).mao(.3*u,V(ab.x-.01,ab.y-.005,q?q.a.z-.075:c.z-.08),.4).mao(.34*u,V(ab.x-.01,ab.y-.005,q?q.a.z-.045:c.z-.05),.4).som(.34*u,'tb-ejeta',{v:.8});
    T.ev(.34*u,()=>{w.pt.cyl?w.pt.cyl.getWorldPosition(mz):w.pt.eject.getWorldPosition(mz);const n=Math.max(1,gasto);for(let i=0;i<Math.min(6,n);i++){v2.set(rnd(-.4,0),-.4,rnd(-.2,.2));ejeta(mz,v2.applyQuaternion(cam.quaternion),perf(w).cap[0],perf(w).cap[1],0,.5)}tiraPente(w,0);tranco(.006,.05)});t=.36*u}else t=.2*u;
  T.pose(t+.1*u,{px:-.05,py:.03,pz:-.08,rx:-.1,ry:.14,rz:-.35}).mao(t+.1*u,p.B,.5).k('ob',0,0,t+.1*u,3);
  const m=V(ab.x-.004,ab.y-.035,(q?q.b.z:c.z+.03)+.12),n=V(ab.x,ab.y-.03,(q?q.b.z:c.z+.03)+.075);T.mao(t+.24*u,m,.3).mao(t+.3*u,n,.3).som(t+.3*u,'tb-poe',{v:.9}).ev(t+.3*u,()=>poeMun(w)).k('ob',t+.34*u,0);
  T.mao(t+.36*u,V(n.x,n.y+.01,n.z+.04),.3).mao(t+.42*u,C0,.3).k('cx',t+.42*u,1,t+.47*u,0).mao(t+.47*u,V(c.x-.035,c.y-.02,c.z),.2).k('cr',t+.44*u,0,t+.62*u,6.283).som(t+.465*u,'tb-fecha',{v:.8}).ev(t+.465*u,()=>tranco(-.004,.05));
  T.pose(t+.38*u,{px:-.05,py:.03,pz:-.06,rx:0,ry:.12,rz:-.3}).pose(t+.48*u,{px:-.03,py:.025,pz:-.03,rx:.08,ry:.05,rz:-.1});const d=t+.64*u;T.mao(d-.03*u,null).pose(d,{px:0,py:0,pz:0,rx:0,ry:0,rz:0});return T.fim(d)}
// cartucho a cartucho (escopeta) e granada a granada (lançador): cada um conta sozinho e o tiro interrompe
function rUmAUm(w,vazia){const T=Linha(w),lg=w.cls=='lancador',n=Math.min(w.mag-ammo,w.res),e=lg?.5:.3,ts=Math.max(lg?.5:.44,(w._ok.rl-.5)/w.mag),p=pontos(w),q=w._ok.qx.cyl;T.inter=1;T.vazia=vazia;const c=q?q.c:V(0,0,0),boca=lg?V(c.x-.055,c.y+.01,(q?q.b.z:c.z)+.05):w._ok.qx.carrier?V(0,w._ok.qx.carrier.a.y-.035,w._ok.qx.carrier.c.z+.05):V(-.004,-.075,(w._ok.pos.eject?w._ok.pos.eject.z:-.03)+.02);
  const po=lg?{px:-.06,py:.05,pz:.05,rx:-.12,ry:.2,rz:-.32}:{px:-.045,py:.05,pz:-.01,rx:.2,ry:.12,rz:-.5};T.pose(e,po).som(.06,'pano',{v:.16});
  if(lg){T.mao(e*.5,V(c.x-.06,c.y,c.z),.2).k('cx',e*.5,0,e*.85,1).mao(e*.85,V(c.x-.09,c.y-.02,c.z),.2).som(e*.7,'tb-abre',{v:.9,t:.75});const g=w.mag-ammo;T.ev(e*.9,()=>{w.pt.cyl?w.pt.cyl.getWorldPosition(mz):w.pt.eject.getWorldPosition(mz);for(let i=0;i<g;i++){v2.set(rnd(-.6,0),-.3,.5);ejeta(mz,v2.applyQuaternion(cam.quaternion),.046,.02,0,.6)}})}
  T.mao(e,p.B,.5);
  for(let i=0;i<n;i++){const a=e+i*ts,f=a+ts*.62;T.k('ob',a,lg?2:1);T.mao(a,p.B,.5).mao(a+ts*.4,V(boca.x-.01,boca.y-.03,boca.z+.05),.25).mao(a+ts*.5,V(boca.x,boca.y-.004,boca.z+.03),.2).mao(f,V(boca.x,boca.y+.008,boca.z-.03),.2).k('ob',f+.02,0);
    T.som(f,lg?'be-poe':'es-cartucho',{v:.6,t:lg?.8:1}).ev(f,()=>{poeMun(w,1);tranco(.006,.02)});if(lg)T.k('cr',f+.03,i*1.0472,Math.min(f+.03+ts*.3,a+ts),(i+1)*1.0472);
    T.pose(f-.05,po).pose(f+.02,{...po,py:po.py+.008,rx:po.rx+.02});if(i<n-1)T.mao(a+ts,p.B,.5)}
  let d=e+n*ts;
  if(lg){T.mao(d,V(c.x-.09,c.y-.02,c.z),.2).k('cx',d,1,d+.14,0).mao(d+.14,V(c.x-.04,c.y,c.z),.2).som(d+.13,'tb-fecha',{v:.9,t:.75}).ev(d+.13,()=>tranco(-.004,.04)).pose(d+.05,po);d+=.42}
  else{T.pose(d,{px:-.02,py:.02,pz:.02,rx:.08,ry:.04,rz:-.15});T.mao(d,null);if(vazia){bomba(T,d+.05,0);d+=.5}d+=.16}
  T.mao(d,null).pose(d,{px:0,py:0,pz:0,rx:0,ry:0,rz:0});return T.fim(d)}
// cano basculante (cano duplo e lança-granadas): abre, ejeta, põe na culatra e fecha com um tranco
function rCano(w,vazia,resume){const T=Linha(w),lg=w.cls=='lancador',u=w._ok.rl*(vazia?1:.9),gasto=w.mag-ammo,p=pontos(w),h=w._ok.pos.barrel,q=w._ok.qx.barrel,s1=w._ok.qx.shell1,n=Math.min(w.mag,w.res+ammo),
  cu=girX(V(0,s1?s1.c.y:(w.mzy||.05),s1?s1.b.z:q.b.z),h,-angCano(w)),ds=Math.sin(angCano(w)),dc=Math.cos(angCano(w)),em=d=>V(cu.x-.004-d*(lg?.5:.1),cu.y+ds*d*(lg?.3:1)-.045,cu.z+dc*d+.045),pz0=lg?-.03:-.05,py0=lg?-.01:.02,R=lg?{a:'tb-abre',f:'tb-fecha',c:'be-poe',t:.75}:{a:'es-abre',f:'es-fecha',c:'es-cartucho',t:1};
  T.pose(.14*u,{px:-.04,py:py0*.6,pz:pz0*.6,rx:.08,ry:.12,rz:-.2}).som(.04*u,'pano',{v:.14}).k('ba',.12*u,0,.24*u,1).som(.17*u,R.a,{v:.8,t:R.t}).pose(.26*u,{px:-.06,py:py0,pz:pz0,rx:lg?.05:.2,ry:.2,rz:-.24});
  if(!resume)T.k('mo',0,0,.28*u,1).ev(.28*u,()=>{const g=gasto||w.mag,c=perf(w).cap;for(let i=0;i<g;i++){v1.set(lg?0:(i?-.015:.015),cu.y+.02,cu.z+.03);w.vm.localToWorld(mz.copy(v1));v2.set(rnd(-.2,.2),.45,1);ejeta(mz,v2.applyQuaternion(cam.quaternion),c[0],c[1],lg?0:1,1.4)}tiraPente(w,0)});else T.k('mo',0,1);
  T.mao(.26*u,null).mao(.38*u,p.B,.5).k('ob',0,0,.38*u,lg?2:n>1?4:1).mao(.54*u,em(.09),.1).mao(.62*u,em(.0),.1).k('ob',.63*u,0).k('mo',.62*u,0).som(.62*u,R.c,{v:.7,t:lg?.85:1}).ev(.62*u,()=>{poeMun(w);tranco(.004,.02)});
  T.mao(.76*u,null).k('ba',.76*u,1,.83*u,0).som(.83*u,R.f,{v:.8,t:R.t}).ev(.83*u,()=>tranco(.014,-.06)).pose(.76*u,{px:-.05,py:py0,pz:pz0,rx:lg?.05:.18,ry:.16,rz:-.2}).pose(.84*u,{px:-.03,py:.02,pz:.02,rx:.1,ry:.05,rz:-.06}).pose(u,{px:0,py:0,pz:0,rx:0,ry:0,rz:0});return T.fim(u)}
// ferrolho: sobe, puxa (ejeta) e, no ciclo completo, empurra e desce
function ferrolho(T,a,k,ej,soAbre){const w=T.w,b=w._ok.qx.bolt,c=perf(w).c,F=b?V(b.b.x-.006,b.a.y+.006,b.b.z-.012):pontos(w).F,U=girZ(F,w._ok.pos.bolt,ANG.ferr);
  T.dir(a,null).dir(a+.14*k,V(F.x,F.y-.01,F.z)).dir(a+.22*k,U).dir(a+.34*k,V(U.x,U.y,U.z+c)).k('br',a+.14*k,0,a+.22*k,1).k('bo',a+.23*k,0,a+.34*k,1).som(a+.2*k,'sn-sobe',{v:.6}).som(a+.33*k,'sn-puxa',{v:.65});if(ej)T.ev(a+.33*k,()=>solta(w,1));if(!soAbre)ferrolhoFecha(T,a+.34*k);return T}
function rFerrolho(w,vazia,resume){const u=w._ok.rl,T=Linha(w),p=pontos(w),inc={px:-.045,py:.045,pz:0,rx:.15,ry:.1,rz:-.34};let t=0;
  if(vazia){ferrolho(T,.02,.9,0,1);t=.42}
  T.pose(t+.12*u,inc).som(t+.03,'pano',{v:.14});
  if(!resume){T.mao(t,null).mao(t+.15*u,p.M,.2).som(t+.18*u,'sn-tira',{v:.7}).ev(t+.18*u,()=>tiraPente(w,1)).k('my',t+.18*u,0,t+.26*u,-.12).k('mr',t+.18*u,0,t+.26*u,.15).k('mo',0,0,t+.26*u,1).mao(t+.26*u,V(p.M.x,p.M.y-.12,p.M.z),.2).ev(t+.26*u,()=>larga(w,w.pt.mag,'_sm')).mao(t+.36*u,p.B,.5);t+=.36*u}
  else{T.k('mo',0,1).mao(t,null).mao(t+.18*u,p.B,.5);t+=.18*u}
  const o=p.B.clone().sub(p.M);T.k('mo',t+.01,0).k('mx',t,o.x,t+.2*u,0).k('my',t,o.y,t+.2*u,-.12,t+.29*u,0).k('mz',t,o.z,t+.2*u,.02,t+.29*u,0).k('mr',t,.4,t+.2*u,.15,t+.29*u,0).mao(t+.2*u,V(p.M.x,p.M.y-.12,p.M.z+.02),.2).mao(t+.29*u,p.M,.2).som(t+.29*u,'sn-poe',{v:.8}).ev(t+.29*u,()=>{poeMun(w);tranco(.012,.03)});
  T.pose(t+.27*u,inc).pose(t+.31*u,{...inc,py:inc.py+.012});t+=.32*u;T.mao(t+.12*u,null);
  if(vazia){T.pose(t+.1*u,{px:-.02,py:.02,pz:.02,rx:.05,ry:.02,rz:-.08});ferrolhoFecha(T,t);t+=.45}
  const d=t+.18*u;T.pose(d,{px:0,py:0,pz:0,rx:0,ry:0,rz:0});return T.fim(d)}
function ferrolhoFecha(T,a){const w=T.w,b=w._ok.qx.bolt,c=perf(w).c,F=b?V(b.b.x-.006,b.a.y+.006,b.b.z-.012):pontos(w).F,U=girZ(F,w._ok.pos.bolt,ANG.ferr);T.k('bo',a+.04,1,a+.17,0).k('br',a+.19,1,a+.27,0).dir(a+.04,V(U.x,U.y,U.z+c)).dir(a+.17,U).dir(a+.27,V(F.x,F.y-.01,F.z)).dir(a+.45,null).som(a+.16,'sn-empurra',{v:.6}).som(a+.27,'sn-desce',{v:.6})}
function rFita(w,vazia,resume){const T=Linha(w),u=w._ok.rl,p=pontos(w),s=w._ok.qx.cover||w._ok.qx.slide,cv=w._ok.pos.cover,tp=s?V(s.a.x-.004,s.a.y+.012,cv?s.b.z-.03:s.a.z+.05):V(-.01,.09,-.05),ta=cv?girX(tp,cv,-ANG.tampa):V(tp.x-.01,tp.y+.12,tp.z+.07),inc={px:-.06,py:.03,pz:.06,rx:.12,ry:.14,rz:-.2},fi=cv?V(-.035,cv.y+.012,cv.z+.05):V(tp.x-.03,tp.y-.03,tp.z);let t=0;
  T.pose(.09*u,inc).som(.02*u,'pano',{v:.18}).mao(.08*u,tp,-.2).k('ta',.08*u,0,.15*u,1).mao(.15*u,ta,-.3).som(.1*u,'fi-tampa',{v:.55});
  if(!resume){T.mao(.24*u,p.M,.2).som(.27*u,'fi-tira',{v:.7}).ev(.27*u,()=>tiraPente(w,0)).k('mx',.27*u,0,.33*u,-.09).k('my',.27*u,0,.33*u,-.07).k('mr',.27*u,0,.33*u,.2).mao(.33*u,V(p.M.x-.09,p.M.y-.07,p.M.z),.3).k('mo',0,0,.33*u,1).ev(.33*u,()=>larga(w,w.pt.mag,'_sm')).mao(.42*u,p.B,.5);t=.42*u}
  else{T.k('mo',0,1).mao(.28*u,p.B,.5);t=.28*u}
  const o=p.B.clone().sub(p.M);T.k('mo',t+.01,0).k('mx',t,o.x,t+.13*u,-.07,t+.18*u,0).k('my',t,o.y,t+.13*u,-.05,t+.18*u,0).k('mz',t,o.z,t+.13*u,0).k('mr',t,.3,t+.18*u,0).mao(t+.13*u,V(p.M.x-.07,p.M.y-.05,p.M.z),.2).mao(t+.18*u,p.M,.2).som(t+.18*u,'fi-poe',{v:.75}).ev(t+.18*u,()=>tranco(.01,.03));
  t+=.18*u;T.mao(t+.07*u,V(fi.x-.05,fi.y-.02,fi.z),.1).mao(t+.14*u,fi,0).som(t+.08*u,'fi-cinta',{v:.4}).mao(t+.18*u,ta,-.3).k('ta',t+.18*u,1,t+.23*u,0).mao(t+.23*u,tp,-.2).som(t+.23*u,'es-fecha',{v:.8,t:.85}).ev(t+.23*u,()=>{poeMun(w);tranco(-.012,-.03)});T.pose(t+.21*u,inc).pose(t+.24*u,{...inc,py:inc.py-.012});t+=.25*u;
  if(vazia){const F=V(.062,.035,-.13),c=perf(w).c;T.mao(t+.06*u,null).pose(t+.07*u,{px:-.03,py:.03,pz:.02,rx:.08,ry:.08,rz:.3}).dir(t,null).dir(t+.07*u,F).k('bo',t+.07*u,0,t+.12*u,1,t+.13*u,1,t+.145*u,0).dir(t+.12*u,V(F.x,F.y,F.z+c)).dir(t+.15*u,V(F.x+.02,F.y,F.z+c+.02)).dir(t+.24*u,null).som(t+.143*u,'fi-ferrolho',{v:.8}).ev(t+.145*u,()=>tranco(-.012,.03));t+=.17*u}
  const d=t+.12*u;T.mao(d-.02*u,null).pose(d,{px:0,py:0,pz:0,rx:0,ry:0,rz:0});return T.fim(d)}
function rVirote(w){const T=Linha(w),u=w._ok.rl,p=pontos(w),g=w._ok.qx.string,m=w._ok.qx.mag,c0=g?V(g.c.x-.012,g.b.y+.008,g.a.z+.02):V(0,.06,-.3),c1=g?V(c0.x,c0.y,g.b.z+.01):V(0,.06,-.12);
  T.pose(.12*u,{px:-.06,py:-.02,pz:.0,rx:-.16,ry:.2,rz:-.25}).som(.04*u,'pano',{v:.16}).mao(.14*u,c0,0).k('st',0,0,.17*u,0,.4*u,1.06,.42*u,1).mao(.17*u,c0,0).mao(.4*u,c1,0).som(.4*u,'be-arma',{v:.75}).pose(.2*u,{px:-.06,py:-.025,pz:-.015,rx:-.19,ry:.2,rz:-.25}).pose(.4*u,{px:-.06,py:-.01,pz:.03,rx:-.12,ry:.2,rz:-.25}).ev(.4*u,()=>tranco(.004,.02));
  T.k('mo',0,1);if(m){const M=V(m.c.x-.015,m.c.y+.005,m.b.z-.06),o=p.B.clone().sub(M);T.mao(.55*u,p.B,.5).k('mo',.55*u,0).k('mx',.55*u,o.x,.72*u,0).k('my',.55*u,o.y,.72*u,.045,.8*u,.012,.84*u,0).k('mz',.55*u,o.z,.72*u,-.05,.84*u,0).k('mr',.55*u,-.4,.72*u,-.12,.84*u,0).mao(.72*u,V(M.x,M.y+.045,M.z-.05),.1).mao(.8*u,V(M.x,M.y+.012,M.z-.012),.1).mao(.84*u,M,.1)}
  T.pose(.6*u,{px:-.05,py:.03,pz:.05,rx:.02,ry:.12,rz:-.2}).pose(.84*u,{px:-.04,py:.03,pz:.04,rx:.04,ry:.08,rz:-.14}).som(.84*u,'be-poe',{v:.6}).ev(.84*u,()=>poeMun(w)).mao(u*.97,null).pose(u,{px:0,py:0,pz:0,rx:0,ry:0,rz:0});return T.fim(u)}
// bomba da escopeta: a mão vai junto; ej = ejeta o cartucho
function bomba(T,a,ej){const c=perf(T.w).c;T.k('pu',a,0,a+.13,1,a+.17,1,a+.3,0).pose(a,{rx:0,rz:0,pz:0}).pose(a+.13,{rx:.05,rz:-.07,pz:.02}).pose(a+.3,{rx:-.01,rz:.02,pz:-.006}).pose(a+.42,{rx:0,rz:0,pz:0}).som(a+.12,'es-abre',{v:.65}).som(a+.29,'es-fecha',{v:.7});if(ej)T.ev(a+.12,()=>solta(T.w,1));return T}
// cápsula sai pela janela de ejeção
function solta(w,forte){const c=perf(w).cap;if(!c)return;w.pt.eject.getWorldPosition(mz);v2.set(rnd(.85,1.1),rnd(.25,.5),rnd(.05,.3)).applyQuaternion(cam.quaternion);ejeta(mz,v2,c[0],c[1],c[2]||0,forte?rnd(1.5,2):rnd(1.9,2.8))}
function montaRecarga(w){const v=ammo<=0,r=w._sp&&ammo<=1;if(w.pt.barrel)return rCano(w,v,r);switch(w.rtype){case'tambor':return w.cls=='lancador'?rUmAUm(w,v):rTambor(w,v,r);case'cartucho':return rUmAUm(w,v);case'ferrolho':return rFerrolho(w,v,r);case'fita':return rFita(w,v,r);case'virote':return rVirote(w);default:return rPente(w,v,r)}}
let RL=null,ACAO=null,acT=0,precisaBomba=0;
function anda(T,t){while(T.i<T.e.length&&T.e[T.i][0]<=t){const e=T.e[T.i++];if(!(e[2]&&t-e[0]>.25))e[1]()}}
function guardaPose(){for(const c of CAN)if(!DEG[c])MIS[c]=POS[c]}
function cancela(){if(RL){RL.w.rl=RL.w._ok.rl;guardaPose();RL=null}reloading=0;rt=0}
// ---------------------------------------------------------------- MOLAS, POSE E QUADRO
const mo={z:0,vz:0,x:0,vx:0,r:0,vr:0,y:0,vy:0};let treme=0,rp=0,ry2=0,ultP=0,ultY=0,ultTiro=0,nTiro=0,abre=0,calor=0,desdeTiro=9,balX=0,balY=0,correr=0,mirando=0,limAds=1,saque=0,ult=null,autoT=0,vaos=0,golN=0,fumT=0,secoT=0,congela=0;
function tranco(z,x){mo.vz+=z*22;mo.vx+=x*20}
function molas(dt){const n=dt>.02?4:2,h=dt/n;for(let i=0;i<n;i++){mo.vz+=(-430*mo.z-27*mo.vz)*h;mo.z+=mo.vz*h;mo.vx+=(-330*mo.x-23*mo.vx)*h;mo.x+=mo.vx*h;mo.vr+=(-300*mo.r-20*mo.vr)*h;mo.r+=mo.vr*h;mo.vy+=(-300*mo.y-22*mo.vy)*h;mo.y+=mo.vy*h}}
function recua(w){const f=perf(w),b=w.rec||.01,m=ads?.62:1,s=nTiro<1?1.15:1-Math.min(.25,nTiro*.02),v=b*m*s*(1+rnd(-.12,.12)),lado=b*m*f.pad[0]*(f.pad[1]+f.pad[2]*Math.sin(nTiro*f.pad[3]*2+.6))+b*m*rnd(-.12,.12);
  rec=Math.min(.13,rec+v*.6);const sobe=Math.min(v*.5*f.pad[0],1.45-pitch);pitch+=sobe;rp+=sobe;yaw-=lado*.6;ry2-=lado*.6;ultP=pitch;ultY=yaw;
  const k=(w.kick||.07)*(ads?.45:1);mo.vz+=k*f.tr[0]*27;mo.vx+=k*f.tr[1]*21*(ads?.35:1);mo.vr+=k*f.tr[2]*rnd(-9,9)*(ads?.4:1);mo.vy+=k*rnd(-5,5)*(ads?.3:1);treme=Math.min(1,treme+b*2.2);nTiro++;desdeTiro=0}
// disparo: clarão, luz, fumaça, som, cápsula
function dispara(w){const f=perf(w),t=w.fs==null?1:w.fs;if(f.lz&&t>0){clT=clD=rnd(.034,.052);const q=Math.random()*3|0;for(let i=0;i<3;i++)clP[i].visible=i==q;const e=rnd(.8,1.2)*(.62+t*.38)*(ads?.8:1)*({pistola:.7,smg:.62,fuzil:.8,lmg:1,escopeta:1.15,sniper:1.25,revolver:1,lancador:.75}[w.cls]||.8);cl.scale.setScalar(e);cl.rotation.z=Math.random()*6.283;fli.intensity=f.lz*1.5;fli.distance=16;fli.color.setHex(0xffa858)}
  if(f.lz){w.pt.muzzle.getWorldPosition(mz);dir.set(0,0,-1).applyQuaternion(cam.quaternion);const n=w.cls=='escopeta'||w.cls=='lancador'||w.cls=='sniper'?6:GFX?2:1;for(let i=0;i<n;i++){const s=rnd(.6,n>2?4:2.2);puff(mz.x,mz.y,mz.z,dir.x*s+rnd(-.25,.25)+vx*.5,dir.y*s+rnd(0,.4),dir.z*s+rnd(-.25,.25)+vz*.5,rnd(.35,n>2?1.1:.7),.05,rnd(.28,n>2?.85:.5),n>2?.24:.13,.62,.6,.58,0,-.35,3.2)}
    if(n>2&&GFX)for(let i=0;i<7;i++){const s=rnd(6,14);puff(mz.x,mz.y,mz.z,dir.x*s+rnd(-1.6,1.6),dir.y*s+rnd(-1,1.6),dir.z*s+rnd(-1.6,1.6),rnd(.08,.2),.03,.01,1,3,1.5,.4,1,6,2)}}
  calor=Math.min(1,calor+(w.auto?.09:.2));som(f.s,{v:{pistola:.75,smg:.62,fuzil:.72,ak:.78,lmg:.78,revolver:.95,escopeta:1,sniper:1.05,besta:.7,lancador:.9}[f.s]||.75,j:.06,e:.42})}
const SEMCAP={revolver:1,lancador:1,besta:1,corpo:1};
function atira(){const w=cw,f=perf(w);
  if(w.kind=='projetil')lanca(w,ads?w.sp*.2:w.sp);
  else{const an=mvSp*.0028+(py>.05?.02:0),b=abre*w.sp,sp=w.pel?w.sp*(ads?.62:1)*(1+abre*.25):ads?w.sp*.13+b*.4+mvSp*.0006:w.sp+Math.min(.022,an)+b,n=w.pel||1,ca=w.auto?nTiro%2==0:1;for(let i=0;i<n;i++)raio(sp,w.dmg,i<3&&ca)}
  dispara(w);recua(w);abre=Math.min(2.2,abre+f.bl);
  if(!SEMCAP[w.cls]&&!w.pt.barrel){if(w.pt.pump){ACAO=bomba(Linha(w),.2,1).fim(.66);acT=0}else if(w.rtype=='ferrolho'){ACAO=ferrolho(Linha(w),.22,.82,1);ACAO.pose(.36,{rx:.05,rz:-.1,pz:.015}).pose(.72,{rx:.03,rz:-.06,pz:.01}).pose(.98,{rx:0,rz:0,pz:0}).fim(1);acT=0}else solta(w)}}
// golpe: três movimentos alternados; o corte acerta no meio do arco
function golpeia(w){const T=Linha(w),d=Math.max(.36,w.rate*.96),g=golN++%3,z={px:0,py:0,pz:0,rx:0,ry:0,rz:0},A=[{px:.12,py:.1,pz:.06,rx:.55,ry:-.75,rz:-.5},{px:-.3,py:.05,pz:.02,rx:.35,ry:.95,rz:.95},{px:.02,py:.22,pz:.1,rx:1.35,ry:.1,rz:.1}][g],B=[{px:-.36,py:-.02,pz:-.2,rx:-.25,ry:.85,rz:.95},{px:.1,py:.02,pz:-.2,rx:-.12,ry:-.65,rz:-1.05},{px:-.16,py:-.12,pz:-.22,rx:-.75,ry:.25,rz:.2}][g];
  T.pose(d*.24,A).pose(d*.44,B).pose(d*.56,B).pose(d,z);T.som(d*.36,'golpe',{v:.5,e:.06}).ev(d*.36,()=>corta(w));treme=Math.min(1,treme+.05);ACAO=T.fim(d);acT=0}
function corta(w){const al=w.alc||2.3,fx=-Math.sin(yaw),fz=-Math.cos(yaw);let n=0;for(const z of Z){if(n>=3)break;const u=z.userData;if(u.dead)continue;const dx=z.position.x-P.position.x,dz=z.position.z-P.position.z,d=Math.hypot(dx,dz),dy=z.position.y-(P.position.y+py);if(d>al+.35*(u.sx||1)||Math.abs(dy)>1.7||(d>.6&&(dx*fx+dz*fz)/d<.55))continue;dir.set(dx,0,dz).divideScalar(d||1);v2.copy(cam.position);v2.y-=.25;if(parede(v2,dir,d,H0).t<d-.35)continue;const cab=pitch>.02&&d<al*.8&&n==0;fim.set(z.position.x-dir.x*.25,z.position.y+(cab?1.62:1.2)*(u.sc||1),z.position.z-dir.z*.25);fere(z,w.dmg*(n?.6:1),cab,fim,dir.x,dir.z,1.6,n>0);n++}
  if(n){tranco(.02,.03);treme=Math.min(1,treme+.18)}else{direcao(0);const h=parede(cam.position,dir,al,H0);if(h.t<al){impacto(h.p,h.n,h.sup,1);tranco(.03,.05);treme=Math.min(1,treme+.1)}}}
function shoot(){const w=cw;garante(w);if(cd>0||swT>.35)return false;
  if(reloading){if(RL&&RL.inter&&ammo>0){const v=RL.vazia;cancela();ui();if(v&&w.pt.pump){ACAO=bomba(Linha(w),.02,0).fim(.45);acT=0;cd=.42}else cd=.12}return false}
  if(w.kind=='corpo'){cd=w.rate;golpeia(w);return true}
  if(ammo<=0){som('seco',{v:.55,t:w.cls=='pistola'?1.1:.95});tranco(.002,.012);cd=.28;if(w.res>0)reload();return true}
  ammo--;cd=w.rate;atira();ui();if(!ammo)autoT=w.rtype=='virote'?.28:w.pt.barrel?.35:w.cls=='sniper'?1.1:w.pt.pump?.75:.42;return true}
function reload(){const w=cw;if(reloading||!playing||w.kind=='corpo'||w.rtype=='nenhum'||ammo>=w.mag||w.res<=0||swT>.5)return;if(ACAO&&(w.pt.pump||w.rtype=='ferrolho')&&acT<ACAO.dur){autoT=Math.max(.05,ACAO.dur-acT);return}garante(w);ACAO=null;RL=montaRecarga(w);w.rl=RL.dur;reloading=1;rt=0;autoT=0;ui()}
function reloadUpdate(dt){const w=cw;
  if(ult!==w){if(RL)cancela();if(ult&&ult._ok)repousa(ult);ACAO=null;ult=w;garante(w);w.rl=w._ok.rl;poePecas(w);autoT=0;nTiro=0;abre=0;calor=0;clT=0;w.pt.muzzle.add(cl);if(w.pt.handL){if(maoOb.g.parent!==w.pt.handL){w.pt.handL.add(maoOb.g);maoOb.g.position.copy(w._ok.pos.handL.lengthSq()>1e-5?v1.set(0,0,0):w._ok.maoL)}}som('pano',{v:.22});if(w.cls!='corpo')som(perf(w).pre=='sn'?'sn-desce':'pi-solta',{v:.16,at:.16,t:.9})}
  if(w._sp&&ammo>1)w._sp=0;
  if(RL&&!reloading)cancela();
  if(reloading&&!RL){garante(w);RL=montaRecarga(w);w.rl=RL.dur}
  if(RL){if(!congela)rt+=dt;const T=RL;anda(T,rt);if(RL===T&&rt>=T.dur){RL=null;reloading=0;rt=0;w.rl=w._ok.rl;ui()}}
  else if(!congela&&w.kind!='corpo'&&(ammo<=0||w._sp)&&w.res>0&&swT<=0){if(autoT>0)autoT-=dt;if(autoT<=0)reload()}
  if(ACAO){if(!congela)acT+=dt;anda(ACAO,acT);if(acT>=ACAO.dur)ACAO=null}}
// peças de volta ao repouso (ao guardar a arma)
function repousa(w){const p=w.pt,r=w._ok;for(const k in r.pos){p[k].position.copy(r.pos[k]);p[k].rotation.copy(r.rot[k])}if(p.mag)p.mag.visible=true}
function poePecas(w){const p=w.pt,r=w._ok,q=r.pos,g=r.rot,f=perf(w),c=f.c;let o;
  // ciclo automático logo depois do tiro (só as peças que andam sozinhas); trava = slide preso atrás sem munição
  const s=desdeTiro,cic=!f.cf?0:s<.022?s/.022:Math.max(0,1-(s-.022)/.055),trava=w.cls=='pistola'&&ammo<=0?1:0,carregado=RL?!POS.mo:!w._sp;
  if(o=p.mag){o.position.set(q.mag.x+POS.mx,q.mag.y+POS.my,q.mag.z+POS.mz);o.rotation.x=g.mag.x+POS.mr;o.visible=w.rtype=='virote'?(RL?!POS.mo:ammo>0):carregado}
  if(o=p.slide)o.position.z=q.slide.z+c*Math.max(POS.sl,cic,trava);
  if(o=p.bolt){if(w.rtype=='ferrolho'){o.position.z=q.bolt.z+c*POS.bo;o.rotation.z=g.bolt.z+POS.br*ANG.ferr}else o.position.z=q.bolt.z+c*Math.max(POS.bo,cic)}
  if(o=p.pump)o.position.z=q.pump.z+c*POS.pu;
  if(o=p.crane)o.rotation.z=g.crane.z+ANG.guin*POS.cx;
  if(o=p.cyl)o.rotation.z=g.cyl.z+POS.cr+(RL?0:(w.mag-ammo)*1.0472-1.0472*(s<.09&&ammo<w.mag?1-s/.09:0));
  if(o=p.barrel)o.rotation.x=g.barrel.x-POS.ba*angCano(w);
  if(o=p.ejector)o.position.z=q.ejector.z+.018*POS.ba;
  if(o=p.release)o.rotation.y=g.release.y+.4*(POS.ba>0&&POS.ba<1?1:0);
  if(o=p.shell1)o.visible=carregado;if(o=p.shell2)o.visible=carregado;
  if(o=p.shell)o.visible=false;
  if(o=p.carrier)o.rotation.x=g.carrier.x+(RL&&POS.ob==1?-.22:0);
  if(o=p.cover)o.rotation.x=g.cover.x-POS.ta*ANG.tampa;
  if(o=p.trigger)o.rotation.x=g.trigger.x-.28*(s<.12?1-s/.12:0);
  if(o=p.hammer){const k=w.cls=='revolver'?(s<.04?0:s<.34?Math.sin((s-.04)/.3*3.14):0)*.7:.5*cic;o.rotation.x=g.hammer.x+k}
  if(o=p.string)o.scale.z=Math.max(.05,RL?POS.st:ammo>0?1:.05);
  if(o=p.handL){o.position.set(q.handL.x+POS.hx+MIS.hx,q.handL.y+POS.hy+MIS.hy,q.handL.z+POS.hz+MIS.hz+c*POS.pu*(p.pump?1:0));{const k=POS.hr+MIS.hr;o.rotation.z=g.handL.z+k*.7;o.rotation.x=g.handL.x+k*(w.rtype=='tambor'?1.3:.5)}
    // com o cano aberto, a mão que apoia o guarda-mão desce junto
    if(p.barrel&&POS.ba>0&&Math.abs(POS.hx)+Math.abs(POS.hy)<.02&&r.maoL.z<q.barrel.z){const a=POS.ba*angCano(w),dy=r.maoL.y-q.barrel.y,dz=r.maoL.z-q.barrel.z;o.position.y+=dy*Math.cos(a)+dz*Math.sin(a)-dy;o.position.z+=dz*Math.cos(a)-dy*Math.sin(a)-dz}}
  if(o=p.handR)o.position.set(q.handR.x+POS.Hx+MIS.Hx,q.handR.y+POS.Hy+MIS.Hy,q.handR.z+POS.Hz+MIS.Hz);if(o){const k=POS.Hr+MIS.Hr;o.rotation.set(g.handR.x-k*.75,g.handR.y+k*.25,g.handR.z+k*.55)}
  for(const k in maoOb.o)maoOb.o[k].visible=RL?+k==POS.ob:false}
function gunUpdate(dt,now,spr){const w=cw;if(!w.vm)return;garante(w);
  // recuo que ficou na mira volta sozinho; se o jogador compensa com o mouse, desconta
  let dY=yaw-ultY,dP=pitch-ultP;if(rp>0&&dP<0)rp=Math.max(0,rp+dP);desdeTiro+=dt;if(desdeTiro>w.rate*.9+.05){const k=Math.min(1,dt*6.5),a=rp*k,b=ry2*k;pitch-=a;rp-=a;yaw-=b;ry2-=b;if(desdeTiro>.35)nTiro=0}ultP=pitch;ultY=yaw;
  abre=Math.max(0,abre-dt*(desdeTiro<.15?1.2:4.5));calor=Math.max(0,calor-dt*.35);
  molas(dt);const e=Math.exp(-dt*13);for(const c of CAN){MIS[c]*=e;POS[c]=0}
  if(RL)amostra(RL,rt);if(ACAO)amostra(ACAO,acT);
  // mira: não fica no olho durante a recarga
  const rec1=reloading&&!(RL&&RL.inter&&0)?1:0;limAds=lim(limAds+(rec1?-7:5)*dt,0,1);if(adsT>limAds)adsT=limAds;const A=sv(lim(adsT,0,1)),L=1-A,sc=w.scope&&adsT>.86&&!reloading;
  correr+=((spr&&!reloading&&!ACAO?1:0)-correr)*Math.min(1,dt*(spr?7:11));const co=sv(correr);
  balX+=(lim(dY*.55,-.05,.05)-balX)*Math.min(1,dt*9);balY+=(lim(-dP*.55,-.05,.05)-balY)*Math.min(1,dt*9);pouso*=Math.max(0,1-dt*7);
  const mv=Math.min(1,mvSp/5)*(py<.05?1:.2),am=mv*(L*.92+.08),h=w.h,t=now*.001,sq=swT*swT*(3-2*swT),
    bx=Math.cos(bobT*.5)*.0095*am*(1+co*1.6),by=-Math.abs(Math.sin(bobT*.5))*.011*am*(1+co*1.3),re=.0022*L+.0004,ar=(py>.05?lim(vy*.004,-.03,.03):0);
  gun.position.set(h[0]*L+bx+Math.sin(t*.9)*re+balX*.6*(L*.8+.2)+POS.px+MIS.px-co*.05,h[1]*L-w.sy*A+by+Math.sin(t*1.7)*re+balY*.45*(L*.8+.2)-ar-pouso*.05+POS.py+MIS.py-sq*.3-co*.02,h[2]*L+w.adz*A+mo.z+POS.pz+MIS.pz+co*.05);
  gun.rotation.set(mo.x+balY*.9*(L*.75+.25)+Math.sin(t*1.7+.6)*.004*L-by*.8+POS.rx+MIS.rx-sq*.75-co*.28+pouso*.12,mo.y+balX*1.3*(L*.75+.25)+bx*.9+POS.ry+MIS.ry+co*.62+sq*.25,mo.r-balX*1.6*L+Math.cos(bobT*.5)*.018*am+POS.rz+MIS.rz+co*.16-sq*.35);
  poePecas(w);gun.mostra=!sc;
  // tremor da câmera (só visual, some sozinho)
  if(treme>.001){const k=treme*treme*.05+treme*.004;cam.rotation.x+=Math.sin(now*.061)*k;cam.rotation.y+=Math.sin(now*.053+1)*k;cam.rotation.z+=Math.sin(now*.047+2)*k*1.2;treme*=Math.max(0,1-dt*5.5)}cam.rotation.x+=pouso*-.018;cam.rotation.z-=balX*.05;
  if(sc){cam.rotation.x+=Math.sin(t*1.1)*.0011+Math.sin(t*2.7)*.0004;cam.rotation.y+=Math.sin(t*.8+1)*.0014}
  // clarão e luz curtos
  if(clT>0){cl.visible=!sc;clT-=dt;fli.intensity*=.72}else{cl.visible=false;fli.intensity=0}fl.visible=false;
  // fio de fumaça do cano quente
  if(calor>.35&&desdeTiro>.12&&desdeTiro<2.2){fumT-=dt;if(fumT<=0){fumT=GFX?.05:.12;w.pt.muzzle.getWorldPosition(mz);puff(mz.x,mz.y+.01,mz.z,rnd(-.04,.04)+vx*.7,rnd(.18,.4),rnd(-.04,.04)+vz*.7,rnd(.6,1.1),.018,rnd(.09,.17),.17*calor,.6,.6,.62,0,-.1,.6)}}
  const s=$('sc'),c=$('cr');if(s)s.style.opacity=sc?1:0;if(c){c.style.opacity=reloading||co>.5?.25:.8*(1-adsT);c.style.transform='scale('+(1+Math.min(1,mvSp/7)*.6+Math.min(1.1,abre*.5)+(py>.05?.5:0)).toFixed(3)+')'}
  passos()}
function quadro(dt,now){if(!pMesh)return;if(!playing||paused){fli.intensity=0;cl.visible=false}if(!playing){ult=null;if(RL||reloading)cancela();ACAO=null;treme=calor=rp=ry2=0}
  if(!paused){projUpd(dt);capsulasUpd(dt);soltosUpd(dt);tracantesUpd(dt);particulasUpd(dt);if(S.fog&&S.fog.color){const f=S.fog.color;pMat.uniforms.luz.value=lim((f.r+f.g+f.b)/3*1.5+.06,.08,1.1)}}ambiente(dt,now)}
onLoad('sons',carregaSons);
onBuild(62,'efeitos das armas',()=>{montaFx();W.forEach(garante);solidos()});
onUpdate(quadro);
return{som,raio,shoot,reload,reloadUpdate,gunUpdate,explode,chao,puff,impacto,fere,SB,IDX,treme:v=>{treme=Math.min(1,treme+v)},get bus(){return mesa()},get RL(){return RL},get ACAO(){return ACAO},set congela(v){congela=v},poeAcao(t){acT=t},POS,proj,cap,soltos}})();
// ---------------------------------------------------------------- funções que game.js e os outros módulos chamam
function snd(nome,o){WFX.som(nome||'fuzil',o)}
function fireRay(sp,dmg,tr){return WFX.raio(sp,dmg,tr)}
function shoot(){return WFX.shoot()}
function reload(){WFX.reload()}
function reloadUpdate(dt){WFX.reloadUpdate(dt)}
function gunUpdate(dt,now,spr){WFX.gunUpdate(dt,now,spr)}
