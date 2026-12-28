# Wandering Paws

Un petit animal, son chiot Biscuit et un van. Quatre régions à parcourir par la route : prairies, désert, neige, tropiques.
Rendu à l'encre épaisse et aux aplats francs, inspiré du dessin animé de combat. Tout est dessiné par le code : aucune image ni aucun modèle repris d'un autre jeu.

## Lancer

```
node serve.mjs          # puis ouvrir http://localhost:8080/
node --test tests/*.test.mjs
```

Pas d'étape de construction. Il faut un navigateur avec WebGL 2.

## Commandes

| | Clavier | Manette | Tactile |
|---|---|---|---|
| Marcher, conduire | ZQSD ou flèches | stick gauche | pouce gauche |
| Regarder | souris | stick droit | glisser à droite |
| Sauter, ouvrir la voile, freiner | Espace | bouton du bas | bouton rond |
| Agir | E, F, G | autres boutons | boutons à l'écran |

## Où se trouve quoi

- `js/main.js` : boucle, sauvegarde, voyage entre régions, qualité d'image
- `js/world.js`, `scene.js`, `nature.js`, `build.js` : relief, route, végétation, maisons
- `js/mats.js`, `post.js`, `atmos.js` : matières, trait d'encre, lumière, météo
- `js/chars.js`, `face.js` : corps, visages, chiot et bêtes
- `js/anim.js` : démarches, poses, gestes, ressorts
- `js/hero.js`, `folk.js` : le personnage joué, la vie des habitants
- `js/van.js`, `mounts.js`, `physics.js` : van, barque, surf, ski, luge, chameau, téléphérique
- `js/acts.js`, `story.js`, `rules.js`, `data/` : actions, quêtes, règles, contenu
- `js/ui.js`, `icons.js`, `style.css` : interface
- `js/net.js` : jeu à deux. Ne fonctionne que dans la page publiée sur claude.ai

## Limites connues

- Remplacés par plus simple : antialiasing temporel, flou de mouvement, nuages volumétriques, fourrure en couches, relief de parallaxe.
- La physique, les déplacements des habitants, les particules et toutes les animations sont écrits ici, sans Jolt, Recast, Effekseer ni bibliothèque d'animations.
- Le jeu à deux a été essayé avec une salle simulée, pas encore entre deux vrais appareils.
- La fluidité n'a pas été mesurée sur une vraie carte graphique. Le jeu baisse seul la finesse de l'image quand il passe sous 54 images par seconde.

## Licences

three.js r180 (MIT), polices Changa One et Nunito (OFL). Textes de licence dans `vendor/` et `fonts/`.
