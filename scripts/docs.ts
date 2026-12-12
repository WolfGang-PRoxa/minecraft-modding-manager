// Vérifie la documentation intégrée à l'application et l'historique des versions :
//
//   npm run docs:check
//
// Le sommaire (docs/README.md en anglais, docs/fr/README.md en français) liste chaque page de son dossier, les deux
// langues ont les mêmes pages, chaque page commence par son titre, les liens mènent à un fichier existant et à une
// ancre existante (calculée comme sur GitHub), le texte ne contient pas de HTML (que l'application n'affiche pas), et
// l'historique des versions (CHANGELOG.fr.md et CHANGELOG.md) respecte son format, les deux fichiers disant la même
// chose. Lancé par `npm run build`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CHANGELOG_EN,
  CHANGELOG_FR,
  CHANGELOG_LANGUAGES,
  compareChangelogs,
  validateChangelog,
} from '../src/shared/changelog';
import {
  extractHeadings,
  extractLinks,
  isExternalLink,
  parseSummary,
  proseLines,
  resolveRepoPath,
  splitHref,
} from '../src/shared/docs';

const root = process.cwd();

const c = {
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
};

interface Problem {
  file: string;
  line?: number;
  message: string;
}

const errors: Problem[] = [];
const warnings: Problem[] = [];
const texts = new Map<string, string>();

const exists = (path: string) => existsSync(join(root, path));
function read(path: string): string {
  let text = texts.get(path);
  if (text === undefined) {
    text = readFileSync(join(root, path), 'utf8').replace(/^﻿/, '');
    texts.set(path, text);
  }
  return text;
}

const anchorsCache = new Map<string, Set<string>>();
function anchorsOf(path: string): Set<string> {
  let anchors = anchorsCache.get(path);
  if (!anchors) {
    anchors = new Set(extractHeadings(read(path)).map((heading) => heading.id));
    anchorsCache.set(path, anchors);
  }
  return anchors;
}

// L'aide existe en deux langues, avec les mêmes noms de fichiers : docs/ en anglais, docs/fr/ en français.
const DOC_DIRS = ['docs', 'docs/fr'] as const;

const pages = new Map<string, string>();
const pagesByDir = new Map<string, string[]>();
for (const dir of DOC_DIRS) {
  const summaryPath = `${dir}/README.md`;
  const listed: string[] = [];
  pagesByDir.set(dir, listed);

  // Sommaire : chaque page listée existe, une seule fois.
  if (!exists(summaryPath)) {
    errors.push({ file: summaryPath, message: 'sommaire introuvable.' });
    continue;
  }
  const summary = parseSummary(read(summaryPath));
  if (!summary.title) errors.push({ file: summaryPath, line: 1, message: 'titre (« # … ») manquant.' });
  if (summary.groups.length === 0) {
    errors.push({ file: summaryPath, message: 'aucune rubrique (« ## … ») : l’aide n’aurait aucune page.' });
  }
  for (const group of summary.groups) {
    if (group.pages.length === 0)
      warnings.push({ file: summaryPath, message: `rubrique « ${group.title} » sans page.` });
    for (const page of group.pages) {
      const target = resolveRepoPath(summaryPath, splitHref(page.file).path);
      if (!target || !target.toLowerCase().endsWith('.md') || !exists(target)) {
        errors.push({ file: summaryPath, message: `page « ${page.title} » introuvable : ${page.file}` });
      } else if (pages.has(target)) {
        errors.push({ file: summaryPath, message: `page « ${page.title} » listée deux fois (${page.file}).` });
      } else {
        pages.set(target, page.title);
        listed.push(target);
        if (!page.description)
          warnings.push({ file: summaryPath, message: `page « ${page.title} » sans description.` });
      }
    }
  }

  // Chaque page du dossier figure au sommaire, sinon l'application ne l'afficherait pas.
  for (const name of readdirSync(join(root, dir)).sort()) {
    if (!name.toLowerCase().endsWith('.md') || name === 'README.md') continue;
    if (!pages.has(`${dir}/${name}`)) {
      errors.push({
        file: `${dir}/${name}`,
        message: `page absente du sommaire (${summaryPath}) : elle ne serait pas affichée dans l’application.`,
      });
    }
  }
}

// Les deux langues ont les mêmes pages (mêmes noms de fichiers), dans le même ordre : l'aide garde la page ouverte
// quand on change de langue.
const pageNames = (dir: string) =>
  (pagesByDir.get(dir) ?? []).map((path) => (path.startsWith(`${dir}/`) ? path.slice(dir.length + 1) : path));
