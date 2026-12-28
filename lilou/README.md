# Lilou et le chemin de l’étang

Jeu d’aventure 3D dans le navigateur. Lilou, une petite loutre, s’est endormie pour l’hiver ; le dégel l’a emportée jusqu’à la mer. Elle remonte lagon, abysses, estuaire, fleuve et rivière pour retrouver son étang et sa sœur Noisette, avec Pim, une petite lanterne vivante.

Dans le Livre II, c’est Noisette qui ne se réveille plus : un Cauchemar a soufflé les lampions de rêve. Lilou et Pim partent les rallumer à travers un marais, un désert, une forêt, des grottes et un lac d’altitude, tantôt à la nage, tantôt au galop.

15 niveaux, 15 prédateurs de plus en plus grands (du fugu de 2,4 m au Cauchemar de 40 m), 45 étoiles, 45 souvenirs, un prologue et deux épilogues.

Le duo gagne de l’expérience (étapes, objectifs, esquives, trésors) et monte jusqu’au niveau 20 :

- 8 tenues pour Lilou et 6 pour Pim, chacune avec un avantage ; 8 écharpes à gagner avec les étoiles ;
- 3 pouvoirs contre les monstres : Éclat de Pim (niveau 2), Bulle-bouclier (niveau 5), Manteau d’eau (niveau 9) ;
- des atouts permanents, comme un cœur de plus ou le double saut.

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
| À terre : courir, sauter, rouler | mêmes touches, Espace, Maj | mêmes boutons | mêmes boutons |
| Pouvoirs 1, 2, 3 | touches 1, 2, 3 | Y, LB, croix haut | trois pastilles |
| Pause, passer une scène | Échap | Start | bouton |

La progression est gardée dans le navigateur (`localStorage`, clé `lilou-v1`).

## Organisation

- `js/main.js` : application, caméra, écrans, qualité adaptative
- `js/game.js` : règles d’un niveau ; `js/levels.js` : les 15 niveaux en données
- `js/otter.js`, `js/predator.js`, `js/fauna.js` : Lilou, prédateurs, vie marine
- `js/progres.js` : expérience, tenues, pouvoirs et atouts
- `js/world.js`, `js/props.js`, `js/fx.js` : terrain, eau, décor, particules
- `js/materials.js`, `js/post.js` : rendu dessiné et effets d’image
- `js/audio.js` : musique et bruitages, entièrement synthétisés
- `js/cine.js` : prologue et épilogues
- `tools/modeling` : scripts qui génèrent les modèles ; `tools/dev` : essais automatiques

## Essais

Serveur lancé sur le port 8123, avec Playwright disponible :

```
node tools/dev/auto.js 4        # termine le niveau 4 en pilote automatique
node tools/dev/flux.js a        # fin de niveau, suite, sauvegarde
node tools/dev/flux.js b        # KO, réapparition, épilogue, carte
node tools/dev/errance.js "11 12"  # commandes au hasard, cherche les anomalies
node tools/dev/pouvoirs.js x.png # pouvoirs au clavier, reprise d’une ancienne sauvegarde
node tools/dev/terre.js x.png 12 # course, saut et roulade sur la terre ferme
node tools/dev/reel.js x.png    # parcours réel au clavier (ou « tactile »)
```

## Crédits

Modèles, animations, musique et code créés pour ce jeu. Textures d’origine : [Poly Haven](https://polyhaven.com) (CC0). Moteur : [three.js](https://threejs.org) (MIT). Polices : Lilita One et Nunito (OFL).
