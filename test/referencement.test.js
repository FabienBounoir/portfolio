import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'vite';

test('chaque page a un titre, une description, une adresse officielle et des données lisibles par Google', async () => {
  const { output } = await build({ logLevel: 'silent', build: { write: false } });
  const plan = String(output.find((f) => f.fileName === 'sitemap.xml').source), vus = new Set();
  for (const f of output.filter((f) => f.fileName.endsWith('.html'))) {
    const html = String(f.source), un = (re) => { const m = [...html.matchAll(re)]; assert.equal(m.length, 1, `${f.fileName} : ${re}`); return m[0][1]; };
    un(/<h1[^>]*>(.*?)<\/h1>/gs);
    if (/^(404|liens)/.test(f.fileName)) { assert.match(html, /content="noindex"/); assert.doesNotMatch(plan, /404|liens/); continue; }
    if (!f.fileName.startsWith('moi')) assert.doesNotMatch(html, /instagram|twitch\.tv|youtube|x\.com\/|discord\.gg|\/liens\//i, `${f.fileName} : réseaux perso`);
    assert.doesNotMatch(html, /noindex/);
    const titre = un(/<title>(.*?)<\/title>/g), desc = un(/name="description" content="(.*?)"/g), url = un(/rel="canonical" href="(.*?)"/g);
    assert.ok(titre.length <= 65 && desc.length >= 100 && desc.length <= 165, `${f.fileName} : longueurs ${titre.length} et ${desc.length}`);
    for (const x of [titre, desc, url]) { assert.ok(!vus.has(x), `en double : ${x}`); vus.add(x); }
    assert.ok(plan.includes(`<loc>${url}</loc>`), url);
    for (const [, j] of html.matchAll(/ld\+json">(.*?)<\/script>/gs)) JSON.parse(j);
  }
});
