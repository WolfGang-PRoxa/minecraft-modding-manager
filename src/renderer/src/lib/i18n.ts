// Langue de la fenêtre : celle de settings.json (réglage `language`), sinon celle du système tant qu'elle n'est pas
// choisie. App appelle useLanguage() : un changement de langue ré-affiche toute la fenêtre, sans redémarrer.
import { useSyncExternalStore } from 'react';
import { language, languageFromTags, onLanguageChange, setLanguage, type Language } from '../../../shared/i18n';

export { formatList, language, LANGUAGES, locale, t, type Language } from '../../../shared/i18n';

/** Langue préférée du système, vue par Chromium. */
export function systemLanguage(): Language {
  return languageFromTags([...(navigator.languages ?? []), navigator.language]);
}

/** Applique la langue enregistrée (null : pas encore choisie, langue du système en attendant). */
export function applyLanguage(saved: Language | null): void {
  const next = saved ?? systemLanguage();
  setLanguage(next);
  document.documentElement.lang = next;
}

/** Rend le composant à nouveau quand la langue change. */
export function useLanguage(): Language {
  return useSyncExternalStore(onLanguageChange, language);
}
