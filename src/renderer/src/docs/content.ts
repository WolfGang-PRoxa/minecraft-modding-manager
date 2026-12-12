// Contenu de l'aide, intégré à la compilation, dans la langue de l'application : les pages de docs/ (anglais) ou de
// docs/fr/ (français), qui portent les mêmes noms de fichiers, et l'historique des versions (CHANGELOG.md ou
// CHANGELOG.fr.md).
// Le sommaire (README.md du dossier) fixe les pages affichées, leur groupe et leur ordre, comme sur GitHub.
import changelogEn from '../../../../CHANGELOG.md?raw';
import changelogFr from '../../../../CHANGELOG.fr.md?raw';
import {
  CHANGELOG_EN,
  CHANGELOG_FR,
  parseChangelog,
  type Changelog,
  type ChangelogLanguage,
  type ChangelogRelease,
} from '../../../shared/changelog';
import { APP_REPO_URL } from '../../../shared/config';
import {
  extractHeadings,
  headingSlug,
  isExternalLink,
  parseSummary,
  resolveRepoPath,
  splitHref,
  type Heading,
  type DocsSummary,
} from '../../../shared/docs';
import { language, type Language } from '../lib/i18n';

const sources = {
  ...import.meta.glob<string>('../../../../docs/*.md', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob<string>('../../../../docs/fr/*.md', { query: '?raw', import: 'default', eager: true }),
};

/** Fichiers de la documentation, par chemin depuis la racine du dépôt (« docs/library.md », « docs/fr/library.md »). */
const files = new Map(Object.entries(sources).map(([key, text]) => [key.replace(/^(?:\.\.\/)+/, ''), text]));

export const HOME = 'home';
export const CHANGELOG_PAGE = 'changelog';

export interface DocPage {
  /** Identifiant de la page dans l'aide, le même dans les deux langues (« library »). */
  slug: string;
  /** Chemin depuis la racine du dépôt (« docs/library.md »). */
  path: string;
  kind: 'home' | 'doc' | 'changelog';
  title: string;
  description: string;
  group: string | null;
  markdown: string;
  headings: Heading[];
}

/** L'aide dans une langue. */
export interface DocsContent {
  language: Language;
  summary: DocsSummary;
  changelog: Changelog;
  changelogLanguage: ChangelogLanguage;
  pages: DocPage[];
  /** Pages du sommaire, dans l'ordre de lecture (pour « Précédent » et « Suivant »). */
  readingOrder: DocPage[];
  bySlug: Map<string, DocPage>;
  byPath: Map<string, DocPage>;
}

function buildContent(lang: Language): DocsContent {
  const dir = lang === 'fr' ? 'docs/fr' : 'docs';
  const summaryPath = `${dir}/README.md`;
  const changelogLanguage = lang === 'fr' ? CHANGELOG_FR : CHANGELOG_EN;
  const changelogSource = lang === 'fr' ? changelogFr : changelogEn;
  const summary = parseSummary(files.get(summaryPath) ?? '# Help');
  const pages: DocPage[] = [
    {
      slug: HOME,
      path: summaryPath,
      kind: 'home',
      title: lang === 'fr' ? 'Accueil' : 'Home',
      description: summary.intro,
      group: null,
      markdown: files.get(summaryPath) ?? '',
      headings: [],
    },
  ];
  for (const group of summary.groups) {
    for (const entry of group.pages) {
      const path = resolveRepoPath(summaryPath, splitHref(entry.file).path);
      if (!path || pages.some((page) => page.path === path)) continue;
      if (path === changelogLanguage.file) {
        pages.push({
          slug: CHANGELOG_PAGE,
          path,
          kind: 'changelog',
          title: entry.title,
          description: entry.description,
          group: group.title,
          markdown: changelogSource,
          headings: [],
        });
        continue;
      }
      const markdown = files.get(path);
      if (markdown === undefined) continue;
      pages.push({
        slug: path.slice(dir.length + 1).replace(/\.md$/i, ''),
        path,
        kind: 'doc',
        title: entry.title,
        description: entry.description,
        group: group.title,
        markdown,
        headings: extractHeadings(markdown),
      });
    }
  }
  return {
    language: lang,
    summary,
    changelog: parseChangelog(changelogSource),
    changelogLanguage,
    pages,
    readingOrder: pages.filter((page) => page.kind !== 'home'),
    bySlug: new Map(pages.map((page) => [page.slug, page])),
    byPath: new Map(pages.map((page) => [page.path.toLowerCase(), page])),
  };
}

const contents: Record<Language, DocsContent> = { en: buildContent('en'), fr: buildContent('fr') };

/** L'aide dans la langue de l'application. */
export const docsContent = (): DocsContent => contents[language()];

/**
 * Ancre d'un titre selon la langue de l'aide (les titres sont traduits) : `docAnchor('two-roles', 'deux-rôles')`.
 * Les ancres citées dans le code sont listées et vérifiées par test/i18n.test.ts.
 */
export const docAnchor = (en: string, fr: string): string => (language() === 'fr' ? fr : en);

export const pageBySlug = (slug: string): DocPage | null => docsContent().bySlug.get(slug) ?? null;

/** Ancre d'une version dans la page Nouveautés : celle de son titre sur GitHub (« 103---2026-10-02 »). */
export const releaseAnchor = (release: ChangelogRelease): string => headingSlug(release.heading);

/** Adresse GitHub d'un fichier du dépôt. */
export const repoFileUrl = (path: string): string => `${APP_REPO_URL}/blob/main/${path}`;

export type DocLink =
  { kind: 'page'; slug: string; anchor: string | null } | { kind: 'external'; url: string } | { kind: 'none' };

/**
 * Cible d'un lien écrit dans le fichier `from` : une page de l'aide (avec son ancre), une adresse web, ou un fichier du
 * dépôt hors de la documentation, ouvert sur GitHub.
 */
export function resolveLink(from: string, href: string): DocLink {
  if (isExternalLink(href)) return /^(https|mailto):/i.test(href) ? { kind: 'external', url: href } : { kind: 'none' };
  const { path, anchor } = splitHref(href);
  const { byPath } = docsContent();
  if (!path) return { kind: 'page', slug: byPath.get(from.toLowerCase())?.slug ?? HOME, anchor };
  const target = resolveRepoPath(from, path);
  if (!target) return { kind: 'none' };
  const page = byPath.get(target.toLowerCase());
  if (page) return { kind: 'page', slug: page.slug, anchor };
  return { kind: 'external', url: `${repoFileUrl(target)}${anchor ? `#${anchor}` : ''}` };
}
