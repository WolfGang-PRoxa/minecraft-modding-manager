import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import {
  BookOpen,
  Bug,
  ExternalLink,
  FolderCog,
  FolderOpen,
  Monitor,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { findRelease } from '../../../shared/changelog';
import { APP_REPO_URL, CURSEFORGE_DOWNLOAD_URL } from '../../../shared/config';
import { changelog, CHANGELOG_PAGE, HOME } from '../docs/content';
import { showDocs } from '../docs/store';
import { formatDate } from '../lib/format';
import { useStore } from '../store';
import { Button, IconButton } from './Button';
import { Toggle } from './Toggle';
import { Select } from './Select';
import { language, LANGUAGES, t } from '../lib/i18n';
import { CheckInterval } from './CheckInterval';
import {
  ClaudeCodeSetting,
  CurseForgeAccountSetting,
  HangarAccountSetting,
  MaintenanceSetting,
  ModrinthAccountSetting,
  WorkspaceFolderSetting,
} from '../studio/StudioSettings';
import { MAINTENANCE_SETTINGS_ID } from '../studio/maintenanceStore';
import { PlayerUsageSection } from './Usage';
import { AppearanceSection } from './Appearance';
import { WindowPlacementSection } from './WindowPlacement';
import { APP_NAME } from '../../../shared/config';

const SOURCE_LABELS = {
  settings: 'Choisi manuellement',
  curseforge: 'Détecté automatiquement depuis CurseForge',
  default: 'Emplacement par défaut de CurseForge',
};

/** Largeur à partir de laquelle les paramètres du publieur tiennent sur trois colonnes (`2xl` de Tailwind). */
const WIDE_QUERY = '(min-width: 1536px)';

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className="mb-4 break-inside-avoid scroll-mt-4 rounded-2xl bg-ink-800/50 p-5 ring-1 ring-inset ring-tint/[0.06]"
    >
      <h3 className="mb-3 text-xs font-semibold tracking-widest text-ink-400 uppercase">{title}</h3>
      {children}
    </section>
  );
}

