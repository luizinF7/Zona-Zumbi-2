// Regras, menu, configurações, controles e laço principal. Só o integrador edita este arquivo.
// estado
let hp=100,ammo=30,reloading=0,rt=0,cd=0,score=0,kills=0,wave=0,playing=false,yaw=0,pitch=0,rec=0,nextT=0,firing=0,vx=0,vz=0,vy=0,py=0,bobT=0,gz=0,gry=0;
const kits=[],aud=new (window.AudioContext||window.webkitAudioContext)();
function newWave(){wave++;$('wv').textContent='Onda '+wave;banner('ONDA '+wave);const n=Math.min(30,4+wave*3);for(let i=0;i<n;i++)spawnZ(zType())}
function hurt(n){hp-=n;$('fl').style.opacity=1;setTimeout(()=>$('fl').style.opacity=0,150);ui();if(hp<=0)over()}
function over(){playing=false;showCfg(0);relAll();document.exitPointerLock&&document.exitPointerLock();$('tt').textContent='VOCÊ CAIU';$('ms').textContent=kills+' abates, '+score+' pontos, onda '+wave+'.';$('go').textContent='TENTAR DE NOVO';$('mn').style.display='flex'}
function start(){aud.resume&&aud.resume();if(!CFG.theme)dcyc=0;Z.splice(0).forEach(z=>S.remove(z));spits.splice(0).forEach(o=>S.remove(o.m));kits.splice(0).forEach(k=>S.remove(k));drops.splice(0).forEach(d=>S.remove(d.g));pools.splice(0).forEach(p=>S.remove(p.m));hp=100;initW();reloading=0;score=kills=wave=0;P.position.set(0,0,0);yaw=pitch=vx=vz=vy=py=0;relAll();ui();paused=0;playing=true;P.position.y=heightAt(0,0);$('mn').style.display='none';newWave()}
$('go').onclick=start;
function jump(){if(playing&&py<=.001)vy=6.3}
// configurações (salvas no navegador)
function cfgSave(){try{localStorage.setItem('zz_cfg',JSON.stringify(CFG))}catch(e){}}
function cfgUI(){$('msl').value=CFG.mouse;$('mvl').value=CFG.move;$('mso').textContent=CFG.mouse+'%';$('mvo').textContent=CFG.move+'%';$('cyl').value=CFG.cyc;$('cyo').textContent=Math.floor(CFG.cyc/60)+':'+String(CFG.cyc%60).padStart(2,'0');document.querySelectorAll('#tb button').forEach(b=>b.classList.toggle('on',+b.dataset.t===CFG.theme));document.querySelectorAll('#gb button').forEach(b=>b.classList.toggle('on',+b.dataset.g===CFG.gfx))}
function showCfg(v){$('mv').style.display=v?'none':'flex';$('cf').style.display=v?'flex':'none'}
$('msl').oninput=e=>{CFG.mouse=+e.target.value;cfgUI();cfgSave()};
$('mvl').oninput=e=>{CFG.move=+e.target.value;cfgUI();cfgSave()};
$('cyl').oninput=e=>{CFG.cyc=+e.target.value;cfgUI();cfgSave()};
document.querySelectorAll('#tb button').forEach(b=>b.onclick=()=>{CFG.theme=+b.dataset.t;cfgUI();cfgSave()});
document.querySelectorAll('#gb button').forEach(b=>b.onclick=()=>{CFG.gfx=+b.dataset.g;cfgSave();if(CFG.gfx!==GFX)location.reload()});
$('cfb').onclick=()=>{cfgUI();showCfg(1)};
$('cfv').onclick=()=>showCfg(0);
$('cfr').onclick=()=>{CFG.mouse=100;CFG.move=100;CFG.theme=0;CFG.cyc=180;cfgUI();cfgSave()};
cfgUI();
// controles (PC)
const keys={};let ads=0,adsT=0,paused=0,fireH=0,fireEdge=0,mvSp=0,noLock=0;
function relAll(){for(const k in keys)keys[k]=0;fireH=0;fireEdge=0;ads=0}
function pauseGame(){if(!playing||paused)return;paused=1;showCfg(0);relAll();$('tt').textContent='PAUSADO';$('ms').textContent='Clique em CONTINUAR para voltar ao jogo.';$('go').textContent='CONTINUAR';$('mn').style.display='flex';cv.style.cursor='default'}
addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=1;if(e.code=='KeyR')reload();if(e.code=='KeyE')pickup();if(e.code.startsWith('Digit')){const i=(+e.code[5]+9)%10;if(W[i])selW(i)}if(e.code=='Space'){jump();e.preventDefault()}if(e.code=='Escape'&&noLock)pauseGame()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',relAll);addEventListener('contextmenu',e=>e.preventDefault());
const active=()=>playing&&!paused&&(document.pointerLockElement===cv||noLock);
document.addEventListener('mousemove',e=>{if(active()){const s=.0022*cam.fov/68*(CFG.mouse/100);yaw-=e.movementX*s;pitch=Math.max(-1.45,Math.min(1.45,pitch-e.movementY*s))}});
document.addEventListener('mousedown',e=>{if(!active())return;if(e.button==0){fireH=1;fireEdge=1}if(e.button==2)ads=1});
document.addEventListener('mouseup',e=>{if(e.button==0){fireH=0;fireEdge=0}if(e.button==2)ads=0});
addEventListener('wheel',e=>{if(!active())return;let i=cur;for(let n=0;n<W.length;n++){i=(i+(e.deltaY>0?1:W.length-1))%W.length;if(W[i].own){selW(i);break}}});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==cv&&!noLock)pauseGame()});
document.addEventListener('pointerlockerror',()=>{noLock=1;cv.style.cursor='none'});
$('go').onclick=()=>{try{const p=cv.requestPointerLock();p&&p.catch&&p.catch(()=>{noLock=1;cv.style.cursor='none'})}catch(e){noLock=1;cv.style.cursor='none'}if(playing&&paused){paused=0;$('mn').style.display='none'}else start()};
// loop
let last=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;gun.mostra=playing;
  dayUpdate(dt,now);skyFollow();
  const f={x:-Math.sin(yaw),z:-Math.cos(yaw)},r={x:Math.cos(yaw),z:-Math.sin(yaw)};
  if(playing&&!paused){
    cd-=dt;swT=Math.max(0,swT-dt*4);reloadUpdate(dt);
    const fw=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),sd=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);let ix=sd,iz=-fw;const n=Math.hypot(ix,iz);if(n>1){ix/=n;iz/=n}
    const spr=(keys.ShiftLeft||keys.ShiftRight)&&fw>0&&!ads&&!fireH,spd=(spr?8.2:ads?2.6:5)*(CFG.move/100)*Math.min(1,n),k=Math.min(1,dt*(n>.05?11:8));
    vx+=((r.x*ix-f.x*iz)*spd-vx)*k;vz+=((r.z*ix-f.z*iz)*spd-vz)*k;mvSp=Math.hypot(vx,vz);
    if(fireH&&(cw.auto||fireEdge)&&shoot())fireEdge=0;
    const nx=P.position.x+vx*dt,nz=P.position.z+vz*dt;if(!blocked(nx,P.position.z,.4,py))P.position.x=nx;if(!blocked(P.position.x,nz,.4,py))P.position.z=nz;
    vy-=18*dt;py+=vy*dt;if(py<0){py=0;vy=0}bobT+=dt*mvSp*1.7;
    {const gy=heightAt(P.position.x,P.position.z);P.position.y+=(gy-P.position.y)*Math.min(1,dt*18)}cam.position.set(P.position.x,P.position.y+1.62+py+(py<.01?Math.sin(bobT)*.035*Math.min(1,mvSp/4)*(1-adsT*.8):0),P.position.z);
    rec*=Math.max(0,1-dt*7);cam.rotation.set(pitch+rec,yaw,0);
    adsT+=((ads?1:0)-adsT)*Math.min(1,dt*12);const tf=(spr?76:68)+(cw.zoom-68)*adsT;if(Math.abs(cam.fov-tf)>.05){cam.fov+=(tf-cam.fov)*Math.min(1,dt*14);cam.updateProjectionMatrix()}
    gunUpdate(dt,now,spr);
    near=null;let nd=2.6;for(const dr of drops){dr.m.rotation.y+=dt*1.5;dr.m.position.y=.7+Math.sin(now/400)*.1;const dd=Math.hypot(dr.g.position.x-P.position.x,dr.g.position.z-P.position.z);if(dd<nd){nd=dd;near=dr}}
    $('pk').style.opacity=near?1:0;if(near)$('pk').textContent='[E] PEGAR '+W[near.i].n;
    zombiesUpdate(dt,now,r);
    for(let i=kits.length-1;i>=0;i--){const kt=kits[i];kt.position.y=heightAt(kt.position.x,kt.position.z)+(kt.userData.a?.6:.8)+Math.sin(now/300)*.15;kt.rotation.y+=dt;if(Math.hypot(kt.position.x-P.position.x,kt.position.z-P.position.z)<1.6){if(kt.userData.a)W.forEach(w=>{if(w.own)w.res+=Math.round(w.mag*1.5)});else hp=Math.min(100,hp+30);S.remove(kt);kits.splice(i,1);ui()}}
    if(!Z.some(q=>!q.userData.dead)){if(!nextT)nextT=now+3000;if(now>nextT){nextT=0;newWave()}}
    minimapUpdate(r,f);
  }else if(!playing){if(!window.ZZ_CAM){const a=now/14000;cam.position.set(Math.sin(a)*34,heightAt(Math.sin(a)*34,Math.cos(a)*34)+9,Math.cos(a)*34);cam.lookAt(0,3,0)}}
  fxUpdate(dt,now);_upd.forEach(f=>f(dt,now));renderFrame(dt,now)}
