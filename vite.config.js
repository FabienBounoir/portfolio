import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const page = (p) => new URL(p, import.meta.url).pathname;

export default defineConfig({
  base: '/portfolio/',
  build: {
    rolldownOptions: {
      input: ['index.html', 'bureau/index.html', 'moi/index.html', 'parcours/index.html', 'projets/tamtrambus/index.html', 'projets/muscouns/index.html', 'projets/liftmaster/index.html', '404.html'].map(page),
    },
  },
  plugins: [
    {
      // <!-- entete --> et <!-- pied --> : le même haut et bas de page partout
      name: 'morceaux',
      transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<!-- (entete|pied|tete) -->/g, (_, n) => readFileSync(page(`src/morceaux/${n}.html`), 'utf8')) },
    },
  ],
});
