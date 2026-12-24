// HUD: vida, munição, armas, bússola, minimapa, avisos, direção do dano, acertos, dicas e menu.
// ganchos opcionais para outros módulos: hudHurt(posição) direção do próximo dano · hudHit(1=cabeça,2=abate) · hudAcid()
const hEl=(tag,id,pai,html,cls)=>{const e=document.createElement(tag);if(id)e.id=id;e.className=cls===undefined?'hud':cls;if(html)e.innerHTML=html;(pai||document.body).insertBefore(e,pai?null:$('mn'));return e};
// ---- estrutura
const hBus=hEl('canvas','bus'),hZona=hEl('div','zona'),hRest=hEl('div','rest',$('tl')),hAnel=hEl('div','anel',null,'<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34"/><circle id="anelv" cx="40" cy="40" r="34"/></svg>'),hDir=hEl('div','dir'),hPts=hEl('div','pts'),hFer=hEl('div','fer',null,'',''),hAci=hEl('div','aci',null,'','');
$('hint').innerHTML=[['WASD','mover'],['SHIFT','correr'],['ESPAÇO','pular'],['CLIQUE','atirar'],['BOTÃO DIR.','mirar'],['R','recarregar'],['E','pegar'],['RODA','trocar arma']].map(k=>'<span><kbd>'+k[0]+'</kbd>'+k[1]+'</span>').join('');
document.querySelector('#hb .lb').innerHTML='<b id="hpn">100</b><i>SAÚDE</i>';$('hpb').insertBefore(hEl('div','hpg',null,'',''),$('hp'));
$('am').innerHTML='30<small></small>';const hAm=$('am'),hPente=hEl('div','pente');$('hm').textContent='';$('hm').innerHTML='<i></i><i></i><i></i><i></i>';
$('ms').innerHTML='<span class="tec">'+[['W A S D','mover'],['MOUSE','olhar'],['CLIQUE','atirar'],['BOTÃO DIREITO','mirar'],['SHIFT','correr'],['ESPAÇO','pular'],['R','recarregar'],['E','pegar arma'],['1 a 0 / RODA','trocar arma'],['ESC','pausar']].map(k=>'<span><kbd>'+k[0]+'</kbd>'+k[1]+'</span>').join('')+'</span>';
const TIPS=['Tiro na cabeça causa o triplo do dano. No blindado o capacete segura boa parte.','O inchado explode ao morrer. Derrube-o longe de você e perto dos outros.','O cuspidor para para atacar: use esse segundo para se proteger ou acertar a cabeça.','O caçador salta quando está entre 3 e 13 metros. Ande de lado, não para trás.','O tanque é lento. Mantenha distância e gaste munição pesada nele.','Pule janelas e muretas para ganhar tempo: a horda precisa dar a volta.','Recarregue entre um grupo e outro. Trocar de arma é mais rápido que recarregar.','Kits verdes curam 30 de saúde. Caixas amarelas trazem munição para todas as armas.','O mapa no canto mostra a horda em vermelho e as armas largadas em azul.','A água funda do lago barra você e os zumbis. O riacho dá para atravessar.'];
const hTip=hEl('div','tip',$('mn'),'','');hEl('p','ldd',$('ld'),'','');{let i=Math.random()*TIPS.length|0;const t=()=>{i=(i+1)%TIPS.length;const h='<b>DICA</b>'+TIPS[i];hTip.innerHTML=h;const d=$('ldd');if(d)d.innerHTML=h};t();setInterval(()=>{if(!playing||paused)t()},6500)}
// ---- números
const hS={};const hSet=(k,e,v)=>{if(hS[k]!==v){hS[k]=v;e.textContent=v}};
let hKills=0,hScore=0,hHp=100,hWT=0,hPT=0;
function ui(){const h=Math.max(0,Math.ceil(hp));hSet('hp',$('hpn'),h);$('hp').style.width=$('hpg').style.width=h+'%';$('hb').classList.toggle('mal',h<=30);hFer.style.opacity=h<=35?(1-h/35)*.75+.2:0;
 if(hp<hHp-.5&&playing)hHurtShow();hHp=hp;
 const corpo=cw.kind=='corpo'||!(cw.mag<1e4);hSet('am',{set textContent(v){hAm.firstChild.textContent=v}},corpo?'—':String(ammo));const res=corpo?'':String(cw.res);if(hS.res!==res+cw.n){hS.res=res+cw.n;hAm.lastChild.innerHTML='<b>'+res+'</b><i></i>';hAm.lastChild.lastChild.textContent=cw.n}
 hAm.classList.toggle('pouco',!corpo&&ammo<=cw.mag*.25);
 const m=corpo?0:Math.min(cw.mag,40),pk=m+'|'+(m?Math.ceil(ammo/cw.mag*m):0);if(hS.pk!==pk){if((hS.pk||'').split('|')[0]!==String(m))hPente.innerHTML='<i></i>'.repeat(m);hS.pk=pk;const on=+pk.split('|')[1];for(let i=0;i<m;i++)hPente.children[i].className=i<on?'c':''}
 hSet('st',$('st'),kills+(kills==1?' abate':' abates')+'  ·  '+score.toLocaleString('pt-BR')+' pts');
 // só as armas que o jogador tem; as outras não ocupam a tela
 const wk=W.map((w,i)=>w.own?i:'').join()+'|'+cur;if(hS.wk!==wk){hS.wk=wk;$('wb').innerHTML=W.map((w,i)=>w.own?'<span class="w o'+(i==cur?' s':'')+'"><i>'+(i<9?i+1:i==9?0:'·')+'</i><b></b></span>':'').join('');let k=0;W.forEach(w=>{if(w.own)$('wb').children[k++].lastChild.textContent=w.n});$('wb').classList.add('viva');clearTimeout(hWT);hWT=setTimeout(()=>$('wb').classList.remove('viva'),3200)}
 if(kills>hKills){const d=score-hScore;hudHit(2);if(d>0){hPts.innerHTML='<span>+'+d+(d%150==0&&d%200!=0?'<i>NA CABEÇA</i>':'')+'</span>'}}hKills=kills;hScore=score}
