/* Les fichiers JS et CSS sont gardés 4 h en cache par Cloudflare : chaque adresse locale doit porter ?v=<version>. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, hash, pages, updateFiles, versionRefs } from '../../tools/asset-version.mjs';

test('versionRefs versionne les adresses locales et seulement elles', () => {
  const v = (ref) => `<${ref}>`;
  assert.equal(versionRefs('<script src="js/sb.js"></script>', v), '<script src="js/sb.js?v=<js/sb.js>"></script>');
  assert.equal(versionRefs('<link href=\'../css/overlay.css?v=old\'>', v), '<link href=\'../css/overlay.css?v=<css/overlay.css>\'>');
  assert.equal(versionRefs("new URL('../js/obs.js', location.href)", v), "new URL('../js/obs.js?v=<js/obs.js>', location.href)");
  assert.equal(versionRefs('src="../js/vendor/qrcode.js"', v), 'src="../js/vendor/qrcode.js?v=<js/vendor/qrcode.js>"');
  for (const keep of [
    '<script src="https://cdnjs.cloudflare.com/ajax/libs/socket.io/2.3.0/socket.io.js"></script>',
    '<img src="img/logo.png">',
    "fetch('js/i18n/fr.json')",
    "name: 'tmi.js'",
    '"js/sb.js\'',
  ]) assert.equal(versionRefs(keep, v), keep);
});

test('les pages et overlays chargent leurs fichiers JS et CSS avec ?v=', () => {
  const list = pages();
  assert.ok(list.length > 50, `seulement ${list.length} pages trouvées`);
  assert.ok(list.some((f) => f.startsWith('overlays')), 'aucun overlay trouvé');
  let count = 0;
  for (const f of list) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const [, url] of html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/g)) {
      if (/^(https?:)?\/\//.test(url)) continue;
      count++;
      assert.match(url, /\?v=[0-9a-f]{10}$/, `${f} : ${url}`);
    }
  }
  assert.ok(count > 300, `seulement ${count} adresses locales trouvées`);
});

test('js/sb.js charge js/obs.js avec la version actuelle', () => {
  const sb = fs.readFileSync(path.join(ROOT, 'js/sb.js'), 'utf8');
  const obs = fs.readFileSync(path.join(ROOT, 'js/obs.js'), 'utf8');
  assert.ok(sb.includes(`'../js/obs.js?v=${hash(obs)}'`));
});

test('toutes les adresses portent la version actuelle (node tools/asset-version.mjs)', () => {
  const { stale } = updateFiles({ write: false });
  assert.deepEqual(stale, [], 'des fichiers JS ou CSS ont changé : lance « node tools/asset-version.mjs » et ajoute les fichiers modifiés');
});
