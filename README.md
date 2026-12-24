# Zona Zumbi 2

Jogo de tiro em primeira pessoa contra ondas de zumbis, no navegador, feito com [three.js](https://threejs.org/).

## Jogar

O jogo carrega modelos e texturas, então precisa de um servidor local (abrir o `index.html` direto não funciona):

```
python -m http.server
```

Depois abra `http://localhost:8000`. É preciso internet, porque o three.js vem de uma CDN.

Para publicar no GitHub: **Settings > Pages**, branch `main`, pasta raiz.

## Controles

| Ação | Tecla |
|---|---|
| Mover | W A S D ou setas |
| Olhar / atirar / mirar | Mouse / botão esquerdo / botão direito |
| Trocar de arma | 1 a 9, 0 ou roda do mouse |
| Pegar arma | E |
| Recarregar | R |
| Correr / pular | Shift / Espaço |
| Pausar | Esc |

## O que tem

- Mapa de 520 x 520 m com cidade, floresta, neve, pântano e deserto, relevo, lago e estradas.
- 12 armas, com recarga animada própria para cada tipo.
- 7 tipos de zumbi, em ondas cada vez mais difíceis.
- 60 veículos abandonados, construções em que se pode entrar, grama e árvores com vento.
- Ciclo de dia e noite, três níveis de qualidade gráfica (em Configurações).

## Organização

`js/core.js` núcleo, `layout.js` planta do mapa, `terrain.js` terreno, `sky.js` céu e luz, `buildings.js` construções, `vegetation.js` plantas, `vehicles.js` veículos, `zombies.js` zumbis, `weapons.js` armas, `weaponfx.js` tiro e recarga, `fx.js` efeitos, `hud.js` interface, `game.js` regras.

## Créditos

Autores, links e licenças (CC0 e CC BY 4.0) de cada item estão em:
- [armas](assets/armas/CREDITOS.md)
- [ceu](assets/ceu/CREDITOS.md)
- [construcoes](assets/construcoes/CREDITOS.md)
- [sons](assets/sons/CREDITOS.md)
- [terreno](assets/terreno/CREDITOS.md)
- [vegetacao](assets/vegetacao/CREDITOS.md)
- [veiculos/civis](assets/veiculos/civis/CREDITOS.md)
- [veiculos/pesados](assets/veiculos/pesados/CREDITOS.md)
- [zumbis](assets/zumbis/CREDITOS.md)