function banner(t){const b=$('bn');b.textContent=t;b.classList.remove('vai');void b.offsetWidth;b.classList.add('vai')}
// ---- acerto e abate
let hKT=0;function hudHit(k){if(k<2)return;const h=$('hm');h.classList.remove('mata');void h.offsetWidth;h.classList.add('mata');clearTimeout(hKT);hKT=setTimeout(()=>h.classList.remove('mata'),420)}
// ---- dano com direção
const hArcs=[];for(let i=0;i<4;i++)hArcs.push({e:hEl('i','',hDir,'',''),t:0,x:0,z:0});let hSrc=null,hAi=0;
function hudHurt(p){hSrc={x:p.x,z:p.z,t:performance.now()}}
function hHurtShow(){if(!hSrc||performance.now()-hSrc.t>400)return;const a=hArcs[hAi=(hAi+1)%4];a.t=1.3;a.x=hSrc.x;a.z=hSrc.z;hSrc=null}
let hAcT=0;function hudAcid(){hAci.style.opacity=.85;clearTimeout(hAcT);hAcT=setTimeout(()=>hAci.style.opacity=0,350)}
// ---- mapa pré-desenhado
const MK=2,mapC=document.createElement('canvas');let mm=null,mmS=0;
const ZCOR={grama:[74,84,58],floresta:[42,58,40],neve:[150,160,170],pantano:[58,62,46],deserto:[140,118,84]},ZNOME={grama:'CIDADE MORTA',floresta:'FLORESTA SOMBRIA',neve:'SERRA GELADA',pantano:'PÂNTANO',deserto:'DESERTO SECO'};
function mapaDesenha(){const N=130,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const wx=(i+.5)/N*2*H-H,wz=(j+.5)/N*2*H-H,b=biomeAt(wx,wz);let r=0,g=0,u=0;for(const k in b){r+=ZCOR[k][0]*b[k];g+=ZCOR[k][1]*b[k];u+=ZCOR[k][2]*b[k]}const s=1+Math.max(-.35,Math.min(.35,(heightAt(wx-3,wz-3)-heightAt(wx+3,wz+3))*.09)),o=(j*N+i)*4;im.data[o]=r*s;im.data[o+1]=g*s;im.data[o+2]=u*s;im.data[o+3]=255}x.putImageData(im,0,0);
 mapC.width=mapC.height=2*H*MK;const m=mapC.getContext('2d');m.imageSmoothingEnabled=true;m.imageSmoothingQuality='high';m.drawImage(c,0,0,mapC.width,mapC.height);m.scale(MK,MK);m.translate(H,H);m.lineJoin=m.lineCap='round';
 const ln=(p,w,c)=>{m.beginPath();p.forEach((q,i)=>i?m.lineTo(q[0],q[1]):m.moveTo(q[0],q[1]));m.lineWidth=w;m.strokeStyle=c;m.stroke()};const AG='#3d5f70';
 if(typeof CREEK!='undefined')ln(CREEK.p,CREEK.w*2,AG);m.fillStyle=AG;for(const l of[LAKE].concat(typeof POND!='undefined'?[POND]:[])){m.beginPath();m.arc(l.x,l.z,l.r,0,6.3);m.fill()}
 for(const r of ROADS)ln(r.p,r.w*2+1.6,'rgba(12,13,15,.55)');for(const r of ROADS)ln(r.p,r.w*2,r.t=='terra'?'#8d7657':'#a9a8a3');
 for(const o of LOTS){m.save();m.translate(o.x,o.z);m.rotate(-(o.r||0));m.fillStyle='rgba(0,0,0,.4)';m.fillRect(-o.w-.8,-o.d-.8,o.w*2+1.6,o.d*2+1.6);m.fillStyle=o.k=='predio'?'#d9d4c8':o.k=='galpao'?'#a8a294':'#c3baa8';m.fillRect(-o.w,-o.d,o.w*2,o.d*2);m.restore()}
 if(typeof POIS!='undefined')for(const o of POIS){m.beginPath();m.arc(o.x,o.z,3.4,0,6.3);m.fillStyle='#e9a23b';m.fill();m.lineWidth=1.2;m.strokeStyle='#1a1408';m.stroke()}}