// carregamento: baixa os assets, monta o mundo por etapas e só então libera o jogo
let zzReady=0;
// prepara todos os shaders antes do primeiro quadro: primeiro manda compilar tudo em paralelo (sem esperar um por um),
// depois refaz os programas já com o resultado pronto no cache do navegador
async function aquece(){R.debug.checkShaderErrors=false;dayUpdate(0,performance.now());skyFollow();if(!envRT)envInit();
 const tira=window.ZZ_AQ?ZZ_AQ():null,arm=W.filter(w=>w.vm&&!w.vm.parent).map(w=>w.vm);arm.forEach(v=>S.add(v));
 if(GFX){if(!rtS)ppSize();R.setRenderTarget(rtS)}
 try{const gl=R.getContext(),k=gl.getExtension('KHR_parallel_shader_compile');
  if(k){const o=gl.getProgramParameter,ps=new Set(),lk=gl.linkProgram;gl.linkProgram=function(p){ps.add(p);return lk.call(gl,p)};gl.getProgramParameter=function(p,q){return q===gl.ACTIVE_UNIFORMS||q===gl.ACTIVE_ATTRIBUTES?0:o.call(gl,p,q)};
   try{R.compile(S,cam)}finally{gl.linkProgram=lk;gl.getProgramParameter=o}
   const t=performance.now();while(performance.now()-t<60000){let f=0;for(const p of ps)if(!gl.isProgram(p)||o.call(gl,p,k.COMPLETION_STATUS_KHR))f++;$('ldt').textContent='Preparando a imagem: '+f+' de '+ps.size;if(f>=ps.size)break;await new Promise(r=>setTimeout(r,60))}
   ZZ_T.programas=ps.size;const ms=new Set();S.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>ms.add(m))});ms.forEach(m=>m.dispose())}
  R.compile(S,cam)}finally{R.setRenderTarget(null);arm.forEach(v=>S.remove(v));if(tira)tira()}}
