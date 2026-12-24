// Veículos civis (agente v1). Gerado por tools/v1/manifesto.mjs a partir das medidas reais dos GLBs.
// Metros reais, pneus em y=0, centrado em x/z, frente para -Z, nós sem transformação (dá para mesclar/instanciar direto).
// Materiais: 'pintura' (recolorível), 'detalhes' (rodas, frisos, interior, lentes; COLOR_0 = oclusão+barro), 'vidro' (BLEND). LOD: só 'pintura' e 'detalhes'.
// 'cores' = paleta desbotada sugerida. 'farol'/'lanterna' = centros das lentes. castShadow: desligue em 'vidro'.
window.VEIC=window.VEIC||[];
VEIC.push(
{"id":"sedan","nome":"Sedã anos 80","url":"assets/veiculos/civis/sedan.glb","urlLod":"assets/veiculos/civis/sedan-lod.glb","cat":"carro","dim":[1.83,1.31,4.97],"zonas":["grama","floresta","pantano","neve"],"peso":1.2,"pintura":["pintura"],"cores":[0x7d8a86,0x8c8577,0x5b6670,0x6b4238,0xa39c8c],"farol":[[-0.566,0.611,-2.277],[0.566,0.611,-2.277]],"lanterna":[[-0.707,0.606,2.35],[0.708,0.607,2.35]]},
{"id":"hatch","nome":"Hatch compacto","url":"assets/veiculos/civis/hatch.glb","urlLod":"assets/veiculos/civis/hatch-lod.glb","cat":"carro","dim":[1.93,1.41,3.86],"zonas":["grama","floresta","neve"],"peso":1.2,"pintura":["pintura"],"cores":[0x3f6d78,0x9a3b30,0xa7a297,0x55604a,0x8a7a3c],"farol":[[-0.642,0.614,-1.678],[0.646,0.622,-1.678]],"lanterna":[[-0.61,1.027,1.514],[0.608,1.036,1.511]]},
{"id":"perua","nome":"Perua familiar","url":"assets/veiculos/civis/perua.glb","urlLod":"assets/veiculos/civis/perua-lod.glb","cat":"carro","dim":[1.86,1.36,5],"zonas":["grama","floresta","deserto"],"peso":1,"pintura":["pintura"],"cores":[0x8c6b4a,0x5d6b52,0x7a5a48,0x9a9384,0x3f5462],"farol":[[-0.584,0.667,-2.079],[0.616,0.667,-2.079]],"lanterna":[[-0.679,0.673,2.33],[0.679,0.674,2.33]]},
{"id":"suv","nome":"SUV urbano","url":"assets/veiculos/civis/suv.glb","urlLod":"assets/veiculos/civis/suv-lod.glb","cat":"suv","dim":[1.93,1.59,4.34],"zonas":["grama","neve","deserto","floresta"],"peso":1,"pintura":["pintura"],"cores":[0xa85a2c,0x77797a,0x3f4a52,0x9c988e,0x4e5a44],"farol":[[-0.558,0.79,-2.007],[0.557,0.79,-2.007]],"lanterna":[[-0.63,0.967,1.988],[0.629,0.967,1.988]]},
{"id":"picape","nome":"Picape leve","url":"assets/veiculos/civis/picape.glb","urlLod":"assets/veiculos/civis/picape-lod.glb","cat":"picape","dim":[1.85,1.77,4.65],"zonas":["deserto","floresta","pantano","grama","neve"],"peso":1.2,"pintura":["pintura"],"cores":[0xb9b2a0,0x8a3a2e,0x4a6072,0x6d6a4e,0x8a6a40],"farol":[[-0.614,0.732,-2.135],[0.619,0.74,-2.135]],"lanterna":[[-0.664,0.672,2.213],[0.67,0.681,2.213]]},
{"id":"van","nome":"Van de carga","url":"assets/veiculos/civis/van.glb","urlLod":"assets/veiculos/civis/van-lod.glb","cat":"van","dim":[2.34,2.02,4.9],"zonas":["grama","pantano","neve","floresta"],"peso":0.9,"pintura":["pintura"],"cores":[0xa9a493,0x6f7f86,0x7a4a38,0x5f6652],"farol":[[-0.647,0.946,-2.383],[0.679,0.954,-2.383]],"lanterna":[[-0.734,0.879,2.407],[0.767,0.889,2.407]]},
{"id":"muscle","nome":"Esportivo anos 70","url":"assets/veiculos/civis/muscle.glb","urlLod":"assets/veiculos/civis/muscle-lod.glb","cat":"carro","dim":[2.08,1.3,4.88],"zonas":["deserto","grama"],"peso":0.6,"pintura":["pintura"],"cores":[0x7a2f27,0x2f3538,0xa06a28,0x3c5444],"farol":[[-0.694,0.52,-2.322],[0.694,0.52,-2.322]],"lanterna":[[-0.626,0.652,2.258],[0.626,0.652,2.258]]},
{"id":"classico","nome":"Sedã clássico","url":"assets/veiculos/civis/classico.glb","urlLod":"assets/veiculos/civis/classico-lod.glb","cat":"carro","dim":[1.5,1.25,3.77],"zonas":["neve","floresta","pantano","grama"],"peso":0.8,"pintura":["pintura"],"cores":[0x9db0a2,0xb0935a,0x7f9aa8,0x9a5a48],"farol":[[-0.52,0.488,-1.765],[0.52,0.488,-1.765]],"lanterna":[[-0.535,0.568,1.791],[0.535,0.568,1.791]]},
{"id":"taxi","nome":"Táxi","url":"assets/veiculos/civis/taxi.glb","urlLod":"assets/veiculos/civis/taxi-lod.glb","cat":"taxi","dim":[2.06,1.72,5.11],"zonas":["grama"],"peso":0.7,"pintura":[],"farol":[[-0.699,0.931,-2.448],[0.7,0.934,-2.448]],"lanterna":[[-0.797,0.818,2.419],[0.803,0.82,2.419]]},
{"id":"coberto","nome":"Carro coberto com lona","url":"assets/veiculos/civis/coberto.glb","urlLod":"assets/veiculos/civis/coberto-lod.glb","cat":"carro","dim":[1.79,1.39,4.38],"zonas":["grama","neve","deserto","pantano"],"peso":0.5,"pintura":[],"farol":[],"lanterna":[]}
);
// Recolore só a tinta: a máscara no canal R da textura de rugosidade preserva ferrugem, poeira e lama.
// Uso: const m=mat.clone(); VEIC_TINTA(m,0x7a2f27)   (chame DEPOIS de clone(); clone não copia onBeforeCompile)
// Com InstancedMesh: VEIC_TINTA(m,0xffffff) e setColorAt(i,col(hex)).
window._veicTinta=function(s){s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
#ifdef USE_MAP
vec4 vtx=mapTexelToLinear(texture2D(map,vUv));float vmk=1.;
#ifdef USE_ROUGHNESSMAP
vmk=texture2D(roughnessMap,vUv).r;
#endif
diffuseColor=vec4(vtx.rgb*mix(vec3(1.),diffuse,vmk),opacity);
#endif`).replace('#include <color_fragment>',`
#if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
#ifdef USE_MAP
diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,vmk);
#else
diffuseColor.rgb*=vColor.rgb;
#endif
#endif`)};
window.VEIC_TINTA=function(m,h){if(h!==undefined)m.color.set(h).convertSRGBToLinear();if(m.onBeforeCompile!==window._veicTinta){m.onBeforeCompile=window._veicTinta;m.needsUpdate=true}return m};
