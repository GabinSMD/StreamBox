/* js/config.js est gardé 4 h en cache par Cloudflare : chaque page doit le charger avec ?v=<version>. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, configVersion, pagesLoadingConfig, updatePages } from '../../tools/config-version.mjs';

test('les pages et overlays chargent js/config.js', () => {
  const pages = pagesLoadingConfig();
  assert.ok(pages.length > 50, `seulement ${pages.length} pages trouvées`);
  assert.ok(pages.some((f) => f.startsWith('overlays')), 'aucun overlay trouvé');
});

test('chaque <script> de js/config.js porte un numéro de version', () => {
  for (const f of pagesLoadingConfig()) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const tags = html.match(/<script\b[^>]*js\/config\.js[^>]*>/g) || [];
    assert.ok(tags.length, `${f} : pas de <script> pour js/config.js`);
    for (const tag of tags) assert.match(tag, /js\/config\.js\?v=[0-9a-f]+["']/, `${f} : ${tag}`);
  }
});

test('toutes les pages portent la version actuelle de js/config.js (node tools/config-version.mjs)', () => {
  const { version, stale } = updatePages({ write: false });
  assert.equal(version, configVersion());
  assert.deepEqual(stale, [], `js/config.js a changé : lance « node tools/config-version.mjs » et ajoute les pages (version ${version})`);
});
