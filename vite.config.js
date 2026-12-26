import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const page = (p) => new URL(p, import.meta.url).pathname;
const SITE = 'https://fabienbounoir.github.io/portfolio/';
const PAGES = ['index.html', 'moi/index.html', 'parcours/index.html', 'projets/tamtrambus/index.html', 'projets/muscouns/index.html', 'projets/liftmaster/index.html', 'bureau/index.html'];
// Publiées mais hors de Google : la page de liens mène à mes réseaux perso, je la donne moi-même.
const DISCRETES = ['liens/index.html', '404.html'];
const adresse = (p) => SITE + p.replace(/^\/|index\.html$/g, '');

// Qui je suis, dans le format que lisent les moteurs de recherche (schema.org).
const MOI = {
  '@type': 'Person', '@id': `${SITE}#moi`, name: 'Fabien Bounoir', alternateName: 'bouns', url: SITE,
  jobTitle: 'Développeur full stack et mobile',
  worksFor: { '@type': 'Organization', name: 'Sopra Steria' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Epitech Montpellier' },
  address: { '@type': 'PostalAddress', addressLocality: 'Montpellier', addressCountry: 'FR' },
  knowsAbout: ['JavaScript', 'TypeScript', 'Svelte', 'Angular', 'React Native', 'Expo', 'Swift', 'Three.js', 'Node.js', 'open data', 'temps réel'],
  sameAs: ['https://www.linkedin.com/in/bouns/', 'https://github.com/FabienBounoir'],
};

/** Adresse officielle, aperçu de partage et données structurées, tirés du titre et de la description de la page. */
function referencement(html, chemin) {
  if (DISCRETES.some((p) => chemin.endsWith(p))) html = html.replace('</title>', '</title>\n  <meta name="robots" content="noindex">');
  if (chemin.endsWith('404.html') || chemin.includes('/outils/')) return html;
  const url = adresse(chemin), titre = html.match(/<title>(.*?)<\/title>/)[1], desc = html.match(/name="description" content="(.*?)"/)[1];
  const type = /\/(moi|parcours)\//.test(chemin) ? 'ProfilePage' : 'WebPage';
  const graphe = [
    { '@type': 'WebSite', '@id': `${SITE}#site`, url: SITE, name: 'Fabien Bounoir', inLanguage: 'fr', publisher: { '@id': MOI['@id'] } },
    { '@type': type, '@id': url, url, name: titre, description: desc, inLanguage: 'fr', isPartOf: { '@id': `${SITE}#site` }, [type === 'ProfilePage' ? 'mainEntity' : 'about']: { '@id': MOI['@id'] } },
    MOI,
  ];
  if (url !== SITE) graphe.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Fabien Bounoir', item: SITE }, { '@type': 'ListItem', position: 2, name: titre.split(/ [:|] /)[0], item: url }] });
  return html.replace('</head>', `  <link rel="canonical" href="${url}">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${titre}">
  <meta property="og:description" content="${desc}">
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graphe })}</script>
</head>`);
}

export default defineConfig({
  base: '/portfolio/',
  build: { rolldownOptions: { input: [...PAGES, ...DISCRETES].map(page) } },
  plugins: [
    {
      // <!-- entete --> et <!-- pied --> : le même haut et bas de page partout
      name: 'morceaux',
      transformIndexHtml: { order: 'pre', handler: (html, { path }) => referencement(html.replace(/<!-- (entete|pied|tete) -->/g, (_, n) => readFileSync(page(`src/morceaux/${n}.html`), 'utf8')), path) },
    },
    {
      name: 'plan-du-site',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `  <url><loc>${adresse(p)}</loc></url>`).join('\n')}\n</urlset>\n` });
      },
    },
  ],
});
