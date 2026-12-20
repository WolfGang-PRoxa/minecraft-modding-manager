import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  CloudUpload,
  Download,
  ExternalLink,
  House,
  LifeBuoy,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { releaseHasChanges } from '../../../shared/changelog';
import { frenchSpacing, inlineText } from '../../../shared/docs';
import { IconButton } from '../components/Button';
import { Logo } from '../components/Logo';
import { useStore } from '../store';
import { ChangelogPage } from './ChangelogPage';
import {
  CHANGELOG_PAGE,
  docAnchor,
  docsContent,
  HOME,
  pageBySlug,
  releaseAnchor,
  repoFileUrl,
  type DocLink,
  type DocPage,
} from './content';
import { DocMarkdown } from './DocMarkdown';
import { searchDocs, type SearchHit } from './search';
import { useDocs } from './store';
import { APP_NAME } from '../../../shared/config';
import { t } from '../lib/i18n';

/** Hauteur réservée à la barre du haut de la page, pour qu'une ancre ne s'y cache pas. */
const TOP_OFFSET = 96;

interface TocEntry {
  id: string;
  text: string;
  depth: number;
}

function tocFor(page: DocPage): TocEntry[] {
  if (page.kind === 'changelog') {
    return docsContent()
      .changelog.releases.filter((release) => release.version !== null && releaseHasChanges(release))
      .map((release) => ({
        id: releaseAnchor(release),
        text: t('common.versionNumber', { version: release.version ?? '' }),
        depth: 2,
      }));
  }
  return page.headings.filter((heading) => heading.depth === 2 || heading.depth === 3);
}

/** Une fenêtre de dialogue est-elle ouverte par-dessus l'aide ? Elle garde alors la main sur le clavier. */
const modalOpen = () => document.querySelector('[aria-modal="true"]') !== null;

/** Description d'une page du sommaire (« : ce que fait… ») présentée seule : « Ce que fait… ». */
const describe = (description: string) =>
  frenchSpacing(inlineText(description).replace(/^\p{Ll}/u, (c) => c.toUpperCase()));

