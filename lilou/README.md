# Lilou et le chemin de l’étang

Jeu d’aventure 3D dans le navigateur. Lilou, une petite loutre, s’est endormie pour l’hiver ; le dégel l’a emportée jusqu’à la mer. Elle remonte lagon, abysses, estuaire, fleuve et rivière pour retrouver son étang et sa sœur Noisette, avec Pim, une petite lanterne vivante.

10 niveaux, 10 prédateurs de plus en plus grands (du fugu de 2,4 m à l’Ancien), 30 étoiles, 30 souvenirs, 6 écharpes, un prologue et un épilogue.

## Jouer

Le jeu n’a ni compilation ni dépendance à installer. Il lui faut seulement un serveur de fichiers, car le navigateur refuse les modules ouverts directement depuis le disque :

```
cd lilou
python3 -m http.server 8123
```

puis ouvrir <http://localhost:8123>. WebGL 2 est nécessaire.

| | Clavier et souris | Manette | Tactile |
|---|---|---|---|
| Nager | ZQSD, WASD ou flèches | stick gauche | manche à gauche |
| Regarder | souris | stick droit | glisser à droite |
| Monter, descendre | Espace, C | A, B | flèches |
| Roulade, puis sprint | Maj | RT ou RB | double chevron |
| Bulle | clic ou E | X ou LT | bulle |
| Pause, passer une scène | Échap | Start | bouton |

La progression est gardée dans le navigateur (`localStorage`, clé `lilou-v1`).

## Organisation

- `js/main.js` : application, caméra, écrans, qualité adaptative
- `js/game.js` : règles d’un niveau ; `js/levels.js` : les 10 niveaux en données
- `js/otter.js`, `js/predator.js`, `js/fauna.js` : Lilou, prédateurs, vie marine
- `js/world.js`, `js/props.js`, `js/fx.js` : terrain, eau, décor, particules
- `js/materials.js`, `js/post.js` : rendu dessiné et effets d’image
- `js/audio.js` : musique et bruitages, entièrement synthétisés
- `js/cine.js` : prologue et épilogue
- `tools/modeling` : scripts qui génèrent les modèles ; `tools/dev` : essais automatiques

## Essais

Serveur lancé sur le port 8123, avec Playwright disponible :

```
node tools/dev/auto.js 4        # termine le niveau 4 en pilote automatique
node tools/dev/flux.js a        # fin de niveau, suite, sauvegarde
node tools/dev/flux.js b        # KO, réapparition, épilogue, carte
node tools/dev/reel.js x.png    # parcours réel au clavier (ou « tactile »)
```

## Crédits

Modèles, animations, musique et code créés pour ce jeu. Textures d’origine : [Poly Haven](https://polyhaven.com) (CC0). Moteur : [three.js](https://threejs.org) (MIT). Polices : Lilita One et Nunito (OFL).
