#!/usr/bin/env node
/*
 * Met à jour le numéro de version de js/config.js dans toutes les pages.
 *
 * Cloudflare garde js/config.js en cache 4 h : sans numéro dans l'adresse,
 * un changement de configuration met jusqu'à 4 h à arriver chez les streamers.
 * Chaque page charge donc `js/config.js?v=<version>`, où la version est le début
 * de l'empreinte SHA-256 du fichier. Elle change toute seule avec le contenu :
 * il suffit de lancer ce script après chaque modification de js/config.js.
 *
 *   node tools/config-version.mjs           réécrit les pages
 *   node tools/config-version.mjs --check   n'écrit rien, échoue si une page est en retard
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = path.resolve(import.meta.dirname, '..');
const DIRS = ['.', 'overlays'];
// <script src="js/config.js"> ou "../js/config.js", avec ou sans ?v=…
export const CONFIG_SRC = /(src=["'](?:\.\.\/)?js\/config\.js)(?:\?v=[^"']*)?(["'])/g;

export function configVersion() {
  const content = fs.readFileSync(path.join(ROOT, 'js/config.js'));
  return crypto.createHash('sha256').update(content).digest('hex').slice(0, 10);
}

export function pagesLoadingConfig() {
  return DIRS.flatMap((dir) => fs.readdirSync(path.join(ROOT, dir))
    .filter((f) => f.endsWith('.html'))
    .map((f) => path.join(dir, f))
    .filter((f) => /js\/config\.js/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))));
}

/** Renvoie les pages dont l'adresse de js/config.js ne porte pas la bonne version. */
export function updatePages({ write = true } = {}) {
  const v = configVersion();
  const stale = [];
  for (const f of pagesLoadingConfig()) {
    const file = path.join(ROOT, f);
    const html = fs.readFileSync(file, 'utf8');
    const next = html.replace(CONFIG_SRC, `$1?v=${v}$2`);
    if (next !== html) { stale.push(f); if (write) fs.writeFileSync(file, next); }
  }
  return { version: v, stale };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const check = process.argv.includes('--check');
  const { version, stale } = updatePages({ write: !check });
  if (check && stale.length) {
    console.error(`js/config.js a changé : lance node tools/config-version.mjs (version ${version}). Pages en retard :\n  ${stale.join('\n  ')}`);
    process.exit(1);
  }
  console.log(stale.length ? `Version ${version} écrite dans ${stale.length} page(s).` : `Toutes les pages chargent déjà js/config.js?v=${version}.`);
}
