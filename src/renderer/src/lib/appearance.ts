import { useSyncExternalStore, type CSSProperties } from 'react';
import {
  activeTheme,
  isLightTheme,
  themeVariables,
  type AppearanceSettings,
  type Theme,
} from '../../../shared/appearance';

let applied: string[] = [];

// Mode clair ou sombre de Windows, que Chromium suit (nativeTheme.themeSource reste « system »).
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const subscribeDark = (onChange: () => void) => {
  darkQuery.addEventListener('change', onChange);
  return () => darkQuery.removeEventListener('change', onChange);
};

/** Windows est-il en mode sombre ? Se met à jour quand l'utilisateur change de mode. */
export function useSystemDark(): boolean {
  return useSyncExternalStore(subscribeDark, () => darkQuery.matches);
}

/** Applique le style choisi à toute la fenêtre (variables CSS sur la racine, ton clair ou sombre, animations). */
export function applyAppearance(appearance: AppearanceSettings, systemDark: boolean): void {
  const theme = activeTheme(appearance, systemDark);
  const root = document.documentElement;
  for (const name of applied) root.style.removeProperty(name);
  const vars = themeVariables(theme);
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  applied = Object.keys(vars);
  root.dataset.tone = isLightTheme(theme.colors) ? 'light' : 'dark';
  root.dataset.motion = theme.animations ? 'on' : 'off';
}

/** Style d'un aperçu : les variables du style, limitées à l'élément qui les porte. */
export function themePreviewStyle(theme: Theme): CSSProperties {
  return { ...themeVariables(theme), colorScheme: isLightTheme(theme.colors) ? 'light' : 'dark' } as CSSProperties;
}

/** Attribut de ton d'un aperçu : les couleurs d'état passent à leurs nuances foncées sur un style clair. */
export function themePreviewTone(theme: Theme): 'light' | 'dark' {
  return isLightTheme(theme.colors) ? 'light' : 'dark';
}
