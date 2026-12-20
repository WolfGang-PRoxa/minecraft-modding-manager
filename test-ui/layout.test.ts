// Mise en page adaptative, dans la vraie fenêtre (Electron) : chaque écran occupe la place disponible et s'y adapte en
// continu, sans débordement ni colonne étroite perdue au milieu, de la plus petite fenêtre permise au très grand écran.
// Lancement : npm run test:layout (sous Linux sans écran : xvfb-run -a npm run test:layout). Il faut l'interface
// construite (npx electron-vite build) et le binaire d'Electron (node node_modules/electron/install.js).
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { MIN_WINDOW_SIZE } from '../src/shared/windowPlacement';
import { launchApp, resize, type Harness } from './harness';

/** Fenêtres essayées : la plus petite permise, un petit portable, un écran courant, un écran 1440p. */
const SIZES: Array<[number, number]> = [
  [MIN_WINDOW_SIZE.width, MIN_WINDOW_SIZE.height],
  [1100, 760],
  [1600, 900],
  [2560, 1400],
];
const VIEWS = ['library', 'settings', 'help-home', 'help-page', 'studio'] as const;
type View = (typeof VIEWS)[number];
/** Élément racine mesuré pour chaque écran (attribut data-layout). */
const ROOT: Record<View, string> = {
  library: 'library',
  settings: 'settings',
  'help-home': 'help',
  'help-page': 'help',
  studio: 'studio',
};

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
interface Measure {
  innerWidth: number;
  rootWidth: number;
  /** Place disponible pour l'écran : la fenêtre moins les volets latéraux visibles. */
  available: number;
  horizontalScroll: string[];
  cards: Box[];
  fluid: Record<string, number>;
}

