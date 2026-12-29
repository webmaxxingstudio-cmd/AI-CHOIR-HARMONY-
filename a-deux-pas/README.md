# À deux pas

La petite application des couples à distance : messages, photos, distance, retrouvailles, un animal élevé à deux et six jeux à partager, dont votre appartement de rêve. En 3D, sur téléphone et ordinateur.

## Ce qu'il y a dedans

- **Accueil** : vos deux personnages sur la planète, les kilomètres et l'heure de chacun, le compte à rebours des retrouvailles, les jours ensemble et à distance, les prochains anniversaires, une question du jour, et des bisous, câlins et pensées à envoyer.
- **Messages** : texte, photos, vocaux, autocollants avec vos têtes, réactions, réponses.
- **Animal** : un compagnon à nourrir, laver, câliner, faire jouer et habiller. Vous gagnez des cœurs en vous en occupant tous les deux.
- **Jeux** : bataille de neige, minigolf, luge, crêperie à deux, dessine et devine. En direct ensemble ou, si l'autre dort, contre un robot (pour le dessin : laisse-lui un dessin à deviner).
- **Notre appart** (dans Jeux) : salon, cuisine, chambre, salle de bain et balcon à meubler ensemble, avec 83 meubles et objets à placer, tourner et recolorer, des murs et des sols à choisir, et vos photos dans les cadres. En mode « Vivre », vos personnages s'y promènent, s'assoient, cuisinent, dorment, et votre animal aussi. Tout reste en place et se voit en direct chez l'autre.
- **Vos personnages** : deux looks déjà prêts, ou à composer soi-même dans le profil.
- **Nous** : dates, album, lettres à ouvrir un jour précis, liste d'envies, réglages.

## La lancer chez soi

Pour l'essayer sur ton ordinateur. Il faut [Node.js](https://nodejs.org) 22.13 ou plus récent.

```sh
cd a-deux-pas
npm install
npm start
```

Ouvre `http://localhost:3000`, choisis « Créer notre espace », puis envoie le lien d'invitation à ta moitié. Pour qu'il marche depuis un autre appareil, le serveur doit être en ligne (voir ci-dessous).

## La mettre en ligne pour vous deux, sans Claude

Un seul de vous deux s'en occupe, une seule fois. L'autre ouvre simplement le lien d'invitation : aucun compte à créer.

### Le plus simple : Cloudflare (offre gratuite)

[![Mettre en ligne sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/webmaxxingstudio-cmd/AI-CHOIR-HARMONY-/tree/main/a-deux-pas)

1. Touche le bouton, crée un compte Cloudflare et relie ton compte GitHub.
2. Laisse les réglages proposés et lance la mise en ligne.
3. Ouvre l'adresse obtenue (elle finit par `workers.dev`), choisis « Créer notre espace », puis envoie le lien d'invitation.

L'offre gratuite donne 5 Go de stockage (l'application en utilise 4 au plus pour les photos et vocaux) et bien plus d'échanges par jour qu'un couple n'en fait. Si une limite est atteinte, ça se met en pause jusqu'au lendemain. Réglages : `wrangler.jsonc`. À la main : `npm install`, `npx wrangler login`, `npm run deploy`. Pour essayer chez soi : `npm run dev`.

### Sur ton propre serveur

Il faut un hébergement qui garde un programme Node allumé, avec un **disque qui persiste** et une adresse en **HTTPS** (sans HTTPS : pas de vocaux, de notifications ni d'installation).

- **Avec Docker** (petit serveur, NAS…) : `docker build -t a-deux-pas . && docker run -d -p 3000:3000 -v a-deux-pas:/data a-deux-pas`, derrière un proxy HTTPS comme Caddy.
- **Avec Render** : « New > Blueprint », choisis ce dépôt et indique `a-deux-pas/render.yaml` comme fichier. Le disque demande une offre payante. Sans disque, tout s'efface à chaque redémarrage.

Une fois l'espace créé, mets `MAX_ROOMS=1` : personne d'autre ne pourra en créer un chez vous.

Réglages de cette version :

| Réglage | Rôle | Par défaut |
| --- | --- | --- |
| `PORT` | port du serveur | 3000 |
| `DATA_DIR` | dossier des données, à sauvegarder | `./data` |
| `MAX_ROOMS` | nombre de couples acceptés | 500 |
| `ROOM_MB` | place pour les photos et vocaux d'un couple, en Mo | 2000 |
| `PUSH_CONTACT` | contact transmis aux services de notification, par exemple `mailto:toi@exemple.fr` | adresse d'exemple |

**Téléphones acceptés** : iPhone et iPad sous iOS 15.4 ou plus, Android avec Chrome à jour. Sans 3D sur l'appareil, les messages, photos et dates marchent quand même.

**Sur le téléphone** : ouvre l'adresse puis « Ajouter à l'écran d'accueil ». Sur iPhone, c'est obligatoire pour recevoir les notifications. Active-les ensuite dans Nous > Réglages.

## Votre code, votre clé

Le code de 20 caractères ouvre et déchiffre tout. Gardez-le chacun en lieu sûr : perdu sur tous vos appareils, il est irrécupérable, et quiconque l'a peut tout lire et écrire.

Messages, photos, vocaux, dates et lettres sont chiffrés sur vos appareils avant d'être envoyés. Le serveur voit seulement quand vous êtes connectés, le nombre et la taille des envois, et leur type (« photo », « message »). Une lettre datée est cachée par l'application jusqu'au jour dit ; quelqu'un de très bricoleur pourrait la lire avant sur son propre appareil.

## Pour bricoler

- `npm test` : règles des jeux, appartement, dates, animal et serveur.
- `server.js` et `cloudflare/serveur.js` : les deux versions du petit serveur, aux mêmes règles.
- `public/` : l'application, sans étape de construction (Three.js est fourni dans `public/vendor`).
- `blender/build.sh` : refabrique les personnages et les décors (modelés par script, nettoyés avec Blender) vers `public/assets/models.js`.
- `node tools/icones.mjs` : redessine les icônes (demande Playwright).

Three.js (licence MIT), TweetNaCl (domaine public), polices Fredoka et Nunito (licence OFL).