async function boot(){const bar=$('ldb'),txt=$('ldt'),tot=_load.length+_build.length;let d=0;const st=t=>{bar.style.width=Math.round(d/tot*100)+'%';txt.textContent=t};
 st('Baixando arquivos');const _t0=performance.now();await Promise.all(_load.map(l=>l.f().catch(e=>console.error('CARREGAR '+l.n,e)).then(()=>{d++;st('Baixando: '+l.n)})));
 window.ZZ_T={baixar:Math.round(performance.now()-_t0)};_build.sort((a,b)=>a.o-b.o);for(const b of _build){st('Montando: '+b.n);await new Promise(r=>setTimeout(r,16));const _t=performance.now();try{await b.f()}catch(e){console.error('MONTAR '+b.n,e)}d++;(window.ZZ_T=window.ZZ_T||{})[b.n]=Math.round(performance.now()-_t)}
 rs();st('Preparando a imagem');
 // caixas invisíveis de colisão de tiro são fixas: saem da cena (o raio usa a lista solid), poupando o processador a cada quadro
 S.updateMatrixWorld(true);for(const m of solid)if(m.parent===S&&!m.visible&&!m.children.length){S.remove(m);m.matrixAutoUpdate=false}
 for(const o of S.children)if((o.isMesh||o.isInstancedMesh)&&!o.children.length&&/^(chao|estrada|longe|ponte)/.test(o.name)){o.updateMatrix();o.matrixAutoUpdate=false}
const _tp=performance.now();try{await aquece()}catch(e){console.error('AQUECER',e)}ZZ_T.shaders=Math.round(performance.now()-_tp);await new Promise(r=>setTimeout(r,16));last=performance.now();frame(last);ZZ_T.primeiroQuadro=Math.round(performance.now()-last);$('ld').classList.add('fim');setTimeout(()=>$('ld').remove(),700);zzReady=1;window.ZZ_READY=1}
boot();

