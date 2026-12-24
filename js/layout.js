// Planta do mapa: tamanho, zonas, estradas e lotes. Compartilhada por todos os módulos.
const H=260; // meia-largura do mapa jogável (era 100)
const WATER_Y=-1.1,LAKE={x:-168,z:168,r:46};
let _sd=1337;const srnd=(a=0,b=1)=>{_sd=(_sd*16807)%2147483647;return a+(_sd-1)/2147483646*(b-a)},spick=a=>a[srnd()*a.length|0];
const sstep=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// estradas: w = meia-largura; t = asfalto|terra
const ROADS=[
 {t:'asfalto',w:4,p:[[0,-258],[6,-190],[0,-110],[0,0],[0,110],[-8,190],[0,258]]},
 {t:'asfalto',w:4,p:[[-258,0],[-190,-8],[-110,0],[0,0],[110,0],[190,8],[258,0]]},
 {t:'asfalto',w:3,p:[[-85,-85],[85,-85],[85,85],[-85,85],[-85,-85]]},
 {t:'terra',w:2.2,p:[[-85,-85],[-130,-120],[-150,-170],[-205,-200]]},
 {t:'terra',w:2.2,p:[[85,-85],[125,-130],[170,-150],[200,-205]]},
 {t:'terra',w:2.2,p:[[85,85],[130,120],[165,170],[210,205]]},
 {t:'terra',w:2.2,p:[[-85,85],[-110,125],[-105,180],[-150,225]]}];
function roadInfo(x,z){let b=1e9,k=null;for(const r of ROADS)for(let i=1;i<r.p.length;i++){const a=r.p[i-1],c=r.p[i],vx=c[0]-a[0],vz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz))),d=Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t)-r.w;if(d<b){b=d;k=r}}return{d:b,road:k}}
const roadDist=(x,z)=>roadInfo(x,z).d; // <=0 = em cima da estrada
// pesos de zona (somam 1): grama (centro), floresta NO, neve NE, pantano SO, deserto SE
function biomeAt(x,z){const m=sstep(85,135,Math.hypot(x,z)+8*Math.sin(x*.05+1.3)+8*Math.cos(z*.045)),u=sstep(-28,28,x+10*Math.sin(z*.04)),v=sstep(-28,28,z+10*Math.sin(x*.04));return{grama:1-m,floresta:m*(1-u)*(1-v),neve:m*u*(1-v),pantano:m*(1-u)*v,deserto:m*u*v}}
// lotes: k tipo, x,z centro, w,d meias-medidas, r múltiplo de PI/2 (frente para a rua)
const LOTS=[];
function _lot(k,n,w,d,f){for(let i=0,c=0;c<n&&i<4000;i++){const x=f?f[0]+srnd(-f[2],f[2]):srnd(-240,240),z=f?f[1]+srnd(-f[2],f[2]):srnd(-240,240),rd=roadDist(x,z),m=Math.max(w,d);if(Math.hypot(x,z)<18||rd<m+2||rd>m+16||Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+m+8)continue;if(LOTS.some(o=>Math.abs(x-o.x)<o.w+w+4&&Math.abs(z-o.z)<o.d+d+4))continue;LOTS.push({k,x,z,w,d,r:0});c++}}
[[55,55],[62,30],[-60,54],[-56,-60],[62,-56],[30,-60],[-62,24],[32,62]].forEach(p=>LOTS.push({k:'predio',x:p[0],z:p[1],w:srnd(6.5,9),d:srnd(6.5,9),r:0}));
_lot('loja',9,8,6.5,[0,0,80]);_lot('casa',14,5.5,5.5,[0,0,80]);_lot('casa',5,5.5,5.5,[-160,-150,70]);_lot('casa',5,5.5,5.5,[160,-150,70]);_lot('casa',5,5.5,5.5,[160,150,70]);_lot('casa',4,5.5,5.5,[-130,150,80]);_lot('galpao',5,9,7);
for(const o of LOTS)fp.push({x:o.x,z:o.z,w:o.w+1.5,d:o.d+1.5});
// livre para colocar coisas? (longe de estrada, lote, lago e obstáculo)
function freeAt(x,z,m=1){return Math.abs(x)<H-6&&Math.abs(z)<H-6&&Math.hypot(x,z)>8+m&&roadDist(x,z)>m&&Math.hypot(x-LAKE.x,z-LAKE.z)>LAKE.r+m&&!fp.some(o=>Math.abs(x-o.x)<o.w+m&&Math.abs(z-o.z)<o.d+m)&&!blocked(x,z,m)}
// --- acréscimos do terreno (p1) ---
// riacho: sai do lago, passa sob duas pontes e termina na lagoa do deserto (oásis). Água rasa (joelho), dá para atravessar a pé.
const CREEK={w:3.2,p:[[-128,177],[-117,174],[-106,171],[-92,174],[-78,181],[-60,177],[-42,168],[-24,167],[-6,171],[12,178],[30,187],[46,196],[60,205]]},POND={x:64,z:208,r:15};
function creekDist(x,z){let b=1e9;for(let i=1;i<CREEK.p.length;i++){const a=CREEK.p[i-1],c=CREEK.p[i],vx=c[0]-a[0],vz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz))),d=Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t);if(d<b)b=d}return b} // distância até o eixo
// pontes: road = índice em ROADS, len = meio-comprimento ao longo da estrada, centro x,z
const BRIDGES=[{road:0,x:-6.15,z:171,len:8,w:4.9,t:'concreto'},{road:6,x:-105.85,z:171,len:7,w:2.7,t:'madeira'}];
// pontos de interesse: chão já aplainado e reservado (freeAt evita). w,d = meias-medidas; frente (r) = rotação Y
const POIS=[
 {k:'posto',x:140,z:19,w:13,d:9,r:0},          // posto de gasolina, frente para a estrada leste (norte)
 {k:'acampamento',x:-62,z:-186,w:9,d:9,r:0},   // clareira na floresta com fogueira no centro
 {k:'clareira',x:-196,z:-92,w:10,d:10,r:0},    // clareira na floresta
 {k:'mirante',x:112,z:-212,w:8,d:8,r:0},       // topo nevado
 {k:'pier',x:-120,z:160,w:4,d:4,r:0},          // margem leste do lago
 {k:'ruinas',x:188,z:92,w:10,d:9,r:0}];        // pátio no deserto entre as rochas
for(const o of POIS)fp.push({x:o.x,z:o.z,w:o.w,d:o.d});
for(let i=1;i<CREEK.p.length;i++){const a=CREEK.p[i-1],b=CREEK.p[i];for(let t=0;t<1;t+=.25)fp.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,w:3,d:3})}
fp.push({x:POND.x,z:POND.z,w:POND.r-2,d:POND.r-2});
