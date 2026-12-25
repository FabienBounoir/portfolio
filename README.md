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
| `index.html`, `projets/`, `parcours/` | Pages simples, sans 3D. Tous les textes sont ici, et seulement ici |
| `bureau/`, `src/bureau.js` | Le bureau 3D. Ses panneaux lisent les pages simples (`data-panneau`, `#autres`, `#contact`) |
| `src/scene.js` | La pièce, modelée en code avec Three.js : aucun modèle ni texture importés |
| `src/reseau.js` | Trams en direct, depuis l'API de TamTramBus. `src/lignes.json` : tracés simplifiés |
| `src/repetitions.js` | Compteur de Muscouns, porté du Swift |
| `src/atelier.js` | Simulation de LiftMaster |
| `src/morceaux/` | Haut, bas et `<head>` communs |

`public/img/bureau-*.webp`, `atelier.webp` et `partage.jpg` sont des rendus de la scène : à refaire si elle change.

Données de transport : Montpellier Méditerranée Métropole et TaM, open data.