onBuild(75,'mapa',()=>{mapaDesenha();hSize()});onResize(()=>hSize());
function hSize(){const c=$('mm'),r=Math.min(2,Math.max(1,devicePixelRatio)),w=c.clientWidth||190;c.width=c.height=Math.round(w*r);mm=c.getContext('2d');mmS=c.width;const b=hBus;b.width=Math.round((b.clientWidth||420)*r);b.height=Math.round((b.clientHeight||34)*r);hS.q=0}
let hQ=0;
// r/f = vetores direita/frente da câmera
function minimapUpdate(r,f){if(!mm)return;hQ++;hFrame();if(hQ%2)return hudBus(f);const c=mm,N=mmS,h=N/2,k=N/2/62,px=P.position.x,pz=P.position.z;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,N,N);c.save();c.beginPath();c.arc(h,h,h-1,0,6.3);c.clip();c.fillStyle='#14171a';c.fillRect(0,0,N,N);
 c.setTransform(r.x*k,-f.x*k,r.z*k,-f.z*k,h-(px*r.x+pz*r.z)*k,h+(px*f.x+pz*f.z)*k);c.globalAlpha=.8;c.drawImage(mapC,-H,-H,2*H,2*H);c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
 const u=N/190,pp=(x,z,co,s,bd)=>{const ax=x-px,az=z-pz;let lx=(ax*r.x+az*r.z)*k,ly=-(ax*f.x+az*f.z)*k;const d=Math.hypot(lx,ly),m=h-6*u;if(d>m){if(!bd)return;lx*=m/d;ly*=m/d}c.fillStyle=co;c.beginPath();c.arc(h+lx,h+ly,s*u,0,6.3);c.fill();if(!bd){c.lineWidth=u;c.strokeStyle='rgba(0,0,0,.65)';c.stroke()}};
 for(const q of kits)pp(q.position.x,q.position.z,q.userData.a?'#ffc84a':'#5fe08a',3);for(const d of drops)pp(d.g.position.x,d.g.position.z,'#63b5ff',3);
 for(const q of Z)if(!q.userData.dead){const d=Math.hypot(q.position.x-px,q.position.z-pz);pp(q.position.x,q.position.z,d>58?'rgba(235,72,52,.55)':'#eb4834',d>58?1.8:q.userData.type=='t'?4.2:3,d>58)}
 c.fillStyle='#fff';c.strokeStyle='rgba(0,0,0,.7)';c.lineWidth=1.5*u;c.beginPath();c.moveTo(h,h-7*u);c.lineTo(h+5*u,h+5.5*u);c.lineTo(h,h+2.6*u);c.lineTo(h-5*u,h+5.5*u);c.closePath();c.stroke();c.fill();
 c.restore();{const a=Math.atan2(-r.z,f.z*-1),nx=-r.z,ny=f.z,q=h-9*u;c.font='700 '+Math.round(12*u)+'px Rajdhani,Bahnschrift,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=3*u;c.strokeStyle='rgba(0,0,0,.8)';c.strokeText('N',h+nx*q,h+ny*q);c.fillStyle='#fff';c.fillText('N',h+nx*q,h+ny*q)}}
// ---- bússola
const HDIR={0:'N',45:'NE',90:'L',135:'SE',180:'S',225:'SO',270:'O',315:'NO'};
function hudBus(f){const c=hBus.getContext('2d'),w=hBus.width,h=hBus.height,u=h/34,hd=(Math.atan2(f.x,-f.z)*57.2958+360)%360,span=130;const key=(hd*4|0)+Z.length*1e4;if(hS.q===key&&hQ%8)return;hS.q=key;c.clearRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';
 for(let d=Math.ceil((hd-span/2)/15)*15;d<=hd+span/2;d+=15){const x=w/2+(d-hd)/span*w,a=Math.max(0,1-Math.pow(Math.abs(d-hd)/(span/2),2.2)),n=((d%360)+360)%360,t=HDIR[n];c.globalAlpha=a;c.fillStyle='rgba(0,0,0,.55)';c.fillRect(x-1*u,h-9*u,3*u,(t?8:5)*u);c.fillStyle='#f2ede2';c.fillRect(x-.6*u,h-9*u,1.3*u,(t?7:4)*u);if(t){const g=t.length==1;c.font='700 '+Math.round((g?18:13)*u)+'px Rajdhani,Bahnschrift,sans-serif';c.lineWidth=3*u;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(t,x,h*.36);c.fillStyle=t=='N'?'#f0a637':'#f2ede2';c.fillText(t,x,h*.36)}}
 c.globalAlpha=1;for(const q of Z){if(q.userData.dead)continue;const dx=q.position.x-P.position.x,dz=q.position.z-P.position.z,d=Math.hypot(dx,dz);if(d>45)continue;let a=Math.atan2(dx,-dz)*57.2958-hd;a=((a+540)%360)-180;if(Math.abs(a)>span/2)continue;c.globalAlpha=(1-d/52)*Math.max(0,1-Math.pow(Math.abs(a)/(span/2),3));c.fillStyle='#eb4834';c.beginPath();c.arc(w/2+a/span*w,h-4.5*u,2.4*u,0,6.3);c.fill()}
 c.globalAlpha=1;c.fillStyle='#f0a637';c.beginPath();c.moveTo(w/2-4*u,h);c.lineTo(w/2+4*u,h);c.lineTo(w/2,h-6*u);c.fill()}
// ---- a cada quadro de jogo
let hZ='',hZt=0,hLast=0;
function hFrame(){const now=performance.now(),dt=Math.min(.1,(now-hLast)/1000);hLast=now;
 const rl=reloading&&cw.rl?Math.min(1,rt/cw.rl):-1;if(rl>=0){hAnel.style.opacity=1;$('anelv').style.strokeDashoffset=213.6*(1-rl)}else if(hS.rl>=0)hAnel.style.opacity=0;hS.rl=rl;
 for(const a of hArcs)if(a.t>0){a.t-=dt;const w=Math.atan2(a.x-P.position.x,-(a.z-P.position.z)),y=Math.atan2(-Math.sin(yaw),Math.cos(yaw));a.e.style.opacity=Math.max(0,Math.min(1,a.t*1.6));a.e.style.transform='rotate('+((w-y)*57.2958).toFixed(1)+'deg)'}
 if(hQ%15==0){let n=0;for(const q of Z)if(!q.userData.dead)n++;hSet('rest',hRest,n?(n==1?'1 zumbi restante':n+' zumbis restantes'):'Onda limpa');
  const b=biomeAt(P.position.x,P.position.z);let k='',m=.6;for(const q in b)if(b[q]>m){m=b[q];k=q}if(Math.hypot(P.position.x-LAKE.x,P.position.z-LAKE.z)<LAKE.r+9)k='lago';if(k&&k!==hZ){if(++hZt>2||!hZ){hZ=k;hZt=0;hZona.textContent=k=='lago'?'LAGO PARADO':ZNOME[k];hZona.classList.remove('vai');void hZona.offsetWidth;hZona.classList.add('vai')}}else hZt=0}}
// mostra o HUD só durante o jogo
let hOn=null;onUpdate(()=>{const v=playing?(paused?2:1):0;if(v===hOn)return;if(v==1&&hOn!==2){hZ='';hKills=kills;hScore=score;hHp=hp}hOn=v;document.body.classList.toggle('jog',v==1);document.body.classList.toggle('pau',v==2);document.body.classList.toggle('fimj',v==0&&$('tt').textContent=='VOCÊ CAIU');hFer.style.opacity=v?hFer.style.opacity:0});
