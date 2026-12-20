// La vue du publieur par profil CurseForge : l'arborescence des dossiers de CurseForge (à gauche) et le détail d'un
// profil face au modpack qui en vient.
import { useMemo, useState, type ReactNode } from 'react';
import {
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Download,
  ExternalLink,
  FlaskConical,
  Folder,
  FolderOpen,
  FolderPlus,
  History,
  LayoutGrid,
  Link2,
  PackagePlus,
  RefreshCw,
  Search,
  Unlink,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PackView, ProfileState, ProfileView } from '../../../shared/studio';
import { Button } from '../components/Button';
import { KIND_UI } from './ModCard';
import { releaseVersion } from '../../../shared/releases';
import { Select } from '../components/Select';
import { formatLoader, formatRelative } from '../lib/format';
import { PackCard } from './PackCard';
import { ProfileUpdates } from './ProfileUpdates';
import { openLink, openPath, useStudio, type Selection } from './store';
import { t } from '../lib/i18n';

const STATE_DOT: Record<ProfileState, { className: string; label: (p: ProfileView) => string } | null> = {
  unlinked: null,
  'no-version': { className: 'bg-ink-400', label: () => t('studio.profiles.modpackWithoutVersion') },
  'up-to-date': {
    className: 'bg-grass-400',
    label: (p) => t('studio.profiles.upDateV', { matchingVersion: p.matchingVersion }),
  },
  older: {
    className: 'bg-amber-glow',
    label: (p) => t('studio.profiles.modsOlderVersionV', { matchingVersion: p.matchingVersion }),
  },
  changed: { className: 'bg-sky-400', label: () => t('studio.profiles.changedSinceLatestVersion') },
};

const CLOSED_KEY = 'studio.closedFolders';

