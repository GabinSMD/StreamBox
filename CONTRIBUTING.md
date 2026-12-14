# Contribuer à StreamBox

Merci de vouloir aider ! **Toute contribution est la bienvenue**, et pas besoin de savoir coder pour aider.

## Plutôt une suggestion qu'un fork

La licence (AGPL-3.0) autorise les forks, et c'est voulu. Mais si tu veux une fonction, **propose-la ici ou contribue directement au dépôt principal** :

- une seule version commune, c'est une version mieux maintenue et plus sûre ;
- chaque amélioration profite à tous les streamers ;
- plusieurs copies qui divergent, c'est des bugs corrigés à moitié et du travail fait en double.

## Comment aider

| Tu veux… | Fais ceci |
|---|---|
| Proposer une idée | [Ouvre une suggestion](../../issues/new?template=suggestion.md), même en deux phrases. |
| Signaler un bug | [Ouvre un rapport de bug](../../issues/new?template=bug.md), avec ce que tu as fait, ce qui s'est passé et une capture si possible. |
| Corriger ou ajouter du code | Ouvre une pull request sur `main` (voir plus bas). Pour un gros changement, ouvre d'abord une issue pour en discuter. |

## Lancer le projet en local

```bash
git clone https://github.com/GabinSMD/StreamBox.git
```
```bash
cd StreamBox
```
```bash
python3 -m http.server 8000
```

Ouvre ensuite http://localhost:8000. Les overlays ont un mode démo : ajoute `?demo=1` à leur adresse.

Pour le relais (comptes, bot, subathon, demandes de musique), voir [`relay/README.md`](relay/README.md) : `wrangler dev` dans `relay/`.

## Règles du code

- **Site 100 % statique** : HTML, CSS et JavaScript, sans framework ni étape de build. Les overlays doivent aussi marcher dans OBS.
- **Le français d'abord** pour l'interface et les commentaires. Écris des phrases simples, comme pour un streamer qui n'est pas développeur.
- **Pas de `innerHTML` avec des données venant du chat ou des viewers** : utilise `textContent`.
- **Sécurité** : ne mets jamais un jeton dans le code. Les jetons des streamers restent chiffrés sur le relais, et chaque overlay ne reçoit que ceux dont il a besoin (`NEEDS` dans `relay/worker.js`).
- **Un nouvel outil** s'ajoute dans `js/tools.js` (champs du configurateur), avec un overlay dans `overlays/` qui sait tourner en `?demo=1`. Après avoir ajouté ou renommé un champ, lance `node tools/relay/tool-keys.mjs` : le relais n'enregistre que les champs listés dans `relay/tool-keys.js`.
- **Après chaque modification d'un fichier JS ou CSS** (`js/`, `css/`), lance `node tools/asset-version.mjs` et ajoute les fichiers modifiés. Cloudflare garde ces fichiers 4 h en cache : chaque page les charge avec un numéro de version (`js/sb.js?v=…`, le début de l'empreinte du fichier), et c'est ce numéro qui force les navigateurs et OBS à prendre la nouvelle version. Les adresses écrites dans le JavaScript (`js/sb.js` charge `../js/obs.js?v=…`) sont versionnées aussi. Une nouvelle page, un nouvel overlay ou un nouveau script passe aussi par ce script. `npm test` échoue si un fichier est en retard.
- **Un overlay qui lit Twitch** ne reçoit pas le jeton du streamer s'il peut s'en passer : le relais s'abonne aux événements et fait les lectures pour lui (`OV_TWITCH` dans `relay/worker.js`).
- Teste ta modification (mode démo, et vrai chat si possible), lance `npm test`, et décris ce que tu as testé dans la pull request.

## Tests

Les tests tournent tout seuls sur chaque pull request (GitHub Actions). Pour les lancer chez toi (Node 22) :

```bash
npm install
npx playwright install chromium
npm test
```

- `tests/relay/` : le vrai relais (`relay/worker.js`) dans Node, avec un faux Cloudflare (Durable Objects, WebSockets) et un faux Twitch, Discord et YouTube. Rien ne sort sur Internet. Le harnais est dans `tests/helpers/relay.mjs`.
- `tests/site/statique.test.mjs` : syntaxe de tous les scripts, variables des traductions, registre des outils, `relay/tool-keys.js` à jour, aperçus, aucun secret dans le dépôt.
- `tests/site/asset-version.test.mjs` : chaque page charge ses fichiers JS et CSS locaux avec `?v=…` et la version actuelle de chaque fichier.
- `tests/site/navigateur.test.mjs` : Chromium ouvre chaque overlay en démo, chaque page et chaque configurateur, et vérifie qu'un événement de test ne change ni l'état ni ce qui est enregistré.

`npm run test:relais` ou `npm run test:site` pour n'en lancer qu'une partie.

## Traductions

Écris les textes en français dans le code, comme d'habitude : ils sont traduits à l'affichage grâce à
`js/i18n/en.json` et `js/i18n/es.json`. Pour ajouter les traductions de tes nouveaux textes (ou une langue),
voir [tools/i18n/README.md](tools/i18n/README.md). Les messages du chat et ce que tapent les viewers ne
doivent jamais être traduits : mets `data-i18n-skip` sur l'élément qui les contient.

## Licence

En contribuant, tu acceptes que ta contribution soit publiée sous la licence du projet, [GNU AGPL-3.0](LICENSE).

---

StreamBox est fait par [Igatax (Gabin SIMOND)](https://gabin-simond.fr), inspiré par PiRDub.