export function SettingsDialog() {
  const open = useStore((s) => s.settingsOpen);
  const setOpen = useStore((s) => s.setSettingsOpen);
  const settings = useStore((s) => s.settings);
  const curseForge = useStore((s) => s.curseForge);
  const appVersion = useStore((s) => s.appVersion);
  const updateSettings = useStore((s) => s.updateSettings);
  const pickInstancesDir = useStore((s) => s.pickInstancesDir);
  const restartCurseForge = useStore((s) => s.restartCurseForge);
  const publisher = useStore((s) => s.settings?.role === 'publisher');
  const shortcut = useStore((s) => s.shortcut);
  const createShortcut = useStore((s) => s.createShortcut);
  const update = useStore((s) => s.catalog?.appUpdate ?? null);
  const checking = useStore((s) => s.refreshing);
  const checkAppUpdate = useStore((s) => s.checkAppUpdate);
  const openReport = useStore((s) => s.setReportOpen);
  const wide = useMediaQuery(WIDE_QUERY);
  const releasedOn = findRelease(changelog, appVersion)?.date ?? null;
  // L'aide s'affiche sous les fenêtres de dialogue : les paramètres se referment pour la laisser voir.
  const openDocs = (slug: string) => {
    setOpen(false);
    showDocs(slug);
  };

  useEffect(() => {
    if (!open) return;
    // Échap ferme la fenêtre ouverte par-dessus (éditeur de style), pas les paramètres.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && document.querySelectorAll('[aria-modal="true"]').length === 1) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open || !settings) return null;

  const languageSection = (
    <Section key="language" title={t('language.title')}>
      <div className="flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">{t('settings.language.label')}</div>
          <div className="mt-0.5 text-xs text-ink-400">{t('settings.language.hint')}</div>
        </div>
        <Select
          size="sm"
          label={t('settings.language.label')}
          value={settings.language ?? language()}
          options={LANGUAGES.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(value) => void updateSettings({ language: value })}
        />
      </div>
    </Section>
  );

  const usage = (
    <Section key="usage" title="Utilisation">
      <PlayerUsageSection />
    </Section>
  );

  const appearanceSection = (
    <Section key="appearance" title="Apparence">
      <AppearanceSection />
    </Section>
  );

  const curseForgeSection = (
    <Section key="curseforge" title="CurseForge">
      {curseForge?.installed ? (
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-ink-200">
              CurseForge est installé
              {curseForge.flavor === 'overwolf' ? ' (version Overwolf)' : ' (application autonome)'}.
            </p>
            <p className="mt-0.5 text-xs text-ink-400">
              Un modpack installé pendant que CurseForge était ouvert n’y apparaît pas ? Relance-le : il relit ses
              profils.
            </p>
          </div>
          <Button size="sm" icon={RotateCcw} onClick={() => void restartCurseForge()}>
            Relancer CurseForge
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 rounded-xl bg-amber-glow/10 p-4 ring-1 ring-inset ring-amber-glow/30">
          <p className="text-sm text-ink-100">CurseForge n’a pas été trouvé sur ce PC. Il est nécessaire pour jouer.</p>
          <Button
            size="sm"
            variant="primary"
            icon={ExternalLink}
            onClick={() => void window.api.openExternal(CURSEFORGE_DOWNLOAD_URL)}
          >
            Télécharger
          </Button>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">Ouvrir CurseForge après une installation</div>
          <div className="mt-0.5 text-xs text-ink-400">
            Le modpack y apparaît. S’il était déjà ouvert, l’application propose de le relancer.
          </div>
        </div>
        <Toggle
          label="Ouvrir CurseForge après une installation"
          checked={settings.openCurseForgeAfterInstall}
          onChange={(value) => void updateSettings({ openCurseForgeAfterInstall: value })}
        />
      </div>
    </Section>
  );

  const instances = (
    <Section key="instances" title="Dossier des instances">
      {curseForge && (
        <>
          <div className="rounded-xl bg-ink-950/60 px-4 py-3 font-mono text-[13px] break-all text-ink-100 ring-1 ring-inset ring-tint/[0.06] select-text">
            {curseForge.instancesDir}
          </div>
          <p className="mt-2 text-xs text-ink-400">
            {SOURCE_LABELS[curseForge.instancesDirSource]}
            {!curseForge.instancesDirExists && ' · le dossier sera créé à la première installation'}
          </p>
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={FolderCog} onClick={() => void pickInstancesDir()}>
          Modifier…
        </Button>
        {curseForge?.instancesDirExists && (
          <Button
            size="sm"
            variant="ghost"
            icon={FolderOpen}
            onClick={() => void window.api.openPath(curseForge.instancesDir)}
          >
            Ouvrir
          </Button>
        )}
        {settings.instancesDir && (
          <Button
            size="sm"
            variant="ghost"
            icon={RotateCcw}
            onClick={() => void updateSettings({ instancesDir: null })}
          >
            Détection automatique
          </Button>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-400">
        À modifier seulement si tu as changé le dossier d’installation dans les paramètres Minecraft de CurseForge.
      </p>
    </Section>
  );

  const shortcutSection = (
    <Section key="shortcut" title="Raccourci">
      <p className="text-sm text-ink-200">
        {shortcut?.onDesktop
          ? `${APP_NAME} a un raccourci sur ton bureau.`
          : 'Pas de raccourci sur ton bureau pour l’instant.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={Monitor} onClick={() => void createShortcut('desktop')}>
          {shortcut?.onDesktop ? 'Recréer sur le bureau' : 'Ajouter au bureau'}
        </Button>
        <Button size="sm" variant="ghost" icon={FolderOpen} onClick={() => void createShortcut('choose')}>
          Autre emplacement…
        </Button>
      </div>
    </Section>
  );

  const windowSection = (
    <Section key="window" title="Fenêtre à l’ouverture">
      <WindowPlacementSection />
    </Section>
  );

  const startup = (
    <Section key="startup" title="Démarrage et mises à jour">
      <div className="flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">Lancer avec Windows</div>
          <div className="mt-0.5 text-xs text-ink-400">Au démarrage du PC, l’application se lance d’elle-même.</div>
        </div>
        <Toggle
          label="Lancer avec Windows"
          checked={settings.launchAtStartup}
          onChange={(value) => void updateSettings({ launchAtStartup: value })}
        />
      </div>
      <div
        className={`mt-4 ml-4 flex items-center justify-between gap-6 border-l border-tint/10 pl-4 ${settings.launchAtStartup ? '' : 'opacity-50'}`}
      >
        <div>
          <div className="text-sm font-medium text-ink-100">Ouvrir la fenêtre au démarrage</div>
          <div className="mt-0.5 text-xs text-ink-400">
            Réduite dans la barre des tâches. Sinon, l’application démarre en arrière-plan : seule son icône apparaît en
            bas à droite de l’écran, et un clic l’ouvre aussitôt.
          </div>
        </div>
        <Toggle
          size="sm"
          label="Ouvrir la fenêtre au démarrage"
          disabled={!settings.launchAtStartup}
          checked={settings.launchMode === 'window'}
          onChange={(value) => void updateSettings({ launchMode: value ? 'window' : 'background' })}
        />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-ink-400">
        Fermer la fenêtre laisse l’application tourner en arrière-plan, prête à se rouvrir. Pour la quitter : clic droit
        sur son icône en bas à droite de l’écran (zone de notification), puis{' '}
        <strong className="font-semibold text-ink-300">Quitter</strong>.
      </p>
      <div className="mt-5 flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">Mettre à jour les modpacks automatiquement</div>
          <div className="mt-0.5 text-xs text-ink-400">
            Quand une nouvelle version d’un modpack installé est publiée, elle s’installe d’elle-même, même fenêtre
            fermée. Jamais pendant une partie lancée avec ce modpack : la mise à jour attend que le jeu soit fermé.
          </div>
        </div>
        <Toggle
          label="Mettre à jour les modpacks automatiquement"
          checked={settings.autoUpdatePacks}
          onChange={(value) => void updateSettings({ autoUpdatePacks: value })}
        />
      </div>
      <div className="mt-3 ml-4 border-l border-tint/10 pl-4">
        <CheckInterval
          label="Vérifier les modpacks publiés"
          minutes={settings.packCheckMinutes}
          onChange={(packCheckMinutes) => void updateSettings({ packCheckMinutes })}
        />
      </div>
      <div className="mt-5 flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">Mettre l’application à jour automatiquement</div>
          <div className="mt-0.5 text-xs text-ink-400">
            Une nouvelle version s’installe d’elle-même au lancement, ou pendant que l’application tourne en
            arrière-plan (et au réveil du PC). Fenêtre ouverte, elle attend que tu la refermes.
          </div>
        </div>
        <Toggle
          label="Mettre l’application à jour automatiquement"
          checked={settings.autoUpdate}
          onChange={(value) => void updateSettings({ autoUpdate: value })}
        />
      </div>
      <div className="mt-3 ml-4 border-l border-tint/10 pl-4">
        <CheckInterval
          label="Vérifier les nouvelles versions de l’application"
          minutes={settings.appCheckMinutes}
          onChange={(appCheckMinutes) => void updateSettings({ appCheckMinutes })}
        />
      </div>
    </Section>
  );

  const about = (
    <Section key="about" title="À propos">
      <p className="text-sm text-ink-200">
        {APP_NAME} v{appVersion}
        {releasedOn && <span className="text-ink-400"> · publiée le {formatDate(`${releasedOn}T12:00:00`)}</span>}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-ink-400">
        {update
          ? `La version ${update.version} est disponible : elle est proposée en haut de la fenêtre.`
          : settings.autoUpdate
            ? 'Une nouvelle version s’installe d’elle-même au lancement ou en arrière-plan, ou en un clic dès qu’elle est proposée en haut de la fenêtre.'
            : 'Une nouvelle version est proposée en haut de la fenêtre dès qu’elle sort, et s’installe en un clic.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={RefreshCw} disabled={checking} onClick={() => void checkAppUpdate()}>
          Rechercher une mise à jour
        </Button>
        <Button size="sm" variant="ghost" icon={Sparkles} onClick={() => openDocs(CHANGELOG_PAGE)}>
          Nouveautés
        </Button>
        <Button size="sm" variant="ghost" icon={BookOpen} onClick={() => openDocs(HOME)}>
          Documentation
        </Button>
        <Button size="sm" variant="ghost" icon={Bug} onClick={() => openReport(true)}>
          Signaler un problème
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={ExternalLink}
          onClick={() => void window.api.openExternal(APP_REPO_URL)}
        >
          Dépôt GitHub
        </Button>
      </div>
    </Section>
  );

  const workspace = (
    <Section key="workspace" title="Dossier des contenus">
      <WorkspaceFolderSetting />
    </Section>
  );
  const curseForgeAccount = (
    <Section key="curseforge-account" title="Compte CurseForge">
      <CurseForgeAccountSetting />
    </Section>
  );
  const modrinthAccount = (
    <Section key="modrinth-account" title="Compte Modrinth">
      <ModrinthAccountSetting />
    </Section>
  );
  const hangarAccount = (
    <Section key="hangar-account" title="Compte Hangar">
      <HangarAccountSetting />
    </Section>
  );
  const maintenance = (
    <Section key="maintenance" id={MAINTENANCE_SETTINGS_ID} title="Mises à jour automatiques">
      <MaintenanceSetting />
    </Section>
  );
  const claude = (
    <Section key="claude" title="Claude Code et terminal">
      <ClaudeCodeSetting />
    </Section>
  );

  // Une colonne sur une fenêtre étroite, deux sinon ; trois pour le publieur sur un grand écran. Les sections se
  // suivent de haut en bas, colonne après colonne, et le navigateur équilibre les colonnes (colonnes CSS) : la place
  // reste bien remplie quelle que soit la hauteur de chaque section (états, messages, style ouvert…).
  const sections = publisher
    ? [
        usage,
        languageSection,
        appearanceSection,
        startup,
        windowSection,
        shortcutSection,
        about,
        curseForgeSection,
        instances,
        workspace,
        maintenance,
        claude,
        curseForgeAccount,
        modrinthAccount,
        hangarAccount,
      ]
    : [
        usage,
        languageSection,
        appearanceSection,
        windowSection,
        curseForgeSection,
        instances,
        startup,
        shortcutSection,
        about,
      ];
  const threeColumns = publisher && wide;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="animate-fade-in absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
      {/* Seul le contenu défile : la barre de défilement reste sous le titre et au-dessus du bas de la fenêtre, loin
          des angles arrondis. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paramètres"
        className={`animate-rise relative flex max-h-[calc(100vh-3rem)] w-full flex-col overflow-hidden rounded-3xl bg-ink-850 pb-6 shadow-2xl ring-1 ring-tint/10 ${threeColumns ? 'max-w-[100rem]' : 'max-w-6xl'}`}
      >
        <div className="flex shrink-0 items-center justify-between px-8 pt-8 pb-6">
          <h2 className="font-display text-2xl font-bold tracking-tight">Paramètres</h2>
          <IconButton icon={X} label="Fermer" onClick={() => setOpen(false)} />
        </div>

        <div className="mr-1.5 min-h-0 overflow-y-auto pr-[1.625rem] pl-8">
          <div className={`gap-4 ${threeColumns ? 'columns-3' : 'lg:columns-2'}`}>{sections}</div>
        </div>
      </div>
    </div>
  );
}