function loadClosed(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLOSED_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

const sameSelection = (a: Selection, b: Selection) =>
  a.kind === b.kind &&
  (a.kind !== 'profile' || a.path === (b as typeof a).path) &&
  (a.kind !== 'pack' || a.folder === (b as typeof a).folder);

function SidebarItem({
  selected,
  onClick,
  children,
  title,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition ${
        selected
          ? 'bg-grass-400/12 text-ink-100 ring-1 ring-inset ring-grass-400/30'
          : 'text-ink-300 hover:bg-tint/[0.05] hover:text-ink-100'
      }`}
    >
      {children}
    </button>
  );
}

function ProfileItem({ profile, selected, onClick }: { profile: ProfileView; selected: boolean; onClick: () => void }) {
  const dot = STATE_DOT[profile.state];
  const meta = [profile.minecraftVersion, formatLoader(profile.modLoader)?.split(' ')[0]].filter(Boolean).join(' · ');
  return (
    <SidebarItem selected={selected} onClick={onClick} title={dot?.label(profile)}>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{profile.name}</span>
        <span className="block truncate text-[11px] text-ink-500">
          {meta}
          {profile.pack && <span className="text-ink-400"> · {profile.pack.name}</span>}
        </span>
      </span>
      {profile.installedPack && (
        <Download size={13} className="shrink-0 text-ink-500" aria-label={t('studio.profiles.installedApplication')} />
      )}
      {(profile.trialOf || profile.trialPath) && (
        <FlaskConical
          size={13}
          className="shrink-0 text-violet-300"
          aria-label={profile.trialOf ? t('studio.profiles.trialCopy') : t('studio.profiles.trialProgress')}
        />
      )}
      {profile.curseforgeProjectId && !profile.installedPack && (
        <span
          className="shrink-0 text-[10px] font-bold text-curseforge"
          title={t('studio.profiles.installationCurseforgeModpack')}
        >
          CF
        </span>
      )}
      {dot && <span className={`size-2 shrink-0 rounded-full ${dot.className}`} />}
    </SidebarItem>
  );
}

/**
 * Éléments d'une section : d'abord ses groupes (`group` de pack.json), en sous-dossiers repliables, puis ceux qui n'ont
 * pas de groupe. Un groupe qui contient la sélection reste ouvert.
 */
function GroupedItems({
  section,
  packs,
  closed,
  toggle,
  isSelected,
  render,
}: {
  section: string;
  packs: PackView[];
  closed: Set<string>;
  toggle: (key: string) => void;
  isSelected: (pack: PackView) => boolean;
  render: (pack: PackView) => ReactNode;
}) {
  const groups = new Map<string, PackView[]>();
  for (const pack of packs) if (pack.group) groups.set(pack.group, [...(groups.get(pack.group) ?? []), pack]);
  const names = [...groups.keys()].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
  return (
    <>
      {names.map((name) => {
        const items = groups.get(name)!;
        const key = `group:${section}:${name}`;
        const open = !closed.has(key) || items.some(isSelected);
        return (
          <div key={key}>
            <button
              type="button"
              onClick={() => toggle(key)}
              className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-sm text-ink-300 transition hover:bg-tint/[0.05] hover:text-ink-100"
            >
              {open ? <ChevronDown size={14} className="shrink-0" /> : <ChevronRight size={14} className="shrink-0" />}
              {open ? (
                <FolderOpen size={14} className="shrink-0 text-ink-400" />
              ) : (
                <Folder size={14} className="shrink-0 text-ink-400" />
              )}
              <span className="flex-1 truncate font-medium">{name}</span>
              <span className="text-xs text-ink-500">{items.length}</span>
            </button>
            {open && (
              <div className="mt-0.5 ml-4 space-y-0.5 border-l border-tint/[0.06] pl-1.5">{items.map(render)}</div>
            )}
          </div>
        );
      })}
      {packs.filter((p) => !p.group).map(render)}
    </>
  );
}

/** Arborescence : tous les modpacks, les dossiers de CurseForge et leurs profils, les modpacks sans profil. */
/** Sections de la colonne de gauche pour les contenus qui ne sont pas des modpacks. */
const CONTENT_SECTIONS = [
  {
    kind: 'mod',
    get title() {
      return t('studio.profiles.mods');
    },
  },
  {
    kind: 'resourcepack',
    get title() {
      return t('studio.profiles.resourcePacks');
    },
  },
  {
    kind: 'shader',
    get title() {
      return t('studio.profiles.shaders');
    },
  },
  {
    kind: 'plugin',
    get title() {
      return t('studio.profiles.plugins');
    },
  },
] as const;

export function ProfilesSidebar() {
  const library = useStudio((s) => s.library);
  const overview = useStudio((s) => s.overview);
  const selection = useStudio((s) => s.selection);
  const select = useStudio((s) => s.select);
  const refresh = useStudio((s) => s.refresh);
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState(loadClosed);

  const wanted = query.trim().toLowerCase();
  const matches = (p: ProfileView) =>
    !wanted || p.name.toLowerCase().includes(wanted) || Boolean(p.pack?.name.toLowerCase().includes(wanted));
  const toggle = (key: string) => {
    const next = new Set(closed);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setClosed(next);
    try {
      localStorage.setItem(CLOSED_KEY, JSON.stringify([...next]));
    } catch {
      // préférence facultative
    }
  };

  return (
    <aside
      data-layout-fluid="studio-sidebar"
      className="flex w-[clamp(240px,14vw,380px)] shrink-0 flex-col border-r border-tint/[0.05] bg-ink-900/40"
    >
      <div className="flex items-center gap-2 p-4 pb-3">
        <div className="relative flex-1">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('studio.profiles.searchProfile')}
            className="w-full rounded-lg bg-ink-950/60 py-2 pr-3 pl-9 text-sm text-ink-100 ring-1 ring-tint/[0.06] outline-none placeholder:text-ink-500 focus:ring-grass-400/50"
          />
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          title={t('studio.profiles.rereadCurseforgeProfiles')}
          className="rounded-lg p-2 text-ink-400 transition hover:bg-tint/[0.06] hover:text-ink-100"
        >
          <RefreshCw size={15} />
        </button>
      </div>
      <nav className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-6">
        <SidebarItem selected={selection.kind === 'all'} onClick={() => select({ kind: 'all' })}>
          <LayoutGrid size={16} className="shrink-0" />
          <span className="flex-1 font-medium">{t('studio.profiles.allMyContent')}</span>
          <span className="text-xs text-ink-500">{overview?.packs.length ?? 0}</span>
        </SidebarItem>

        {library?.error && <p className="px-2.5 text-xs leading-relaxed text-amber-glow">{library.error}</p>}
        {!library && <p className="px-2.5 text-xs text-ink-500">{t('studio.profiles.readingCurseforgeProfiles')}</p>}

        {library?.folders.map((folder) => {
          const key = folder.id ?? t('studio.profiles.none');
          const shown = folder.profiles.filter(matches);
          if (wanted && !shown.length) return null;
          const open = Boolean(wanted) || !closed.has(key);
          return (
            <div key={key}>
              <button
                type="button"
                onClick={() => toggle(key)}
                className="flex w-full items-center gap-1.5 px-1.5 py-1 text-xs font-semibold tracking-wide text-ink-400 uppercase transition hover:text-ink-200"
              >
                {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <Folder size={13} />
                <span className="flex-1 truncate text-left">{folder.name}</span>
                <span className="font-normal text-ink-500">{folder.profiles.length}</span>
              </button>
              {open && (
                <div className="mt-0.5 space-y-0.5">
                  {shown.map((profile) => {
                    const target: Selection = { kind: 'profile', path: profile.path };
                    return (
                      <ProfileItem
                        key={profile.path}
                        profile={profile}
                        selected={sameSelection(selection, target)}
                        onClick={() => select(target)}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {!wanted &&
          CONTENT_SECTIONS.map(({ kind, title }) => {
            const items = (overview?.packs ?? []).filter((p) => p.type === kind);
            if (!items.length) return null;
            const Icon = KIND_UI[kind]!.icon;
            return (
              <div key={kind}>
                <p className="px-1.5 py-1 text-xs font-semibold tracking-wide text-ink-400 uppercase">{title}</p>
                <GroupedItems
                  section={kind}
                  packs={items}
                  closed={closed}
                  toggle={toggle}
                  isSelected={(pack) => sameSelection(selection, { kind: 'pack', folder: pack.folder })}
                  render={(pack) => {
                    const target: Selection = { kind: 'pack', folder: pack.folder };
                    const latest = pack.contentVersions[0]?.version;
                    return (
                      <SidebarItem
                        key={pack.folder}
                        selected={sameSelection(selection, target)}
                        onClick={() => select(target)}
                      >
                        <Icon size={15} className="shrink-0 text-ink-400" />
                        <span className="flex-1 truncate">{pack.name}</span>
                        {latest && (
                          <span className="text-xs text-ink-500">
                            {kind === 'mod' || kind === 'plugin' ? releaseVersion(latest).split('-')[0] : `v${latest}`}
                          </span>
                        )}
                      </SidebarItem>
                    );
                  }}
                />
              </div>
            );
          })}

        {library && library.packsWithoutProfile.length > 0 && !wanted && (
          <div>
            <p className="px-1.5 py-1 text-xs font-semibold tracking-wide text-ink-400 uppercase">
              {t('studio.profiles.modpacksWithoutProfile')}
            </p>
            <GroupedItems
              section="modpack"
              packs={library.packsWithoutProfile.flatMap(
                (folder) => overview?.packs.find((p) => p.folder === folder) ?? [],
              )}
              closed={closed}
              toggle={toggle}
              isSelected={(pack) => sameSelection(selection, { kind: 'pack', folder: pack.folder })}
              render={(pack) => {
                const target: Selection = { kind: 'pack', folder: pack.folder };
                return (
                  <SidebarItem
                    key={pack.folder}
                    selected={sameSelection(selection, target)}
                    onClick={() => select(target)}
                  >
                    <span className="truncate">{pack.name}</span>
                  </SidebarItem>
                );
              }}
            />
          </div>
        )}
      </nav>
    </aside>
  );
}

function Banner({
  icon: Icon,
  tone,
  children,
  actions,
}: {
  icon: LucideIcon;
  tone: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className={`mt-5 flex flex-wrap items-center gap-4 rounded-2xl px-5 py-4 ring-1 ring-inset ${tone}`}>
      <Icon size={20} className="shrink-0" />
      <div className="min-w-0 flex-1 text-sm text-ink-100">{children}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Choix d'un modpack (ou d'un profil) à lier, et bouton « Lier ». */
function LinkPicker({
  options,
  onLink,
}: {
  options: Array<{ value: string; label: string }>;
  onLink: (value: string) => void;
}) {
  const [value, setValue] = useState('');
  if (!options.length) return null;
  return (
    <div className="flex items-center gap-2">
      <Select
        label={t('studio.profiles.link2')}
        value={value}
        onChange={setValue}
        options={options}
        placeholder={t('studio.profiles.choose')}
        size="sm"
        className="w-56"
      />
      <Button size="sm" icon={Link2} disabled={!value} onClick={() => onLink(value)}>
        {t('studio.profiles.link')}
      </Button>
    </div>
  );
}

function ProfileStatus({ profile, pack }: { profile: ProfileView; pack: PackView | null }) {
  const openDialog = useStudio((s) => s.openDialog);
  const run = useStudio((s) => s.run);
  const packs = useStudio((s) => s.overview?.packs ?? []);
  const createVersion = (label: string, variant: 'primary' | 'secondary' = 'primary') =>
    pack && (
      <Button
        size="sm"
        variant={variant}
        icon={PackagePlus}
        onClick={() => openDialog({ kind: 'import', folder: pack.folder, profilePath: profile.path })}
      >
        {label}
      </Button>
    );

  if (profile.trialOf) return null;
  if (profile.installedPack) {
    return (
      <Banner icon={Download} tone="bg-tint/[0.04] text-ink-300 ring-tint/[0.08]">
        {t('studio.profiles.installedApplicationGithubV', {
          id: profile.installedPack.id,
          version: profile.installedPack.version,
        })}
      </Banner>
    );
  }
  if (!pack) {
    return (
      <Banner
        icon={FolderPlus}
        tone="bg-tint/[0.04] text-ink-200 ring-tint/[0.08]"
        actions={
          <>
            <Button
              size="sm"
              variant="primary"
              icon={FolderPlus}
              onClick={() => openDialog({ kind: 'from-profile', profilePath: profile.path, profileName: profile.name })}
            >
              {t('studio.profiles.createModpackProfile')}
            </Button>
            <LinkPicker
              options={packs.map((p) => ({ value: p.folder, label: p.name }))}
              onLink={(folder) =>
                void run(window.studio.linkProfile(folder, profile.path), t('studio.profiles.profileLinkedModpack'))
              }
            />
          </>
        }
      >
        {profile.curseforgeProjectId ? (
          <>
            <strong className="font-semibold">{t('studio.profiles.installationModpackPublishedCurseforge')}</strong>{' '}
            <span className="text-ink-300">{t('studio.profiles.ifOneYoursLink')}</span>
          </>
        ) : (
          <>
            <strong className="font-semibold">{t('studio.profiles.noModpackComesProfile')}</strong>{' '}
            <span className="text-ink-300">{t('studio.profiles.createOneV1Zipped')}</span>
          </>
        )}
      </Banner>
    );
  }

  const latest = pack.versions[0];
  const banner = (() => {
    switch (profile.state) {
      case 'no-version':
        return (
          <Banner
            icon={PackagePlus}
            tone="bg-tint/[0.04] text-ink-200 ring-tint/[0.08]"
            actions={createVersion(t('studio.profiles.createV1Profile'))}
          >
            <strong className="font-semibold">{t('studio.profiles.hasNoVersionYet', { name: pack.name })}</strong>
          </Banner>
        );
      case 'up-to-date':
        return (
          <Banner icon={CircleCheck} tone="bg-grass-400/10 text-grass-400 ring-grass-400/25">
            <strong className="font-semibold">{t('studio.profiles.upDate')}</strong>{' '}
            <span className="text-ink-300">
              {t('studio.profiles.profileHasExactlyMods', { matchingVersion: profile.matchingVersion })}
            </span>
          </Banner>
        );
      case 'older':
        return (
          <Banner
            icon={History}
            tone="bg-amber-glow/10 text-amber-glow ring-amber-glow/25"
            actions={createVersion(t('studio.profiles.createVProfile', { nextVersion: pack.nextVersion }), 'secondary')}
          >
            <strong className="font-semibold">
              {t('studio.profiles.profileHasModsV', { matchingVersion: profile.matchingVersion })}
            </strong>{' '}
            <span className="text-ink-300">
              {t('studio.profiles.olderThanLatestVersion', { number: latest?.number })}
            </span>
          </Banner>
        );
      default:
        return (
          <Banner
            icon={RefreshCw}
            tone="bg-sky-400/10 text-sky-300 ring-sky-400/25"
            actions={createVersion(t('studio.profiles.createVProfile', { nextVersion: pack.nextVersion }))}
          >
            <strong className="font-semibold">
              {t('studio.profiles.profileHasChangedSince', { number: latest?.number })}
            </strong>{' '}
            <span className="text-ink-300">{t('studio.profiles.modsNoLongerThose')}</span>
          </Banner>
        );
    }
  })();

  return (
    <>
      {profile.link === 'guessed' && (
        <Banner
          icon={Link2}
          tone="bg-tint/[0.04] text-ink-200 ring-tint/[0.08]"
          actions={
            <Button
              size="sm"
              icon={Link2}
              onClick={() =>
                void run(window.studio.linkProfile(pack.folder, profile.path), t('studio.profiles.linkSaved'))
              }
            >
              {t('studio.profiles.confirm')}
            </Button>
          }
        >
          <strong className="font-semibold">{t('studio.profiles.profileSeemsSource', { name: pack.name })}</strong>{' '}
          <span className="text-ink-300">{t('studio.profiles.sameModsOneVersions')}</span>
        </Banner>
      )}
      {banner}
    </>
  );
}

/** Le détail d'un profil CurseForge, et le modpack qui en vient. */
export function ProfileDetail({ profile }: { profile: ProfileView }) {
  const library = useStudio((s) => s.library);
  const pack = useStudio((s) =>
    profile.pack ? (s.overview?.packs.find((p) => p.folder === profile.pack!.folder) ?? null) : null,
  );
  const run = useStudio((s) => s.run);
  const folder = library?.folders.find((f) => f.profiles.some((p) => p.path === profile.path));
  const meta = [
    profile.minecraftVersion && `Minecraft ${profile.minecraftVersion}`,
    formatLoader(profile.modLoader),
    profile.modCount !== null && `${profile.modCount} mod${profile.modCount > 1 ? 's' : ''}`,
    profile.lastPlayed && t('studio.profiles.played', { lastPlayed: formatRelative(profile.lastPlayed) }),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="space-y-6">
      <section className="animate-rise rounded-3xl bg-ink-850 p-6 ring-1 ring-tint/[0.06]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold tracking-widest text-curseforge uppercase">
              <Folder size={13} /> {folder?.name ?? 'CurseForge'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink-100">{profile.name}</h2>
            <p className="mt-1 text-sm text-ink-400">{meta}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile.curseforgeProjectId && (
              <Button
                size="sm"
                variant="ghost"
                icon={ExternalLink}
                onClick={() => openLink(`https://www.curseforge.com/projects/${profile.curseforgeProjectId}`)}
              >
                {t('studio.profiles.curseforge')}
              </Button>
            )}
            {pack && profile.link === 'saved' && (
              <Button
                size="sm"
                variant="ghost"
                icon={Unlink}
                onClick={() => void run(window.studio.linkProfile(pack.folder, null), t('studio.profiles.linkRemoved'))}
              >
                {t('studio.profiles.unlink')}
              </Button>
            )}
            <Button size="sm" variant="ghost" icon={FolderOpen} onClick={() => openPath(profile.path)}>
              {t('common.openFolder')}
            </Button>
          </div>
        </div>
        <ProfileStatus profile={profile} pack={pack} />
        <ProfileUpdates profile={profile} />
      </section>
      {pack && <PackCard pack={pack} index={1} />}
    </div>
  );
}