const [english, french] = DOC_DIRS.map((dir) => pageNames(dir).map((name) => name.replace(/^(\.\.\/)+/, '')));
const changelogName = (name: string) => /^CHANGELOG(\.fr)?\.md$/.test(name);
const comparable = (names: string[]) => names.map((name) => (changelogName(name) ? 'CHANGELOG' : name)).join('\n');
if (comparable(english) !== comparable(french)) {
  errors.push({
    file: 'docs/fr/README.md',
    message: `le sommaire français ne liste pas les mêmes pages, dans le même ordre, que l’anglais (docs/README.md).`,
  });
}

// Titres, HTML et liens de chaque fichier.
// Le README du dépôt et ses traductions (README.fr.md…), en plus des pages de docs/.
const readmes = readdirSync(root).filter((name) => /^README(\.[a-z-]+)?\.md$/i.test(name));
const checked = [...DOC_DIRS.map((dir) => `${dir}/README.md`), ...pages.keys(), ...readmes].filter(exists);
let linkCount = 0;
for (const file of checked) {
  const text = read(file);
  const headings = extractHeadings(text);
  const first = text.split(/\r?\n/).find((line) => line.trim());
  if (!first?.startsWith('# '))
    errors.push({ file, line: 1, message: 'la page doit commencer par son titre (« # … »).' });
  const titles = headings.filter((heading) => heading.depth === 1);
  if (titles.length > 1)
    warnings.push({ file, line: titles[1].line, message: 'plusieurs titres de niveau 1 : la page n’en a qu’un.' });

  if (!readmes.includes(file)) {
    proseLines(text).forEach((line, index) => {
      const prose = line.replace(/`[^`]*`/g, '');
      const tag = /<\/?([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^<>]*)?\/?>/.exec(prose);
      if (tag) {
        errors.push({
          file,
          line: index + 1,
          message: `« ${tag[0]} » serait lu comme du HTML, que l’application n’affiche pas : mets-le entre accents graves.`,
        });
      }
    });
  }

  for (const link of extractLinks(text)) {
    linkCount++;
    if (isExternalLink(link.href)) {
      if (/^http:/i.test(link.href)) {
        warnings.push({
          file,
          line: link.line,
          message: `lien non sécurisé, que l’application n’ouvrira pas : ${link.href}`,
        });
      }
      continue;
    }
    const { path, anchor } = splitHref(link.href);
    const target = path ? resolveRepoPath(file, path) : file;
    if (target === null || !exists(target)) {
      errors.push({ file, line: link.line, message: `lien cassé : ${link.href}` });
      continue;
    }
    if (anchor && target.toLowerCase().endsWith('.md') && !anchorsOf(target).has(anchor)) {
      errors.push({ file, line: link.line, message: `ancre introuvable : ${link.href}` });
    }
  }
}

// Historique des versions.
let versions = 0;
const packageVersion = (JSON.parse(read('package.json')) as { version: string }).version;
for (const language of CHANGELOG_LANGUAGES) {
  const file = language.file;
  if (!exists(file)) {
    errors.push({ file, message: 'fichier introuvable.' });
    continue;
  }
  const report = validateChangelog(read(file), { packageVersion, language });
  errors.push(...report.errors.map((message) => ({ file, message })));
  warnings.push(...report.warnings.map((message) => ({ file, message })));
  versions = (read(file).match(/^##\s+\[?\d+\.\d+\.\d+/gm) ?? []).length;
}
if (exists(CHANGELOG_FR.file) && exists(CHANGELOG_EN.file)) {
  const mismatches = compareChangelogs(
    { markdown: read(CHANGELOG_FR.file), language: CHANGELOG_FR },
    { markdown: read(CHANGELOG_EN.file), language: CHANGELOG_EN },
  );
  errors.push(...mismatches.map((message) => ({ file: CHANGELOG_EN.file, message })));
}

const where = (problem: Problem) => `${problem.file}${problem.line ? `:${problem.line}` : ''}`;
console.log(
  c.dim(
    `Documentation : ${pages.size} pages au sommaire, ${linkCount} liens vérifiés. Historique : ${versions} versions.\n`,
  ),
);
for (const problem of errors) console.log(`${c.red('✖')} ${c.bold(where(problem))} ${problem.message}`);
for (const problem of warnings) console.log(`${c.yellow('⚠')} ${where(problem)} ${problem.message}`);
if (errors.length || warnings.length) console.log();

if (errors.length) {
  console.log(c.red(`✖ ${errors.length} erreur${errors.length > 1 ? 's' : ''} à corriger.\n`));
  process.exit(1);
}
console.log(
  c.green(
    `✔ Documentation et historique des versions en ordre${warnings.length ? ' (voir les avertissements)' : ''}.\n`,
  ),
);
