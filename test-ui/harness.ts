// Préparation commune des tests de l'interface : un faux GitHub avec des modpacks publiés, un dossier des contenus
// (Studio) et des réglages déjà choisis, puis l'application lancée dans Electron (playwright-core).
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { rm } from 'node:fs/promises';
import { _electron, type ElectronApplication, type Page } from 'playwright-core';
import { setGitHubApiOverride } from '../src/core/githubEnv';
import { StudioService } from '../src/core/studio/service';
import { startFakeGitHub, type FakeGitHub } from '../test/support/fakeGitHub';
import { makeInstance, tempDir } from '../test/support/fixtures';

export const root = resolve(import.meta.dirname, '..');
const electronPath = createRequire(import.meta.url)('electron') as unknown as string;

const PACKS = [
  { name: 'Create Adventure', loader: 'forge-47.4.0', game: '1.20.1', mods: 6 },
  { name: 'Skyblock Builders', loader: 'fabric-0.16.10', game: '1.21.1', mods: 4 },
  { name: 'Horror Nights', loader: 'neoforge-21.1.90', game: '1.21.1', mods: 5 },
  { name: 'Tech Valley', loader: 'forge-47.4.0', game: '1.20.1', mods: 3 },
];

export interface Harness {
  app: ElectronApplication;
  win: Page;
  github: FakeGitHub;
  dir: string;
  close(): Promise<void>;
}

/** Faux GitHub, dossier des contenus avec quatre modpacks publiés, réglages, puis la fenêtre de l'application. */
export async function launchApp({ language = 'en' }: { language?: 'en' | 'fr' } = {}): Promise<Harness> {
  const github = await startFakeGitHub();
  setGitHubApiOverride(github.apiBase);
  const temp = await tempDir('mm-ui-');
  const dir = temp.dir;
  const workspace = join(dir, 'Modpacks');
  const instances = join(dir, 'Instances');
  const userData = join(dir, 'userData');

  const service = new StudioService({
    getWorkspaceDir: () => workspace,
    defaultWorkspaceDir: workspace,
    getAppSettings: async () => ({ role: 'publisher', repo: { owner: 'o', name: 'r' } }),
    getCredential: async () => ({ token: 'test-token', source: 'env' }),
    trashItem: (path) => rm(path, { recursive: true, force: true }),
  });
  const signal = new AbortController().signal;
  for (const pack of PACKS) {
    await makeInstance(instances, pack.name, {
      gameVersion: pack.game,
      loader: pack.loader,
      mods: Array.from({ length: pack.mods }, (_, i) => ({
        file: `mod-${i}-1.0.jar`,
        addonId: 100 + i,
        name: `Mod ${i}`,
      })),
    });
    const folder = await service.createPack(pack.name);
    await service.zipInstance(folder, join(instances, pack.name), false, () => {}, signal);
  }
  const plan = (await service.freshPlan()).view;
  const published = await service.publish(plan.fingerprint, () => {}, signal);
  if (!published.ok) throw new Error(published.error);
  setGitHubApiOverride(null);

  await mkdir(userData, { recursive: true });
  await writeFile(
    join(userData, 'settings.json'),
    JSON.stringify({
      language,
      role: 'publisher',
      repo: { owner: 'o', name: 'r' },
      workspaceDir: workspace,
      lastView: 'library',
      lastRunVersion: JSON.parse(await (await import('node:fs/promises')).readFile(join(root, 'package.json'), 'utf8'))
        .version,
      backgroundHintShown: true,
      shortcutPrompted: true,
      autoUpdate: false,
      autoUpdatePacks: false,
      launchAtStartup: false,
    }),
  );

  const app = await _electron.launch({
    executablePath: electronPath,
    args: [root, '--no-sandbox', `--user-data-dir=${userData}`],
    cwd: root,
    colorScheme: null as unknown as 'dark',
    env: {
      ...process.env,
      MM_GITHUB_API: github.apiBase,
      APPDATA: join(dir, 'AppData', 'Roaming'),
      LOCALAPPDATA: join(dir, 'AppData', 'Local'),
      WOLFGANG_PROXA_DIR: join(dir, 'wolfgang-proxa'),
    },
  });
  const win = await app.firstWindow();
  await win.waitForSelector('main');
  return {
    app,
    win,
    github,
    dir,
    async close() {
      // L'application reste en arrière-plan quand on ferme sa fenêtre : on arrête son processus.
      try {
        app.process().kill();
      } catch {
        /* déjà arrêtée */
      }
      await github.close();
      await temp.cleanup();
    },
  };
}

/** Taille du contenu de la fenêtre, comme un utilisateur qui la redimensionne. */
export async function resize(app: ElectronApplication, width: number, height: number): Promise<void> {
  await app.evaluate(
    ({ BrowserWindow }, size) => {
      const window = BrowserWindow.getAllWindows().find((w) => w.isVisible()) ?? BrowserWindow.getAllWindows()[0];
      if (window.isFullScreen()) window.setFullScreen(false);
      window.unmaximize();
      window.setContentSize(size[0], size[1]);
    },
    [width, height],
  );
}
