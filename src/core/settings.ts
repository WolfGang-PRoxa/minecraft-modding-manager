import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { DEFAULT_APPEARANCE, normalizeAppearance } from '../shared/appearance';
import { DEFAULT_APP_CHECK_MINUTES, DEFAULT_PACK_CHECK_MINUTES, normalizeCheckMinutes } from '../shared/autoUpdate';
import { APP_REPO } from '../shared/config';
import { isRepoRef } from '../shared/repo';
import { DEFAULT_WINDOW_PLACEMENT, normalizeWindowPlacement } from '../shared/windowPlacement';
import type { Settings } from '../shared/types';
import { isLanguage, languageFromTags, setLanguage, type Language } from '../shared/i18n';
import { readJson, writeJsonAtomic } from './fsutil';
import { currentRepoName, migrateDataDir } from './previousIdentity';

const DEFAULTS: Settings = {
  instancesDir: null,
  openCurseForgeAfterInstall: true,
  shortcutPrompted: false,
  role: null,
  repo: APP_REPO,
  workspaceDir: null,
  lastView: 'library',
  lastRunVersion: null,
  maintenanceClaude: false,
  autoUpdate: true,
  appCheckMinutes: DEFAULT_APP_CHECK_MINUTES,
  autoUpdatePacks: true,
  packCheckMinutes: DEFAULT_PACK_CHECK_MINUTES,
  launchAtStartup: true,
  launchMode: 'background',
  backgroundHintShown: false,
  window: DEFAULT_WINDOW_PLACEMENT,
  appearance: DEFAULT_APPEARANCE,
  language: null,
};

/**
 * Langue enregistrée. Un settings.json sans clé `language` vient d'une version d'avant la 2.8.0, en français : il garde
 * le français, sans rien demander. Sans settings.json (nouvelle installation), la langue reste à choisir (null).
 */
function storedLanguage(stored: Partial<Settings> | null): Language | null {
  if (isLanguage(stored?.language)) return stored.language;
  return stored && !('language' in stored) ? 'fr' : null;
}

// Réglages de l'application (rôle, dépôt, dossier des contenus…), lus aussi par les scripts `modpacks:*` :
// le fichier n'est pas gardé en mémoire, pour voir tout de suite un changement fait par un script.
// Pour les commandes, le dossier des données de l'application, repris de l'ancien nom au besoin (previousIdentity.ts).
let file: string | null = null;
const settingsFile = () =>
  (file ??= join(migrateDataDir(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming')), 'settings.json'));

/** L'application des joueurs utilise son dossier userData (qui peut être déplacé par --user-data-dir). */
export function useSettingsFile(path: string): void {
  file = path;
}

/** Dossier des réglages, où se trouve aussi la connexion GitHub enregistrée. */
export function settingsDir(): string {
  return dirname(settingsFile());
}

export async function getSettings(): Promise<Settings> {
  const stored = await readJson<Partial<Settings>>(settingsFile());
  return {
    ...DEFAULTS,
    ...stored,
    role: stored?.role === 'receiver' || stored?.role === 'publisher' ? stored.role : null,
    repo: isRepoRef(stored?.repo)
      ? { owner: stored.repo.owner, name: currentRepoName(stored.repo.owner, stored.repo.name, APP_REPO) }
      : APP_REPO,
    workspaceDir: typeof stored?.workspaceDir === 'string' && stored.workspaceDir ? stored.workspaceDir : null,
    lastView: stored?.lastView === 'studio' ? 'studio' : 'library',
    lastRunVersion: typeof stored?.lastRunVersion === 'string' && stored.lastRunVersion ? stored.lastRunVersion : null,
    maintenanceClaude: stored?.maintenanceClaude === true,
    autoUpdate: stored?.autoUpdate !== false,
    appCheckMinutes: normalizeCheckMinutes(stored?.appCheckMinutes, DEFAULT_APP_CHECK_MINUTES),
    autoUpdatePacks: stored?.autoUpdatePacks !== false,
    packCheckMinutes: normalizeCheckMinutes(stored?.packCheckMinutes, DEFAULT_PACK_CHECK_MINUTES),
    launchAtStartup: stored?.launchAtStartup !== false,
    launchMode: stored?.launchMode === 'window' ? 'window' : 'background',
    backgroundHintShown: stored?.backgroundHintShown === true,
    window: normalizeWindowPlacement(stored?.window),
    appearance: normalizeAppearance(stored?.appearance),
    language: storedLanguage(stored),
  };
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const next: Settings = { ...(await getSettings()), ...patch };
  await writeJsonAtomic(settingsFile(), next);
  return next;
}

/** Langue du système d'après Node : variables LANG… puis la locale d'Intl. */
export function systemLanguage(extraTags: readonly string[] = []): Language {
  return languageFromTags([
    ...extraTags,
    process.env.LC_ALL,
    process.env.LC_MESSAGES,
    process.env.LANG,
    Intl.DateTimeFormat().resolvedOptions().locale,
  ]);
}

/**
 * Règle la langue du processus d'après settings.json, sinon d'après le système (`systemTags` : langues préférées
 * données par Electron). Avec `persist` (l'application), écrit la langue trouvée dans settings.json la première fois :
 * 'fr' pour une installation d'avant la 2.8.0, null pour une nouvelle installation, qui verra l'écran de choix même si
 * elle est quittée avant le choix. La ligne de commande ne l'écrit pas.
 */
export async function initLanguage(
  options: { systemTags?: readonly string[]; persist?: boolean } = {},
): Promise<Language | null> {
  const stored = await readJson<Partial<Settings>>(settingsFile());
  const { language } = await getSettings();
  if (options.persist && !(stored && 'language' in stored)) await updateSettings({ language });
  setLanguage(language ?? systemLanguage(options.systemTags));
  return language;
}
