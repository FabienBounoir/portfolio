# Portfolio

Le site de Fabien Bounoir : https://fabienbounoir.github.io/portfolio/

```bash
npm install
npm run dev      # http://localhost:5173/portfolio/
npm test         # compteur de répétitions
npm run build    # dans dist/
```

Un push sur `main` construit et publie le site (branche `gh-pages`).

| Chemin | Rôle |
|---|---|
| `index.html`, `src/accueil.js` | L'accueil. Images fixes par défaut ; sur un ordinateur capable, `src/voyage.js` les remplace par la scène, où la caméra suit le défilement |
| `projets/`, `parcours/`, `moi/`, `liens/` | Pages simples, sans 3D. Tous les textes sont ici et dans l'accueil, et seulement ici |
| `bureau/`, `src/bureau.js` | Le bureau 3D à explorer. Ses panneaux lisent les pages simples (`data-panneau`, `.propos`) |
| `src/theatre.js` | Le rendu commun aux deux : qualité selon la machine, jour et nuit, clics |
| `src/scene/` | La scène, modelée en code avec Three.js : décor, matières, objets animés, et Milo. Aucun modèle ni texture importés |
| `src/oeufs.js` | Les secrets et leur carnet |
| `src/reseau.js`, `src/led.js` | Trams en direct et prochains passages, depuis l'API de TamTramBus |
| `src/repetitions.js` | Compteur de Muscouns, porté du Swift |
| `src/atelier.js` | Simulation de LiftMaster |
| `src/morceaux/` | Haut, bas et `<head>` communs |
| `vite.config.js` | Aussi le référencement : adresse officielle, aperçu de partage, données structurées et `sitemap.xml`. Une nouvelle page s'ajoute à `PAGES` |

Les images de `public/img/` tirées de la scène se refont avec `node outils/rendre.mjs`, serveur de développement lancé.

Données de transport : Montpellier Méditerranée Métropole et TaM, open data.
