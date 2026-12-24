// Jogador: âncora, lanterna e suporte da arma na câmera.
const P=new THREE.Group();S.add(P,cam);
const torch=new THREE.SpotLight(0xfff0d0,0,60,.55,.6,1);torch.position.set(.1,-.05,0);torch.target.position.set(0,0,-10);cam.add(torch,torch.target);
const gun=new THREE.Group(),fl=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:0xffd060,fog:false})),fli=new THREE.PointLight(0xffa050,0,14);fl.visible=false;gun.add(fl,fli);cam.add(gun);
// esconder a arma não pode tirar a luz do clarão da cena: mudar o número de luzes faz o three.js refazer todos os shaders (trava o jogo).
// por isso "invisível" aqui é encolher até sumir, mantendo o objeto ativo.
{let v=true;Object.defineProperty(gun,'mostra',{get:()=>v,set:x=>{x=!!x;if(x===v)return;v=x;gun.scale.setScalar(x?1:1e-5)}})}
