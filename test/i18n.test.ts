// Langue de l'interface : dictionnaires complets et cohérents, langue des installations existantes et nouvelles,
// formats de dates et de tailles selon la langue.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import en from '../src/locales/en.json';
import fr from '../src/locales/fr.json';
import { getSettings, initLanguage, updateSettings, useSettingsFile } from '../src/core/settings';
import { formatBytes } from '../src/shared/format';
import { hasKey, language, languageFromTags, setLanguage, t, translateFromEnglish } from '../src/shared/i18n';
import { COMMANDS } from '../src/core/commands';
import { paramsOf } from '../src/cli/args';
import { mcpInstructions } from '../src/mcp/instructions';
import { parseReleaseNotes } from '../src/shared/changelog';
import { extractHeadings } from '../src/shared/docs';

const ROOT = resolve(import.meta.dirname, '..');
const variables = (text: string) => new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
const english: Record<string, string> = en;
const french: Record<string, string> = fr;

describe('dictionnaires', () => {
  it('en.json et fr.json ont les mêmes clés', () => {
    assert.deepEqual(Object.keys(french).sort(), Object.keys(english).sort());
  });

  it('les deux langues ont les mêmes {variables}, sauf au singulier', () => {
    for (const key of Object.keys(english)) {
      const enVars = variables(english[key]);
      const frVars = variables(french[key] ?? '');
      for (const name of frVars) assert.ok(enVars.has(name), `${key} : {${name}} inconnue en anglais`);
      if (!key.endsWith('.one')) assert.deepEqual([...frVars].sort(), [...enVars].sort(), key);
    }
  });

  it('aucun texte vide', () => {
    for (const [key, text] of [...Object.entries(english), ...Object.entries(french)]) assert.ok(text.trim(), key);
  });

  it('chaque clé écrite dans le code existe', () => {
    const missing: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const file = join(dir, entry.name);
        if (entry.isDirectory()) walk(file);
        else if (/\.tsx?$/.test(entry.name))
          for (const m of readFileSync(file, 'utf8').matchAll(/\bt\(\s*['"`]([\w.-]+)['"`]/g))
            if (!hasKey(m[1])) missing.push(`${relative(ROOT, file)} : ${m[1]}`);
      }
    };
    walk(join(ROOT, 'src'));
    assert.deepEqual(missing, []);
  });

  it('remplace les variables et choisit le pluriel selon la langue', () => {
    assert.equal(t('units.mb', { n: 3 }, 'en'), '3 MB');
    assert.equal(t('units.mb', { n: 3 }, 'fr'), '3 Mo');
    assert.equal(t('clé.inconnue', undefined, 'fr'), 'clé.inconnue');
  });

  it('reconnaît le français du système', () => {
    assert.equal(languageFromTags(['fr-FR']), 'fr');
    assert.equal(languageFromTags([undefined, 'fr_CA.UTF-8']), 'fr');
    assert.equal(languageFromTags(['C.UTF-8', 'en-US', 'fr-FR']), 'en');
    assert.equal(languageFromTags([]), 'en');
  });
});

describe('commandes de mpm et serveur MCP', () => {
  it('décrit chaque commande en anglais, avec sa traduction française pour l’aide de mpm', (ctx) => {
    ctx.after(() => setLanguage('en'));
    const texts = COMMANDS.flatMap((c) => [
      c.summary,
      ...(c.description ? [c.description] : []),
      ...paramsOf(c)
        .map((p) => p.description)
        .filter((d) => d && !d.startsWith('Number of players')),
    ]);
    setLanguage('fr');
    const missing = texts.filter((text) => translateFromEnglish(text) === text);
    assert.deepEqual(missing, []);
  });

  it('organize et publish remplacent ranger et publier', () => {
    const names = COMMANDS.map((c) => c.name);
    assert.ok(names.includes('organize plan') && names.includes('organize apply'));
    assert.ok(!names.some((n) => /ranger|publier/.test(n)));
  });

  it('demande à Claude de répondre dans la langue de l’application', (ctx) => {
    ctx.after(() => setLanguage('en'));
    assert.match(mcpInstructions(), /Reply to the publisher in English\./);
    setLanguage('fr');
    assert.match(mcpInstructions(), /Reply to the publisher in French\./);
  });
});

describe('formats', () => {
  afterEach(() => setLanguage('en'));

  it('écrit les tailles en anglais ou en français', () => {
    setLanguage('en');
    assert.equal(formatBytes(1536 * 1024), '1.5 MB');
    assert.equal(formatBytes(0), '0 B');
    setLanguage('fr');
    assert.equal(formatBytes(1536 * 1024), '1,5 Mo');
  });
});

describe('langue au lancement', () => {
  let dir: string;
  const file = () => join(dir, 'settings.json');
  const stored = () => JSON.parse(readFileSync(file(), 'utf8')) as Record<string, unknown>;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'mm-langue-'));
    useSettingsFile(file());
    setLanguage('en');
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    setLanguage('en');
  });

  it('garde le français, sans rien demander, pour une installation d’avant la 2.8.0', async () => {
    writeFileSync(file(), JSON.stringify({ role: 'receiver', lastRunVersion: '2.7.0' }));
    assert.equal(await initLanguage({ systemTags: ['en-US'], persist: true }), 'fr');
    assert.equal(stored().language, 'fr');
    assert.equal(stored().role, 'receiver');
    assert.equal(language(), 'fr');
  });

  it('demande la langue à une nouvelle installation, même quittée avant le choix', async () => {
    assert.equal(await initLanguage({ systemTags: ['fr-FR'], persist: true }), null);
    assert.equal(stored().language, null);
    // La langue du système s'applique en attendant le choix.
    assert.equal(language(), 'fr');
    await updateSettings({ lastRunVersion: '2.8.0' });
    assert.equal(await initLanguage({ systemTags: ['en-GB'], persist: true }), null);
    assert.equal(language(), 'en');
    await updateSettings({ language: 'en' });
    assert.equal((await getSettings()).language, 'en');
  });

  it('n’écrit rien pour la ligne de commande', async () => {
    assert.equal(await initLanguage({ systemTags: ['fr-FR'] }), null);
    assert.throws(() => readFileSync(file()));
    assert.equal(language(), 'fr');
  });
});

