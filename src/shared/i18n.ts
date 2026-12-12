// Langue de l'interface (standard « Langue de l'UI ») : anglais par défaut, français proposé. Les textes sont dans
// src/locales/en.json (référence) et src/locales/fr.json ; une clé absente du français s'affiche en anglais.
// Un seul module pour la fenêtre, le processus principal, le moteur, la ligne de commande `mpm` et le serveur MCP :
// chaque processus règle sa langue au démarrage (setLanguage), d'après le réglage `language` de settings.json
// (core/settings.ts), sinon d'après la langue du système.
import en from '../locales/en.json';
import fr from '../locales/fr.json';

export type Language = 'en' | 'fr';
type Dictionary = Record<string, string>;
/** Valeurs des {variables} ; null ou undefined s'affichent vides. */
export type Vars = Record<string, string | number | null | undefined>;

const dictionaries: Record<Language, Dictionary> = { en, fr };

export const LANGUAGES: readonly { id: Language; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'fr', name: 'Français' },
];

/** Locale des dates et des nombres : en-GB (jour, mois, année) ou fr-FR. */
const LOCALES: Record<Language, string> = { en: 'en-GB', fr: 'fr-FR' };

export const isLanguage = (value: unknown): value is Language => value === 'en' || value === 'fr';

/** 'fr' si la première langue connue (« fr-FR », « fr_CA.UTF-8 »…) est le français, sinon 'en'. */
export function languageFromTags(tags: readonly (string | null | undefined)[]): Language {
  const first = tags.find((tag) => tag && !/^(C|POSIX)(\.|$)/i.test(tag));
  return first && /^fr([-_.@]|$)/i.test(first) ? 'fr' : 'en';
}

let current: Language = 'en';
const listeners = new Set<(language: Language) => void>();

export function language(): Language {
  return current;
}

export function locale(lang: Language = current): string {
  return LOCALES[lang];
}

/** Change la langue du processus et prévient les abonnés. */
export function setLanguage(value: Language): void {
  if (!isLanguage(value) || value === current) return;
  current = value;
  for (const listener of listeners) {
    try {
      listener(value);
    } catch {
      // Un abonné ne doit pas empêcher les autres.
    }
  }
}

/** Appelle `listener(language)` après chaque changement ; renvoie la fonction qui l'arrête. */
export function onLanguageChange(listener: (language: Language) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** La clé existe-t-elle (en anglais, la langue de référence) ? */
export const hasKey = (key: string): boolean => key in dictionaries.en || `${key}.other` in dictionaries.en;

/**
 * Texte de `key` dans la langue `lang` (par défaut celle du processus), {nom} remplacé par vars.nom. Avec vars.count,
 * la forme du pluriel `key.one` / `key.other` est choisie. Une clé inconnue est renvoyée telle quelle, pour se voir
 * aux essais.
 */
export function t(key: string, vars?: Vars, lang: Language = current): string {
  const dict = dictionaries[lang] ?? dictionaries.en;
  let id = key;
  if (vars && typeof vars.count === 'number') {
    const form = new Intl.PluralRules(LOCALES[lang]).select(vars.count);
    id = [`${key}.${form}`, `${key}.other`].find((k) => k in dict || k in dictionaries.en) ?? key;
  }
  const text = dict[id] ?? dictionaries.en[id] ?? id;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name] ?? '') : match));
}

/** Liste « a, b et c » / « a, b and c » dans la langue du processus. */
export function formatList(items: readonly string[], type: 'conjunction' | 'disjunction' = 'conjunction'): string {
  return new Intl.ListFormat(LOCALES[current], { type }).format(items);
}

let fromEnglish: Map<string, string> | null = null;

/**
 * Un texte écrit en anglais dans le code (description d'une commande de `mpm`, que le serveur MCP donne toujours en
 * anglais), dans la langue du processus : il est retrouvé parmi les textes anglais des dictionnaires. Un texte
 * inconnu est renvoyé tel quel.
 */
export function translateFromEnglish(text: string): string {
  if (current === 'en') return text;
  fromEnglish ??= new Map(Object.entries(dictionaries.en).map(([key, value]) => [value, key]));
  const key = fromEnglish.get(text);
  return key ? t(key) : text;
}
