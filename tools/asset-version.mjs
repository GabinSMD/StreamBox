#!/usr/bin/env node
/*
 * Met à jour le numéro de version des fichiers JS et CSS du site dans leurs adresses.
 *
 * Cloudflare garde les fichiers js/*.js et css/*.css en cache 4 h : sans numéro dans
 * l'adresse, une correction met jusqu'à 4 h à arriver chez les streamers (overlays OBS
 * compris). Chaque page charge donc `js/sb.js?v=<version>`, `css/site.css?v=<version>`…,
 * où la version est le début de l'empreinte SHA-256 du fichier. Elle change toute seule
 * avec le contenu : il suffit de lancer ce script après chaque modification d'un fichier
 * JS ou CSS. Les pages HTML, elles, ne restent que 10 min en cache.
 *
 * Les adresses écrites dans le JavaScript (js/sb.js charge ../js/obs.js) sont versionnées
 * aussi : les fichiers JS et CSS sont traités d'abord, puis les pages.
 *
 *   node tools/asset-version.mjs           réécrit les fichiers
 *   node tools/asset-version.mjs --check   n'écrit rien, échoue si un fichier est en retard
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = path.resolve(import.meta.dirname, '..');
const PAGE_DIRS = ['.', 'overlays'];
const ASSET_DIRS = ['js', 'css'];
// "js/sb.js", '../css/site.css'…, avec ou sans ?v=…, entre deux guillemets identiques
export const ASSET_REF = /(["'])((?:\.\.\/)*(?:js|css)\/[\w./-]+\.(?:js|css))(?:\?v=[^"'#]*)?\1/g;

export const hash = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 10);

/** Ajoute ?v=<versionOf(chemin depuis la racine)> à chaque adresse locale de fichier JS ou CSS. */
export function versionRefs(text, versionOf) {
  return text.replace(ASSET_REF, (_, q, ref) => `${q}${ref}?v=${versionOf(ref.replace(/^(\.\.\/)+/, ''))}${q}`);
}

const list = (dirs, ext) => dirs.flatMap((dir) => fs.readdirSync(path.join(ROOT, dir))
  .filter((f) => ext.test(f))
  .map((f) => path.join(dir, f)));

export const pages = () => list(PAGE_DIRS, /\.html$/);

/** Renvoie les fichiers dont une adresse de fichier JS ou CSS ne porte pas la bonne version. */
export function updateFiles({ write = true } = {}) {
  const content = new Map();
  const read = (f) => {
    if (!content.has(f)) {
      const file = path.join(ROOT, f);
      if (!fs.existsSync(file)) throw new Error(`fichier introuvable : ${f}`);
      content.set(f, fs.readFileSync(file, 'utf8'));
    }
    return content.get(f);
  };
  const rewrite = (f) => {
    const before = read(f);
    content.set(f, versionRefs(before, (ref) => hash(read(ref))));
    return content.get(f) !== before;
  };

  // Un fichier JS qui en charge un autre change d'empreinte quand il est réécrit :
  // on recommence jusqu'à ce que plus rien ne bouge.
  const assets = list(ASSET_DIRS, /\.(js|css)$/);
  for (let pass = 0; assets.map(rewrite).some(Boolean); pass++) {
    if (pass > assets.length) throw new Error('références circulaires entre fichiers JS ou CSS');
  }
  pages().forEach(rewrite);

  const stale = [...content].filter(([f, text]) => text !== fs.readFileSync(path.join(ROOT, f), 'utf8')).map(([f]) => f);
  if (write) for (const f of stale) fs.writeFileSync(path.join(ROOT, f), content.get(f));
  return { stale };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const check = process.argv.includes('--check');
  const { stale } = updateFiles({ write: !check });
  if (check && stale.length) {
    console.error(`Des fichiers JS ou CSS ont changé : lance node tools/asset-version.mjs. Fichiers en retard :\n  ${stale.join('\n  ')}`);
    process.exit(1);
  }
  console.log(stale.length ? `Versions écrites dans ${stale.length} fichier(s).` : 'Toutes les adresses portent déjà la bonne version.');
}