/** Un modpack dont le profil source n'est pas connu : sa carte, et de quoi le lier à un profil. */
export function UnlinkedPackDetail({ pack }: { pack: PackView }) {
  const library = useStudio((s) => s.library);
  const run = useStudio((s) => s.run);
  const options = useMemo(
    () =>
      (library?.folders ?? [])
        .flatMap((f) => f.profiles)
        .filter((p) => !p.installedPack)
        .map((p) => ({ value: p.path, label: p.pack ? `${p.name} (${p.pack.name})` : p.name })),
    [library],
  );
  return (
    <div className="space-y-6">
      <Banner
        icon={Link2}
        tone="bg-tint/[0.04] text-ink-200 ring-tint/[0.08]"
        actions={
          <LinkPicker
            options={options}
            onLink={(path) =>
              void run(window.studio.linkProfile(pack.folder, path), t('studio.profiles.profileLinkedModpack'))
            }
          />
        }
      >
        <strong className="font-semibold">
          {pack.profile
            ? t('studio.profiles.profileNoLongerCurseforge', { name: pack.profile.name })
            : t('studio.profiles.noCurseforgeProfileLinked')}
        </strong>{' '}
        <span className="text-ink-300">{t('studio.profiles.linkProfileVersionsCome')}</span>
      </Banner>
      <PackCard pack={pack} index={0} />
    </div>
  );
}