/** Mesures prises dans la page, pour l'écran affiché. */
function measure(rootName: string): Measure {
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const root = document.querySelector(`[data-layout="${rootName}"]`)!;
  const box = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return {
      left: Math.round(r.left),
      top: Math.round(r.top),
      width: Math.round(r.width),
      height: Math.round(r.height),
    };
  };
  const fluid = Object.fromEntries(
    [...document.querySelectorAll('[data-layout-fluid]')]
      .filter(visible)
      .map((el) => [el.getAttribute('data-layout-fluid')!, el.getBoundingClientRect().width]),
  );
  const sidebars = Object.values(fluid).reduce((sum, w) => sum + w, 0);
  // Une colonne de la page lue ici : sections de l'aide, cartes des paramètres, modpacks du Studio.
  const cards = [...root.querySelectorAll('[data-layout-card], .doc-section, [data-layout-pack]')]
    .filter(visible)
    .map(box);
  const scrollers = [document.documentElement, ...document.querySelectorAll('*')].filter((el) => {
    const overflow = getComputedStyle(el).overflowX;
    return (el === document.documentElement || overflow === 'auto' || overflow === 'scroll') && visible(el);
  });
  return {
    innerWidth: window.innerWidth,
    rootWidth: root.getBoundingClientRect().width,
    available: rootName === 'settings' ? window.innerWidth : window.innerWidth - sidebars,
    horizontalScroll: scrollers
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`),
    cards,
    fluid,
  };
}

async function show(win: Page, view: View): Promise<void> {
  await win.keyboard.press('Escape');
  if (await win.locator('[data-layout="help"]').count()) await win.keyboard.press('F1');
  const tab = view === 'studio' ? 'Studio' : 'Library';
  await win.locator('nav button', { hasText: tab }).first().click();
  if (view === 'settings') await win.keyboard.press('Control+,');
  if (view === 'help-home' || view === 'help-page') {
    await win.keyboard.press('F1');
    await win.locator('[data-layout="help"]').waitFor();
    const page = view === 'help-home' ? 'Home' : 'Settings';
    await win
      .locator('aside button', { hasText: new RegExp(`^\\s*${page}\\s*$`) })
      .first()
      .click();
  }
  await win.locator(`[data-layout="${ROOT[view]}"]`).first().waitFor();
  // Fin des animations d'ouverture et des colonnes équilibrées.
  await win.waitForTimeout(700);
}

describe('mise en page adaptative', { timeout: 300_000 }, () => {
  let harness: Harness;
  const results = new Map<string, Measure>();

  before(async () => {
    harness = await launchApp();
    const { app, win } = harness;
    await win.locator('[data-layout="library"]').waitFor({ timeout: 60_000 });
    // tsx nomme les fonctions avec un utilitaire __name, absent de la page où `measure` est envoyée.
    await win.evaluate('globalThis.__name = (fn) => fn');
    for (const [width, height] of SIZES) {
      await resize(app, width, height);
      for (const view of VIEWS) {
        await show(win, view);
        results.set(`${view}@${width}`, await win.evaluate(measure, ROOT[view]));
      }
    }
  });

  after(async () => {
    await harness?.close();
  });

  for (const view of VIEWS)
    for (const [width] of SIZES) {
      const key = `${view}@${width}`;

      test(`${key} : rien ne dépasse, pas de défilement horizontal`, () => {
        const m = results.get(key)!;
        assert.equal(m.innerWidth, width, `fenêtre de ${m.innerWidth} px au lieu de ${width}`);
        assert.deepEqual(m.horizontalScroll, []);
      });

      test(`${key} : l'écran occupe toute la place disponible`, () => {
        const m = results.get(key)!;
        assert.ok(
          m.rootWidth >= m.available * 0.9,
          `${Math.round(m.rootWidth)} px occupés sur ${Math.round(m.available)} px disponibles`,
        );
      });
    }

  const columns = (m: Measure) => new Set(m.cards.map((card) => card.left)).size;
  const overlapping = (cards: Box[]) =>
    cards.flatMap((a, i) =>
      cards
        .slice(i + 1)
        .filter(
          (b) =>
            a.left < b.left + b.width - 1 &&
            b.left < a.left + a.width - 1 &&
            a.top < b.top + b.height - 1 &&
            b.top < a.top + a.height - 1,
        )
        .map((b) => `${JSON.stringify(a)} / ${JSON.stringify(b)}`),
    );

  for (const [view, minColumns, minWidth, maxWidth] of [
    ['settings', 4, 360, 640],
    ['help-page', 2, 380, 960],
    ['studio', 2, 560, 1400],
  ] as const)
    test(`${view} : colonnes de largeur lisible, plus nombreuses sur grand écran, sans chevauchement`, () => {
      for (const [width] of SIZES) {
        const m = results.get(`${view}@${width}`)!;
        assert.ok(m.cards.length >= 2, `${m.cards.length} blocs à ${width} px`);
        // Les sections qui prennent toute la largeur (tableaux de l'aide) ne comptent pas.
        const narrow = m.cards.filter((card) => card.width < m.rootWidth * 0.9 || columns(m) === 1);
        for (const card of narrow)
          assert.ok(
            card.width >= minWidth && card.width <= maxWidth,
            `bloc de ${card.width} px à ${width} px (attendu ${minWidth}–${maxWidth})`,
          );
        assert.deepEqual(overlapping(m.cards), [], `blocs superposés à ${width} px`);
      }
      const counts = SIZES.map(([width]) => columns(results.get(`${view}@${width}`)!));
      assert.ok(counts.at(-1)! > counts[0], `colonnes : ${counts.join(' → ')}`);
      assert.ok(counts.at(-1)! >= minColumns, `seulement ${counts.at(-1)} colonnes à 2560 px`);
      for (let i = 1; i < counts.length; i += 1)
        assert.ok(counts[i] >= counts[i - 1], `colonnes : ${counts.join(' → ')}`);
    });

  for (const [view, name] of [
    ['help-page', 'help-sidebar'],
    ['studio', 'studio-sidebar'],
  ] as const)
    test(`${view} : le volet ${name} s'élargit avec la fenêtre`, () => {
      const widths = SIZES.map(([width]) => results.get(`${view}@${width}`)!.fluid[name]);
      const message = `largeurs : ${widths.map(Math.round).join(' → ')}`;
      for (let i = 1; i < widths.length; i += 1) assert.ok(widths[i] >= widths[i - 1], message);
      assert.ok(widths.at(-1)! >= widths[0] * 1.2, message);
    });
});
