import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relay } from '../helpers/relay.mjs';
import { onChat, sanitizeBot } from '../../relay/bot.js';
import { publicPage, sanitizePage } from '../../relay/equipe.js';
import { publicQueue, sanitizeSr, freshQueue } from '../../relay/sr.js';

const EXEMPLE = 'Rejoins le Discord : https://discord.gg/ton-lien';
const cmd = (name, response) => ({ name, response, level: 'everyone', enabled: true });
async function says(cfg, text) {
  const said = [];
  await onChat(cfg, {}, { text, login: 'lou', name: 'Lou', userId: '9', badges: [], messageId: 'm' }, { say: async (t) => { said.push(t); }, changed() {} }, 'streameur');
  return said;
}

test('bot : l’exemple !discord reste muet et caché tant que le vrai lien n’est pas mis', async () => {
  const cfg = sanitizeBot({ enabled: true, commands: [cmd('!discord', EXEMPLE), cmd('!regles', 'Sois sympa')] }, null);
  assert.deepEqual(await says(cfg, '!discord'), []);
  assert.deepEqual(await says(cfg, '!regles'), ['Sois sympa']);
  assert.doesNotMatch((await says(cfg, '!commandes'))[0], /!discord/);
  const page = publicPage(sanitizePage({}, null), cfg, { login: 'streameur' });
  assert.deepEqual(page.commands.map((c) => c.name), ['!regles']);
});

test('bot : une commande !discord personnalisée répond et s’affiche', async () => {
  const cfg = sanitizeBot({ enabled: true, commands: [cmd('!discord', 'Viens : https://discord.gg/abc123')] }, null);
  assert.deepEqual(await says(cfg, '!discord'), ['Viens : https://discord.gg/abc123']);
  assert.match((await says(cfg, '!commandes'))[0], /!discord/);
  assert.equal(publicPage(sanitizePage({}, null), cfg, { login: 'streameur' }).commands.length, 1);
});

test('demandes de musique : la file publique dit si la recherche par titre marche', () => {
  const pub = (source, key) => publicQueue(sanitizeSr({ enabled: true, source }, null), freshQueue(), 'streameur', key).search;
  assert.equal(pub('youtube', false), false); assert.equal(pub('youtube', true), true); assert.equal(pub('spotify', false), true);
});

test('demandes de musique sans clé YouTube : le bot ne propose pas de titre', async () => {
  const R = await relay(); const S = await R.login('a');
  await R.req('PUT', '/me/sr', { enabled: true }, { token: S });
  await R.chat('300', 'lou', '!sr');
  const said = JSON.stringify(R.state.said);
  assert.match(said, /lien YouTube/); assert.doesNotMatch(said, /titre/);
});
