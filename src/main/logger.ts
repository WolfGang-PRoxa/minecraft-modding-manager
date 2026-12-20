// Journal d'erreurs de l'application : %APPDATA%\Modding Manager\logs\modding-manager.log.
// Chaque ligne porte la date, le niveau et la version ; rotation à 1 Mo sur 3 fichiers ; les jetons et le dossier
// personnel sont masqués avant l'écriture (voir core/logFile.ts). Les lignes sont en anglais, comme les signalements.
// Y arrivent : les erreurs imprévues du processus principal, les erreurs de la fenêtre (console), les échecs des
// appels de la fenêtre (ipcMain.handle), les avertissements du processus principal et l'arrêt d'un processus.

import { app, ipcMain, type WebContents } from 'electron';
import os from 'node:os';
import path from 'node:path';
import { createLogFile, describe, formatLine, LOG_BASE, redact, type Level, type LogFile } from '../core/logFile';

let logFile: LogFile | null = null;
let dir = '';
const home = os.homedir();

export const clean = (text: unknown): string => redact(text, { home });

function write(level: Level, scope: string, args: unknown[]): void {
  const line = formatLine({ level, version: app.getVersion(), scope, message: clean(args.map(describe).join(' ')) });
  logFile?.write(line);
}

export const info = (scope: string, ...args: unknown[]): void => write('INFO', scope, args);
export const warn = (scope: string, ...args: unknown[]): void => write('WARN', scope, args);
export const error = (scope: string, ...args: unknown[]): void => write('ERROR', scope, args);

/**
 * Prépare le journal dans `logsDir` et branche la capture des erreurs. À appeler une seule fois, dès que le dossier
 * des données est fixé (avant que la tâche planifiée ne change de userData) : `scope` nomme le processus.
 */
export function initLogger(logsDir: string, scope: 'app' | 'maintenance'): void {
  dir = logsDir;
  logFile = createLogFile({ dir });
  info(
    scope,
    `Modding Manager ${app.getVersion()} started${app.isPackaged ? '' : ' (development)'} — ` +
      `${os.version()} ${os.release()} ${process.arch}, Electron ${process.versions.electron}`,
  );

  process.on('uncaughtException', (failure) => error('main', 'Unexpected error:', failure));
  process.on('unhandledRejection', (reason) => error('main', 'Unhandled promise rejection:', reason));
  app.on('render-process-gone', (_event, _contents, details) =>
    error('window', `The window stopped: ${details.reason} (code ${details.exitCode})`),
  );
  app.on('child-process-gone', (_event, details) => {
    if (details.reason !== 'clean-exit') warn('process', `${details.type} stopped: ${details.reason}`);
  });

  // Les avertissements du processus principal (mise à jour échouée, zone de notification…) vont aussi au journal.
  for (const [method, level] of [
    ['warn', 'WARN'],
    ['error', 'ERROR'],
  ] as const) {
    const original = console[method].bind(console);
    console[method] = (...args: unknown[]) => {
      original(...args);
      write(level, 'main', args);
    };
  }

  // Un appel de la fenêtre qui échoue (installation, publication…) : l'erreur est montrée dans la fenêtre, et notée
  // ici avec le nom de l'appel, avant d'être renvoyée telle quelle.
  const handle = ipcMain.handle.bind(ipcMain);
  ipcMain.handle = (channel, listener) =>
    handle(channel, async (event, ...args) => {
      try {
        return await listener(event, ...args);
      } catch (failure) {
        warn(`ipc:${channel}`, failure);
        throw failure;
      }
    });
}

/** Erreurs de la page (exceptions non rattrapées, promesses rejetées, console.error) : notées dans le journal. */
export function watchPageErrors(contents: WebContents, scope = 'window'): void {
  contents.on('console-message', (event) => {
    if (event.level === 'error') write('ERROR', scope, [`${event.message} (${event.sourceId}:${event.lineNumber})`]);
  });
}

export function getLogFile(): string {
  return logFile?.file ?? path.join(dir || path.join(app.getPath('userData'), 'logs'), `${LOG_BASE}.log`);
}

/** Dernières lignes du journal (déjà sans secrets), pour un signalement. */
export function tail(count = 50): string[] {
  return logFile ? logFile.tail(count).map(clean) : [];
}
