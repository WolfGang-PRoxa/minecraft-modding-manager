// Bouton « Buy Me a Coffee » (soutien au développeur), que seul le propriétaire des applications peut masquer.
//
// Mécanisme commun à toutes les applications de WolfGang-PRoxa (même fichier, même règle que Lantern) :
// - dossier commun à ces applications sur le PC : %APPDATA%\WolfGang-PRoxa (~/.config/wolfgang-proxa ailleurs) ;
// - choix « masquer le bouton » dans soutien.json de ce dossier ({ "masque": true }) : masqué dans une application,
//   le bouton l'est dans toutes celles qui lisent ce fichier ;
// - le choix ne compte, et le réglage n'apparaît dans les paramètres, que si le propriétaire est reconnu sur ce PC
//   (compte GitHub du propriétaire connecté, vérifié par GitHub) ; pour tout autre utilisateur le bouton reste
//   affiché, même si le fichier existe.
import { homedir } from 'node:os';
import { join } from 'node:path';
import { SUPPORT_URL } from '../shared/config';
import { t } from '../shared/i18n';
import type { SupportStatus } from '../shared/types';
import { resolveCredential } from './auth';
import { readJson, writeJsonAtomic } from './fsutil';
import { GITHUB_HEADERS, userApiUrl } from './githubEnv';

/** Dossier commun aux applications de WolfGang-PRoxa (WOLFGANG_PROXA_DIR le remplace, pour les tests). */
export function publisherDir(): string {
  if (process.env.WOLFGANG_PROXA_DIR) return process.env.WOLFGANG_PROXA_DIR;
  if (process.platform === 'win32')
    return join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'WolfGang-PRoxa');
  return join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'wolfgang-proxa');
}

const prefFile = () => join(publisherDir(), 'soutien.json');

interface SupportPref {
  masque?: boolean;
  modifie?: string;
}

async function readPref(): Promise<SupportPref> {
  const pref = await readJson<SupportPref>(prefFile());
  return pref && typeof pref === 'object' ? pref : {};
}

// Propriétaire : le compte GitHub WolfGang-PRoxa, reconnu par son identifiant numérique (il ne change pas si le login
// change), tel que GitHub le donne pour le jeton de la connexion. Jamais une valeur saisie ou lue seulement sur le PC.
export const OWNER_GITHUB_ID = 194086681;

// Réponse de GitHub gardée par jeton : la vérification ne coûte une requête qu'au premier affichage.
const ownerByToken = new Map<string, boolean>();

/**
 * Le jeton appartient-il au compte GitHub du propriétaire ? GitHub doit répondre (GET /user) avec son identifiant :
 * hors ligne, jeton refusé ou autre compte, non. Seules les réponses de GitHub sont gardées.
 */
export async function isOwnerToken(token: string): Promise<boolean> {
  const known = ownerByToken.get(token);
  if (known !== undefined) return known;
  try {
    const res = await fetch(userApiUrl(), {
      headers: { ...GITHUB_HEADERS, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return false;
    const user = (await res.json()) as { id?: unknown };
    const owner = user.id === OWNER_GITHUB_ID;
    ownerByToken.set(token, owner);
    return owner;
  } catch {
    return false;
  }
}

/** Par défaut : le compte GitHub utilisé par l'application (le même que celui affiché dans les paramètres). */
const githubOwnerCheck = async (): Promise<boolean> => {
  const credential = await resolveCredential();
  return credential ? isOwnerToken(credential.token) : false;
};

let ownerCheck: () => Promise<boolean> = githubOwnerCheck;

/** Remplace la reconnaissance du propriétaire (tests) ; null rétablit celle par GitHub. */
export function setOwnerCheck(check: (() => Promise<boolean>) | null): void {
  ownerCheck = check ?? githubOwnerCheck;
}

const isOwner = () => ownerCheck().catch(() => false);

/** État du bouton pour la fenêtre. */
export async function supportStatus(): Promise<SupportStatus> {
  const owner = await isOwner();
  const pref = owner ? await readPref() : {};
  return { url: SUPPORT_URL, hidden: owner && pref.masque === true, canHide: owner };
}

/** Masque ou réaffiche le bouton (propriétaire seulement), pour toutes les applications de ce PC. */
export async function setSupportHidden(hidden: boolean): Promise<SupportStatus> {
  if (!(await isOwner())) throw new Error(t('support.ownerOnly'));
  const pref = await readPref();
  await writeJsonAtomic(prefFile(), { ...pref, masque: hidden === true, modifie: new Date().toISOString() });
  return supportStatus();
}