describe('installeur Windows', () => {
  const script = readFileSync(join(ROOT, 'build/installer.nsh'), 'utf8');
  const config = readFileSync(join(ROOT, 'electron-builder.yml'), 'utf8');

  it('ne propose que l’anglais (par défaut) et le français', () => {
    assert.match(config, /installerLanguages: \[en_US, fr_FR\]/);
  });

  it('chaque texte utilisé existe en anglais et en français', () => {
    const defined = (lang: string) =>
      new Set([...script.matchAll(new RegExp(`^LangString (\\w+) ${lang} "`, 'gm'))].map((m) => m[1]));
    const en = defined('1033');
    const fr = defined('1036');
    assert.deepEqual([...en].sort(), [...fr].sort());
    const used = new Set([...script.matchAll(/\$\((mm\w+)\)/g)].map((m) => m[1]));
    for (const id of used) assert.ok(en.has(id), `${id} n’a pas de texte`);
    for (const id of en) assert.ok(used.has(id), `${id} n’est pas utilisé`);
  });

  it('aucun texte français en dur hors des LangString', () => {
    const code = script
      .split('\n')
      .filter((line) => !/^\s*;/.test(line) && !line.startsWith('LangString '))
      .join('\n');
    assert.doesNotMatch(code, /"[^"]*[éèàêÉÀ’][^"]*"/);
  });
});

describe('aide en deux langues', () => {
  const sources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return sources(path);
      return /\.tsx?$/.test(entry.name) ? [readFileSync(path, 'utf8')] : [];
    });
  const renderer = sources(join(ROOT, 'src', 'renderer', 'src')).join('\n');
  const anchors = (path: string) => new Set(extractHeadings(readFileSync(join(ROOT, path), 'utf8')).map((h) => h.id));

  it('chaque page ouverte par le code existe dans les deux langues, avec ses ancres', () => {
    const calls = [...renderer.matchAll(/(?:showDocs|go)\('([a-z-]+)'(?:, docAnchor\('([^']+)', '([^']+)'\))?/g)];
    assert.ok(calls.length >= 5);
    for (const [, page, en, fr] of calls) {
      const english = anchors(`docs/${page}.md`);
      const french = anchors(`docs/fr/${page}.md`);
      if (en) assert.ok(english.has(en), `#${en} manque dans docs/${page}.md`);
      if (fr) assert.ok(french.has(fr), `#${fr} manque dans docs/fr/${page}.md`);
    }
  });

  const notes = (first: string, second: string, heading: string) =>
    [first, '---', 'Instructions.', '---', `## ${heading}`, second, '---', 'Mode d’emploi.'].join('\n\n');
  const english = 'Summary.\n\n### Added\n\n- English entry.';
  const french = 'Résumé.\n\n### Ajouts\n\n- Entrée française.';

  it('les notes d’une release se lisent dans la langue de l’application (2.8.0 et après)', () => {
    const body = notes(english, french, 'Français');
    assert.deepEqual(parseReleaseNotes(body, 'en').sections[0].items, ['English entry.']);
    assert.deepEqual(parseReleaseNotes(body, 'fr').sections[0].items, ['Entrée française.']);
  });

  it('les notes d’avant la 2.8.0 (français d’abord) se lisent aussi', () => {
    const body = notes(french, english, 'English');
    assert.deepEqual(parseReleaseNotes(body, 'fr').sections[0].items, ['Entrée française.']);
    assert.deepEqual(parseReleaseNotes(body, 'en').sections[0].items, ['English entry.']);
  });
});
