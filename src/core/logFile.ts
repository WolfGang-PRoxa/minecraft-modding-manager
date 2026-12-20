// Cœur du journal d'erreurs de l'application (logs\\modding-manager.log), sans dépendance à Electron (testé à part) :
// mise en forme des lignes, masquage des secrets, écriture avec rotation. À ne pas confondre avec journal.ts, le
// journal des opérations du Studio (journal.jsonl).

import fs from 'node:fs';
import path from 'node:path';
import util from 'node:util';

export const LEVELS = ['ERROR', 'WARN', 'INFO'] as const;
export type Level = (typeof LEVELS)[number];
export const MAX_BYTES = 1024 * 1024;
/** Fichiers conservés au total : modding-manager.log, modding-manager.1.log, modding-manager.2.log. */
export const FILE_COUNT = 3;
const MAX_MESSAGE = 8000;

const pad = (n: number): string => String(n).padStart(2, '0');

/** Date locale lisible : 2026-12-06 14:05:09. */
export function formatDate(date = new Date()) {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/** Texte d'un argument : une erreur garde sa pile, un objet est décrit sur une ligne. */
export function describe(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value instanceof Error) {
    const stack = value.stack || `${value.name}: ${value.message}`;
    const { code } = value as Error & { code?: unknown };
    return code && !stack.includes(String(code)) ? `${stack} (code ${code})` : stack;
  }
  if (value === null || value === undefined || typeof value !== 'object') return String(value);
  try {
    return util.inspect(value, { depth: 3, colors: false, breakLength: Infinity });
  } catch {
    return String(value);
  }
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Retire du texte ce qui ne doit jamais être écrit dans le journal : jetons, en-têtes
 * d'autorisation, valeurs chiffrées, paramètres sensibles des adresses, et le dossier
 * personnel de l'utilisateur (remplacé par %USERPROFILE%, pour ne pas révéler son nom).
 */
export function redact(text: unknown, { home }: { home?: string } = {}): string {
  let out = String(text);
  if (home) {
    const variants = new Set([home, home.replace(/\\/g, '/'), home.replace(/\//g, '\\')]);
    for (const variant of variants) {
      if (variant.length > 3) out = out.replace(new RegExp(escapeRegExp(variant), 'gi'), '%USERPROFILE%');
    }
  }
  return (
    out
      // Jetons GitHub (classiques, à portée fine, OAuth, applications).
      .replace(/\bgithub_pat_[A-Za-z0-9_]{10,}/g, 'github_pat_***')
      .replace(/\bgh[pousr]_[A-Za-z0-9]{10,}/g, (match) => `${match.slice(0, 4)}***`)
      // Jetons JWT.
      .replace(/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g, 'eyJ***')
      // En-têtes et schémas d'autorisation.
      .replace(/\b(authorization["']?\s*[:=]\s*["']?)(?:(?:bearer|token|basic)\s+)?[^\s"',}]+/gi, '$1***')
      .replace(/\b(bearer|token)\s+[A-Za-z0-9._~+/=-]{12,}/gi, '$1 ***')
      // Valeurs protégées par l'application (« enc:… », « raw:… »).
      .replace(/\b(enc|raw):[A-Za-z0-9+/=]{8,}/g, '$1:***')
      // Paramètres sensibles dans une adresse.
      .replace(
        /([?&#](?:access_token|refresh_token|id_token|token|code|state|key|secret|password|client_secret)=)[^&\s#"']+/gi,
        '$1***',
      )
      // Champs sensibles dans du JSON ou un objet décrit.
      .replace(
        /(["']?\b(?:token|access_token|refresh_token|id_token|key|salt|secret|client_secret|password)\b["']?\s*:\s*)(["'])(?:(?!\2).)*\2/gi,
        '$1$2***$2',
      )
  );
}

/** Une ligne du journal : date, niveau, version, partie de l'application, message. */
export function formatLine({
  date = new Date(),
  level = 'INFO',
  version = '?',
  scope = '',
  message = '',
}: {
  date?: Date;
  level?: Level;
  version?: string;
  scope?: string;
  message?: unknown;
}): string {
  let text = String(message);
  if (text.length > MAX_MESSAGE) text = `${text.slice(0, MAX_MESSAGE)}… (truncated)`;
  // Suite d'une erreur sur plusieurs lignes : décalée, pour que chaque entrée commence par sa date.
  text = text.replace(/\r?\n/g, '\n    ');
  const where = scope ? ` [${scope}]` : '';
  return `${formatDate(date)} ${level.padEnd(5)} v${version}${where} ${text}\n`;
}

/** Nom du fichier de rang `index` : modding-manager.log, modding-manager.1.log, modding-manager.2.log… */
export function rotatedName(base: string, index: number): string {
  return index === 0 ? `${base}.log` : `${base}.${index}.log`;
}

/** Nom des fichiers du journal : logs\\modding-manager.log, puis .1.log et .2.log. */
export const LOG_BASE = 'modding-manager';

export interface LogFile {
  file: string;
  dir: string;
  write(line: string): boolean;
  tail(count: number): string[];
}

/**
 * Fichier journal avec rotation : au-delà de `maxBytes`, modding-manager.log devient modding-manager.1.log, qui devient
 * modding-manager.2.log, et le plus ancien est supprimé. Écriture synchrone, pour que la dernière ligne soit sur le
 * disque même si l'application s'arrête brutalement juste après.
 */
export function createLogFile({
  dir,
  base = LOG_BASE,
  maxBytes = MAX_BYTES,
  files = FILE_COUNT,
}: {
  dir: string;
  base?: string;
  maxBytes?: number;
  files?: number;
}): LogFile {
  const file = path.join(dir, rotatedName(base, 0));
  let size: number | null = null;

  function rotate() {
    for (let index = files - 1; index >= 1; index--) {
      const from = path.join(dir, rotatedName(base, index - 1));
      const to = path.join(dir, rotatedName(base, index));
      try {
        if (index === files - 1) fs.rmSync(to, { force: true });
        fs.renameSync(from, to);
      } catch {
        /* fichier absent : rien à décaler */
      }
    }
    size = 0;
  }

  return {
    file,
    dir,
    write(line: string) {
      try {
        if (size === null) {
          fs.mkdirSync(dir, { recursive: true });
          try {
            size = fs.statSync(file).size;
          } catch {
            size = 0;
          }
        }
        const bytes = Buffer.byteLength(line);
        if (size > 0 && size + bytes > maxBytes) rotate();
        fs.appendFileSync(file, line, 'utf8');
        size += bytes;
        return true;
      } catch {
        // Disque plein ou fichier verrouillé : on ne peut rien journaliser de plus sans boucler.
        size = null;
        return false;
      }
    },
    /** Les `count` dernières lignes (modding-manager.log, complété par modding-manager.1.log s'il est trop court). */
    tail(count: number) {
      const lines: string[] = [];
      for (let index = 0; index < files && lines.length < count; index++) {
        try {
          const text = fs.readFileSync(path.join(dir, rotatedName(base, index)), 'utf8');
          lines.unshift(
            ...text
              .split(/\r?\n/)
              .filter(Boolean)
              .slice(-(count - lines.length)),
          );
        } catch {
          break;
        }
      }
      return lines;
    },
  };
}
