import { stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { shell } from 'electron';
import { t } from '../shared/i18n';

/** Pourquoi un chemin demandé par la fenêtre n'a pas été ouvert. */
export class OpenFolderError extends Error {}

/**
 * Ouvre un dossier dans l'Explorateur, à la demande de la fenêtre. Seul un dossier est accepté : ouvrir un fichier
 * le lancerait avec son programme, et un `.exe` serait exécuté. La fenêtre ne demande jamais que des dossiers
 * (profils, Instances, modpacks, essais).
 */
export async function openFolder(path: unknown): Promise<void> {
  if (typeof path !== 'string' || !isAbsolute(path)) throw new OpenFolderError(t('main.invalidPath'));
  const info = await stat(path).catch(() => null);
  if (!info) throw new OpenFolderError(t('main.folderNoLongerExists'));
  if (!info.isDirectory()) throw new OpenFolderError(t('main.onlyFolderCanOpened'));
  const error = await shell.openPath(path);
  if (error) throw new OpenFolderError(t('main.couldNotOpenFolder', { error }));
}
