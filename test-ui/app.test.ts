// Standards d'interface dans la vraie fenêtre : thème « Selon Windows », raccourcis clavier et journal d'erreurs.
// Lancement : npm run test:ui (sous Linux sans écran : xvfb-run -a npm run test:ui), après npx electron-vite build.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { launchApp, type Harness } from './harness';

describe('interface', { timeout: 180_000 }, () => {
  let harness: Harness;

  before(async () => {
    harness = await launchApp();
    await harness.win.locator('[data-layout="library"]').waitFor({ timeout: 60_000 });
  });

  after(async () => {
    await harness?.close();
  });

  const tone = () => harness.win.evaluate(() => document.documentElement.dataset.tone);
  const background = () =>
    harness.win.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-ink-950').trim());

  test('nouvelle installation : le style suit le mode clair ou sombre de Windows, sans relancer', async () => {
    const { win } = harness;
    await win.emulateMedia({ colorScheme: 'dark' });
    await win.waitForFunction(() => document.documentElement.dataset.tone === 'dark');
    assert.equal(await background(), '#07090d', 'style sombre : Herbe');
    await win.emulateMedia({ colorScheme: 'light' });
    await win.waitForFunction(() => document.documentElement.dataset.tone === 'light');
    assert.equal(await background(), '#f5f7fa', 'style clair : Neige');
  });

  test('un style choisi à la main ne suit plus Windows', async () => {
    const { win } = harness;
    await win.keyboard.press('Control+,');
    await win.locator('[data-layout="settings"]').waitFor();
    await win.locator('button[title="Ocean"]').click();
    await win.emulateMedia({ colorScheme: 'light' });
    await win.waitForTimeout(300);
    assert.equal(await tone(), 'dark');
    // Retour à « Selon Windows ».
    await win.locator('button[title="Match Windows"]').click();
    await win.waitForFunction(() => document.documentElement.dataset.tone === 'light');
    await win.keyboard.press('Escape');
    await win.locator('[data-layout="settings"]').waitFor({ state: 'detached' });
  });

  test('Ctrl+, ouvre et ferme les paramètres ; F1 ouvre et ferme l’aide', async () => {
    const { win } = harness;
    await win.keyboard.press('Control+,');
    await win.locator('[data-layout="settings"]').waitFor();
    await win.keyboard.press('Control+,');
    await win.locator('[data-layout="settings"]').waitFor({ state: 'detached' });
    await win.keyboard.press('F1');
    await win.locator('[data-layout="help"]').waitFor();
    await win.keyboard.press('F1');
    await win.locator('[data-layout="help"]').waitFor({ state: 'detached' });
  });

  test('journal : démarrage et erreurs de la fenêtre dans logs/modding-manager.log, sans jeton', async () => {
    const { win, dir } = harness;
    await win.evaluate(() => console.error('layout test failure ghp_abcdefghijklmnopqrstuvwxyz0123456789'));
    const file = join(dir, 'userData', 'logs', 'modding-manager.log');
    let text = '';
    for (let i = 0; i < 20 && !text.includes('layout test failure'); i += 1) {
      text = await readFile(file, 'utf8').catch(() => '');
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    assert.match(text, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d INFO {2}v\d+\.\d+\.\d+ \[app\] Modding Manager .* started/m);
    assert.match(text, /ERROR v\d+\.\d+\.\d+ \[window\] layout test failure ghp_\*\*\*/);
    assert.ok(!text.includes('abcdefghijklmnop'), 'le jeton est masqué');
  });

  test('Studio : le choix de jouer les tests en arrière-plan est retenu pour le modpack', async () => {
    const { win, dir } = harness;
    const settings = join(dir, 'userData', 'settings.json');
    const stored = JSON.parse(await readFile(settings, 'utf8')) as object;
    await writeFile(settings, JSON.stringify({ ...stored, instancesDir: join(dir, 'Instances') }));
    await win.reload();
    await win.waitForSelector('main');
    await win.locator('nav button', { hasText: 'Studio' }).first().click();
    await win.locator('aside button', { hasText: 'Create Adventure' }).first().click();
    const background = win.getByRole('checkbox', { name: 'In the background' });
    await background.waitFor();
    assert.equal(await background.isChecked(), true, 'en arrière-plan par défaut');
    const saved = async () =>
      (
        JSON.parse(await readFile(join(dir, 'Modpacks', 'Create_Adventure', 'pack.json'), 'utf8')) as {
          backgroundTests?: boolean;
        }
      ).backgroundTests;
    await background.click();
    for (let i = 0; i < 20 && (await saved()) !== false; i += 1) await win.waitForTimeout(100);
    assert.equal(await saved(), false);
    assert.equal(await background.isChecked(), false);
    // Un autre modpack garde son propre choix.
    await win.locator('aside button', { hasText: 'Tech Valley' }).first().click();
    await win.waitForTimeout(300);
    assert.equal(await background.isChecked(), true);
  });

  test('Ctrl+W ferme la fenêtre, l’application reste en arrière-plan', async () => {
    const { app, win } = harness;
    await win.keyboard.press('Control+w');
    await win.waitForTimeout(500);
    const state = await app.evaluate(({ BrowserWindow }) => {
      const window = BrowserWindow.getAllWindows()[0];
      return { exists: Boolean(window), visible: window?.isVisible() ?? false };
    });
    assert.deepEqual(state, { exists: true, visible: false });
  });
});