function NavLink({
  active,
  onClick,
  children,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[13px] transition ${
        active ? 'bg-tint/10 font-semibold text-ink-100' : 'text-ink-300 hover:bg-tint/[0.05] hover:text-ink-100'
      }`}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {badge}
    </button>
  );
}

function Sidebar({ searchRef }: { searchRef: RefObject<HTMLInputElement | null> }) {
  const { summary, pages } = docsContent();
  const location = useDocs((s) => s.location);
  const query = useDocs((s) => s.query);
  const setQuery = useDocs((s) => s.setQuery);
  const navigate = useDocs((s) => s.navigate);
  const updatedFrom = useDocs((s) => s.updatedFrom);
  const appVersion = useStore((s) => s.appVersion);
  const update = useStore((s) => s.catalog?.appUpdate?.version ?? null);
  const searching = query.trim() !== '';

  const changelogBadge = update ? (
    <span className="rounded-md bg-sky-400/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">{update}</span>
  ) : updatedFrom ? (
    <span className="size-2 rounded-full bg-sky-300" title={t('docs.whatSNewSince')} />
  ) : null;

  return (
    <aside
      data-layout-fluid="help-sidebar"
      className="flex w-[clamp(260px,15vw,360px)] shrink-0 flex-col border-r border-tint/[0.06] bg-ink-950/40"
    >
      <div className="px-4 pt-5 pb-3">
        <div className="mb-4 flex items-center gap-2.5 px-1">
          <BookOpen size={18} className="text-grass-300" />
          <span className="font-display text-lg font-semibold tracking-tight text-ink-100">{t('docs.help')}</span>
        </div>
        <label className="flex h-10 items-center gap-2 rounded-xl bg-ink-950/70 px-3 ring-1 ring-inset ring-tint/10 focus-within:ring-grass-400/60">
          <Search size={15} className="shrink-0 text-ink-500" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              const first = searchDocs(query)[0];
              if (first) navigate({ slug: first.section.slug, anchor: first.section.anchor });
            }}
            placeholder={t('docs.searchHelp')}
            aria-label={t('docs.searchHelp')}
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-sm text-ink-100 outline-none placeholder:text-ink-500"
          />
          <kbd className="shrink-0 rounded-md bg-tint/[0.06] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-ink-400">
            Ctrl K
          </kbd>
        </label>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-6" aria-label={t('docs.helpPages')}>
        <NavLink active={!searching && location.slug === HOME} onClick={() => navigate({ slug: HOME })}>
          <span className="inline-flex items-center gap-2">
            <House size={14} /> {t('docs.home')}
          </span>
        </NavLink>
        {summary.groups.map((group) => (
          <div key={group.title} className="mt-5">
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-widest text-ink-500 uppercase">
              {group.title}
            </p>
            {pages
              .filter((page) => page.group === group.title)
              .map((page) => (
                <NavLink
                  key={page.slug}
                  active={!searching && location.slug === page.slug}
                  onClick={() => navigate({ slug: page.slug })}
                  badge={page.slug === CHANGELOG_PAGE ? changelogBadge : undefined}
                >
                  {page.title}
                </NavLink>
              ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-tint/[0.06] px-5 py-3 text-xs text-ink-500">
        {APP_NAME} {appVersion && `v${appVersion}`}
      </div>
    </aside>
  );
}

function QuickLink({
  icon: Icon,
  title,
  text,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-start gap-4 rounded-2xl bg-tint/[0.03] p-5 text-left ring-1 ring-inset ring-tint/[0.07] transition hover:bg-tint/[0.06] hover:ring-tint/15"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-grass-400/10 text-grass-300 ring-1 ring-inset ring-grass-400/20">
        <Icon size={19} />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1 font-semibold text-ink-100">
          {title}
          <ChevronRight
            size={15}
            className="text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-ink-300"
          />
        </span>
        <span className="mt-1 block text-sm leading-relaxed text-ink-400">{text}</span>
      </span>
    </button>
  );
}

function HomePage() {
  const { summary, pages } = docsContent();
  const navigate = useDocs((s) => s.navigate);
  const appVersion = useStore((s) => s.appVersion);
  const update = useStore((s) => s.catalog?.appUpdate?.version ?? null);
  const go = (slug: string, anchor: string | null = null) => navigate({ slug, anchor });

  return (
    <div>
      <div className="flex items-center gap-4">
        <Logo size={52} className="drop-shadow-xl" />
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink-100">
            {summary.title || t('docs.help')}
          </h1>
          {appVersion && <p className="mt-1 text-sm text-ink-400">{t('common.versionNumber2', { appVersion })}</p>}
        </div>
      </div>
      <p className="mt-6 text-[1.05rem] leading-relaxed text-ink-300">
        {t('docs.everythingNeedKnowInstall')} <span className="font-semibold text-ink-200">Ctrl + K</span>.
      </p>

      <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(17rem,100%),1fr))] gap-3">
        <QuickLink
          icon={Download}
          title={t('docs.installModpack')}
          text={t('docs.firstClickPlayingCurseforge')}
          onClick={() => go('library', docAnchor('installing-a-modpack', 'installer-un-modpack'))}
        />
        <QuickLink
          icon={CloudUpload}
          title={t('docs.publishMyModpacks')}
          text={t('docs.becomePublisherGetGrips')}
          onClick={() => go('studio')}
        />
        <QuickLink
          icon={LifeBuoy}
          title={t('docs.solveProblem')}
          text={t('docs.errorMessagesTheirCause')}
          onClick={() => go('troubleshooting')}
        />
        <QuickLink
          icon={Sparkles}
          title={t('common.whatsNew')}
          text={update ? t('docs.versionAvailableFindOut', { update }) : t('docs.applicationSVersionHistory')}
          onClick={() => go(CHANGELOG_PAGE)}
        />
      </div>

      <div className="doc-sections mt-10">
        {summary.groups.map((group) => (
          <section key={group.title} className="doc-section">
            <h2 className="mb-3 text-xs font-semibold tracking-widest text-ink-400 uppercase">{group.title}</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))] items-start gap-2">
              {pages
                .filter((page) => page.group === group.title)
                .map((page) => (
                  <button
                    key={page.slug}
                    type="button"
                    onClick={() => go(page.slug)}
                    className="rounded-xl px-4 py-3 text-left transition hover:bg-tint/[0.05]"
                  >
                    <span className="font-medium text-ink-100">{page.title}</span>
                    {page.description && (
                      <span className="mt-0.5 block text-sm leading-snug text-ink-400">
                        {describe(page.description)}
                      </span>
                    )}
                  </button>
                ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function SearchResults({ query }: { query: string }) {
  const navigate = useDocs((s) => s.navigate);
  const hits = useMemo(() => searchDocs(query), [query]);

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink-100">{t('docs.search')}</h1>
      <p className="mt-2 text-sm text-ink-400">
        {hits.length === 0
          ? t('docs.noResultsTryOther', { trim: query.trim() })
          : t('docs.results', { count: hits.length, query: query.trim() })}
      </p>
      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(26rem,100%),1fr))] items-start gap-2">
        {hits.map((hit: SearchHit) => (
          <button
            key={`${hit.section.slug}#${hit.section.anchor ?? ''}`}
            type="button"
            onClick={() => navigate({ slug: hit.section.slug, anchor: hit.section.anchor })}
            className="block w-full rounded-2xl bg-tint/[0.03] px-5 py-4 text-left ring-1 ring-inset ring-tint/[0.06] transition hover:bg-tint/[0.06] hover:ring-tint/15"
          >
            <span className="flex items-center gap-1.5 text-xs text-ink-500">
              {hit.section.group && (
                <>
                  {hit.section.group} <ChevronRight size={12} />
                </>
              )}
              {hit.section.pageTitle}
            </span>
            <span className="mt-1 block font-semibold text-ink-100">{hit.section.heading}</span>
            {hit.snippet.length > 0 && (
              <span className="mt-1.5 block text-sm leading-relaxed text-ink-400">
                {hit.snippet.map((part, i) =>
                  part.hit ? (
                    <mark key={i} className="rounded bg-grass-400/20 px-0.5 text-ink-100">
                      {part.text}
                    </mark>
                  ) : (
                    <span key={i}>{frenchSpacing(part.text)}</span>
                  ),
                )}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function PageFooter({ page, onLink }: { page: DocPage; onLink: (link: DocLink) => void }) {
  const { readingOrder } = docsContent();
  const navigate = useDocs((s) => s.navigate);
  const index = readingOrder.findIndex((p) => p.slug === page.slug);
  const previous = index > 0 ? readingOrder[index - 1] : null;
  const next = index >= 0 && index < readingOrder.length - 1 ? readingOrder[index + 1] : null;

  return (
    <footer className="mt-16 border-t border-tint/[0.06] pt-6">
      <div className="grid grid-cols-2 gap-3">
        {previous ? (
          <button
            type="button"
            onClick={() => navigate({ slug: previous.slug })}
            className="rounded-2xl px-5 py-4 text-left ring-1 ring-inset ring-tint/[0.07] transition hover:bg-tint/[0.04]"
          >
            <span className="flex items-center gap-1.5 text-xs text-ink-500">
              <ArrowLeft size={13} /> {t('docs.previous')}
            </span>
            <span className="mt-1 block font-semibold text-ink-100">{previous.title}</span>
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button
            type="button"
            onClick={() => navigate({ slug: next.slug })}
            className="rounded-2xl px-5 py-4 text-right ring-1 ring-inset ring-tint/[0.07] transition hover:bg-tint/[0.04]"
          >
            <span className="flex items-center justify-end gap-1.5 text-xs text-ink-500">
              {t('docs.next')} <ArrowRight size={13} />
            </span>
            <span className="mt-1 block font-semibold text-ink-100">{next.title}</span>
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => onLink({ kind: 'external', url: repoFileUrl(page.path) })}
        className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 transition hover:text-ink-200"
      >
        {t('docs.viewPageGithub')} <ExternalLink size={12} />
      </button>
    </footer>
  );
}

function Toc({
  entries,
  active,
  onSelect,
}: {
  entries: TocEntry[];
  active: string | null;
  onSelect: (id: string) => void;
}) {
  if (entries.length < 2) return null;
  return (
    <nav className="sticky top-0 max-h-full overflow-y-auto py-10 pr-6" aria-label={t('docs.page')}>
      <p className="mb-3 text-[11px] font-semibold tracking-widest text-ink-500 uppercase">{t('docs.page')}</p>
      <ul className="space-y-0.5 border-l border-tint/[0.07]">
        {entries.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => onSelect(entry.id)}
              className={`-ml-px block w-full border-l py-1 text-left text-[13px] leading-snug transition ${
                entry.depth === 3 ? 'pl-6' : 'pl-3.5'
              } ${
                active === entry.id
                  ? 'border-grass-400 font-medium text-grass-300'
                  : 'border-transparent text-ink-400 hover:border-ink-500 hover:text-ink-200'
              }`}
            >
              {entry.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * L'aide de l'application : la documentation de docs/ et les nouveautés, dans la zone de contenu de la fenêtre
 * (la barre de titre et la proposition de mise à jour restent visibles). Bouton « Aide » ou F1.
 */
export function DocsCenter() {
  const open = useDocs((s) => s.open);
  const location = useDocs((s) => s.location);
  const seq = useDocs((s) => s.seq);
  const query = useDocs((s) => s.query);
  const history = useDocs((s) => s.history);
  const navigate = useDocs((s) => s.navigate);
  const back = useDocs((s) => s.back);
  const close = useDocs((s) => s.close);
  const setQuery = useDocs((s) => s.setQuery);
  const scroller = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState<string | null>(null);

  const page = pageBySlug(location.slug) ?? pageBySlug(HOME)!;
  const searching = query.trim() !== '';
  const toc = useMemo(() => tocFor(page), [page]);

  const onLink = useCallback(
    (link: DocLink) => {
      if (link.kind === 'external') void window.api.openExternal(link.url);
      else if (link.kind === 'page') navigate({ slug: link.slug, anchor: link.anchor });
    },
    [navigate],
  );

  const scrollTo = useCallback((id: string, smooth: boolean) => {
    const container = scroller.current;
    const target = container?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!container || !target) return;
    const top =
      target.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop -
      TOP_OFFSET +
      24;
    container.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    // La section visée est brièvement mise en évidence.
    target.removeAttribute('data-flash');
    void target.offsetWidth;
    target.setAttribute('data-flash', '');
  }, []);

  // Chaque navigation : en haut de la page, ou sur l'ancre demandée.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      if (location.anchor && !searching) scrollTo(location.anchor, false);
      else scroller.current?.scrollTo({ top: 0 });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, seq, searching, location.anchor, scrollTo]);

  // À l'ouverture, les touches de défilement agissent sur la page.
  useEffect(() => {
    if (open) scroller.current?.focus({ preventScroll: true });
  }, [open]);

  // Section en cours de lecture, pour « Sur cette page ».
  useEffect(() => {
    const container = scroller.current;
    if (!open || !container) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const limit = container.getBoundingClientRect().top + TOP_OFFSET + 8;
      let current: string | null = toc[0]?.id ?? null;
      for (const entry of toc) {
        const element = container.querySelector(`#${CSS.escape(entry.id)}`);
        if (element && element.getBoundingClientRect().top <= limit) current = entry.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [open, toc, seq]);

  // Raccourcis de l'aide. Écoutés à la capture : `Échap` ferme l'aide sans fermer aussi ce qu'elle recouvre
  // (panneau de détails), mais laisse une fenêtre de dialogue ouverte par-dessus se fermer d'abord.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (useDocs.getState().query) setQuery('');
        else close();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, close, back, setQuery]);

  if (!open) return null;

  // « Aide › Jouer › La bibliothèque » ; un groupe qui porte le nom de sa page n'est pas répété.
  const crumbs = searching
    ? [t('docs.search')]
    : page.kind === 'home'
      ? []
      : [...new Set([page.group, page.title].filter((crumb): crumb is string => Boolean(crumb)))];

  return (
    <section
      aria-label={t('docs.help')}
      className="animate-fade-in absolute inset-0 z-[45] flex bg-ink-900"
      onMouseUp={(e) => {
        // Bouton « précédent » de la souris.
        if (e.button === 3) back();
      }}
    >
      <Sidebar searchRef={searchRef} />

      <div ref={scroller} tabIndex={-1} className="relative min-w-0 flex-1 overflow-y-auto outline-none">
        <div className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-tint/[0.05] bg-ink-900/85 px-6 backdrop-blur-xl">
          <IconButton icon={ArrowLeft} label={t('docs.backAlt')} disabled={history.length === 0} onClick={back} />
          <div className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
            <button
              type="button"
              onClick={() => navigate({ slug: HOME })}
              className="shrink-0 text-ink-400 transition hover:text-ink-100"
            >
              {t('docs.help')}
            </button>
            {crumbs.map((crumb, i) => (
              <span key={i} className="flex min-w-0 items-center gap-1.5">
                <ChevronRight size={14} className="shrink-0 text-ink-600" />
                <span className={`truncate ${i === crumbs.length - 1 ? 'font-semibold text-ink-100' : 'text-ink-400'}`}>
                  {crumb}
                </span>
              </span>
            ))}
          </div>
          <IconButton icon={X} label={t('docs.closeHelpEsc')} onClick={close} />
        </div>

        <article
          key={searching ? 'recherche' : page.slug}
          data-layout="help"
          className="px-[clamp(1.5rem,3vw,4rem)] pt-10 pb-20"
        >
          {searching ? (
            <SearchResults query={query} />
          ) : page.kind === 'home' ? (
            <HomePage />
          ) : page.kind === 'changelog' ? (
            <>
              <ChangelogPage title={page.title} onLink={onLink} />
              <PageFooter page={page} onLink={onLink} />
            </>
          ) : (
            <>
              <DocMarkdown
                markdown={page.markdown}
                path={page.path}
                headings={page.headings}
                onLink={onLink}
                sections
              />
              <PageFooter page={page} onLink={onLink} />
            </>
          )}
        </article>
      </div>

      {!searching && toc.length > 1 && (
        <div data-layout-fluid="help-toc" className="hidden w-[clamp(200px,11vw,300px)] shrink-0 xl:block">
          <Toc entries={toc} active={active} onSelect={(id) => scrollTo(id, true)} />
        </div>
      )}
    </section>
  );
}
