// Bouton « Buy Me a Coffee » : seul le compte GitHub du propriétaire peut le masquer, et le choix est commun à
// toutes les applications de WolfGang-PRoxa du PC (soutien.json du dossier commun).
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, afterEach, before, describe, it } from 'node:test';
import { setGitHubApiOverride } from '../src/core/githubEnv';
import { isOwnerToken, setOwnerCheck, setSupportHidden, supportStatus } from '../src/core/support';
import { SUPPORT_URL } from '../src/shared/config';
import { startFakeGitHub, type FakeGitHub } from './support/fakeGitHub';
import { tempDir } from './support/fixtures';

describe('bouton de soutien', () => {
  let root: { dir: string; cleanup: () => Promise<void> };
  let github: FakeGitHub;
  const prefFile = () => join(root.dir, 'soutien.json');

  before(async () => {
    root = await tempDir();
    process.env.WOLFGANG_PROXA_DIR = root.dir;
    github = await startFakeGitHub();
    setGitHubApiOverride(github.apiBase);
  });

  after(async () => {
    setOwnerCheck(null);
    setGitHubApiOverride(null);
    delete process.env.WOLFGANG_PROXA_DIR;
    await github.close();
    await root.cleanup();
  });

  afterEach(() => setOwnerCheck(null));

  it('reconnaît le propriétaire à l’identifiant que GitHub donne pour le jeton, jamais hors ligne', async () => {
    setGitHubApiOverride('http://127.0.0.1:9/repos/o/r');
    try {
      assert.equal(await isOwnerToken('owner'), false);
    } finally {
      setGitHubApiOverride(github.apiBase);
    }
    // L'échec n'est pas gardé : reconnu dès que GitHub répond.
    assert.equal(await isOwnerToken('owner'), true);
    assert.equal(await isOwnerToken('someone-else'), false);
  });

  it('laisse le bouton affiché et le réglage absent pour un autre utilisateur, même si le fichier le masque', async () => {
    setOwnerCheck(async () => false);
    await writeFile(prefFile(), JSON.stringify({ masque: true }));
    assert.deepEqual(await supportStatus(), { url: SUPPORT_URL, hidden: false, canHide: false });
    await assert.rejects(setSupportHidden(true));
  });

  it('suit le choix commun pour le propriétaire, et l’enregistre pour les autres applications', async () => {
    setOwnerCheck(async () => true);
    await writeFile(prefFile(), JSON.stringify({ masque: true, autre: 1 }));
    assert.deepEqual(await supportStatus(), { url: SUPPORT_URL, hidden: true, canHide: true });

    assert.equal((await setSupportHidden(false)).hidden, false);
    const saved = JSON.parse(await readFile(prefFile(), 'utf8')) as Record<string, unknown>;
    assert.equal(saved.masque, false);
    assert.equal(saved.autre, 1);
    assert.equal(typeof saved.modifie, 'string');

    assert.equal((await setSupportHidden(true)).hidden, true);
  });

  it('affiche le bouton tant que rien n’est enregistré', async () => {
    setOwnerCheck(async () => true);
    process.env.WOLFGANG_PROXA_DIR = join(root.dir, 'vide');
    try {
      assert.deepEqual(await supportStatus(), { url: SUPPORT_URL, hidden: false, canHide: true });
    } finally {
      process.env.WOLFGANG_PROXA_DIR = root.dir;
    }
  });
});
