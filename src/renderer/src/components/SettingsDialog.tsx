import { useEffect, type ReactNode } from 'react';
import {
  BookOpen,
  Bug,
  ExternalLink,
  FileText,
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
import { CHANGELOG_PAGE, docsContent, HOME } from '../docs/content';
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
import { errorMessage } from '../studio/store';
import { PlayerUsageSection } from './Usage';
import { AppearanceSection } from './Appearance';
import { WindowPlacementSection } from './WindowPlacement';
import { APP_NAME } from '../../../shared/config';

const SOURCE_LABELS = {
  get settings() {
    return t('settings.chosenManually');
  },
  get curseforge() {
    return t('settings.detectedAutomaticallyCurseforge');
  },
  get default() {
    return t('settings.curseforgeSDefaultLocation');
  },
};

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      data-layout-card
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
  const support = useStore((s) => s.support);
  const setSupportHidden = useStore((s) => s.setSupportHidden);
  const releasedOn = findRelease(docsContent().changelog, appVersion)?.date ?? null;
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
          className="w-36 shrink-0"
          label={t('settings.language.label')}
          value={settings.language ?? language()}
          options={LANGUAGES.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(value) => void updateSettings({ language: value })}
        />
      </div>
    </Section>
  );

  // Réservé au propriétaire des applications (compte GitHub reconnu) : absent pour tout autre utilisateur.
  const supportSection = support?.canHide ? (
    <Section key="support" title={t('settings.support')}>
      <div className="flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">{t('settings.support.hide')}</div>
          <div className="mt-0.5 text-xs text-ink-400">{t('settings.support.hide.hint')}</div>
        </div>
        <Toggle
          label={t('settings.support.hide')}
          checked={support.hidden}
          onChange={(value) => void setSupportHidden(value)}
        />
      </div>
    </Section>
  ) : null;

  const usage = (
    <Section key="usage" title={t('settings.usage')}>
      <PlayerUsageSection />
    </Section>
  );

  const appearanceSection = (
    <Section key="appearance" title={t('settings.appearance')}>
      <AppearanceSection />
    </Section>
  );

  const curseForgeSection = (
    <Section key="curseforge" title="CurseForge">
      {curseForge?.installed ? (
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-ink-200">
              {t('settings.curseforgeInstalled')}
              {curseForge.flavor === 'overwolf' ? t('settings.overwolfVersion') : t('settings.standaloneApplication')}.
            </p>
            <p className="mt-0.5 text-xs text-ink-400">{t('settings.modpackInstalledWhileCurseforge')}</p>
          </div>
          <Button size="sm" icon={RotateCcw} onClick={() => void restartCurseForge()}>
            {t('settings.restartCurseforge')}
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 rounded-xl bg-amber-glow/10 p-4 ring-1 ring-inset ring-amber-glow/30">
          <p className="text-sm text-ink-100">{t('settings.curseforgeWasNotFound')}</p>
          <Button
            size="sm"
            variant="primary"
            icon={ExternalLink}
            onClick={() => void window.api.openExternal(CURSEFORGE_DOWNLOAD_URL)}
          >
            {t('common.download')}
          </Button>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">{t('settings.openCurseforgeAfterInstallation')}</div>
          <div className="mt-0.5 text-xs text-ink-400">{t('settings.modpackShowsUpThere')}</div>
        </div>
        <Toggle
          label={t('settings.openCurseforgeAfterInstallation')}
          checked={settings.openCurseForgeAfterInstall}
          onChange={(value) => void updateSettings({ openCurseForgeAfterInstall: value })}
        />
      </div>
    </Section>
  );

  const instances = (
    <Section key="instances" title={t('settings.instancesFolder')}>
      {curseForge && (
        <>
          <div className="rounded-xl bg-ink-950/60 px-4 py-3 font-mono text-[13px] break-all text-ink-100 ring-1 ring-inset ring-tint/[0.06] select-text">
            {curseForge.instancesDir}
          </div>
          <p className="mt-2 text-xs text-ink-400">
            {SOURCE_LABELS[curseForge.instancesDirSource]}
            {!curseForge.instancesDirExists && t('settings.folderWillCreatedFirst')}
          </p>
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={FolderCog} onClick={() => void pickInstancesDir()}>
          {t('settings.change')}
        </Button>
        {curseForge?.instancesDirExists && (
          <Button
            size="sm"
            variant="ghost"
            icon={FolderOpen}
            onClick={() => void window.api.openPath(curseForge.instancesDir)}
          >
            {t('common.open')}
          </Button>
        )}
        {settings.instancesDir && (
          <Button
            size="sm"
            variant="ghost"
            icon={RotateCcw}
            onClick={() => void updateSettings({ instancesDir: null })}
          >
            {t('settings.automaticDetection')}
          </Button>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('settings.onlyChangeIfChanged')}</p>
    </Section>
  );

  const shortcutSection = (
    <Section key="shortcut" title={t('settings.shortcut')}>
      <p className="text-sm text-ink-200">
        {shortcut?.onDesktop ? t('settings.hasShortcutDesktop', { APP_NAME }) : t('settings.noShortcutDesktopYet')}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={Monitor} onClick={() => void createShortcut('desktop')}>
          {shortcut?.onDesktop ? t('settings.recreateDesktop') : t('settings.addDesktop')}
        </Button>
        <Button size="sm" variant="ghost" icon={FolderOpen} onClick={() => void createShortcut('choose')}>
          {t('settings.otherLocation')}
        </Button>
      </div>
    </Section>
  );

  const windowSection = (
    <Section key="window" title={t('settings.windowOpening')}>
      <WindowPlacementSection />
    </Section>
  );

  const startup = (
    <Section key="startup" title={t('settings.startupUpdates')}>
      <div className="flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">{t('settings.launchWindows')}</div>
          <div className="mt-0.5 text-xs text-ink-400">{t('settings.whenPcStartsApplication')}</div>
        </div>
        <Toggle
          label={t('settings.launchWindows')}
          checked={settings.launchAtStartup}
          onChange={(value) => void updateSettings({ launchAtStartup: value })}
        />
      </div>
      <div
        className={`mt-4 ml-4 flex items-center justify-between gap-6 border-l border-tint/10 pl-4 ${settings.launchAtStartup ? '' : 'opacity-50'}`}
      >
        <div>
          <div className="text-sm font-medium text-ink-100">{t('settings.openWindowStartup')}</div>
          <div className="mt-0.5 text-xs text-ink-400">{t('settings.minimisedTaskbarOtherwiseApplication')}</div>
        </div>
        <Toggle
          size="sm"
          label={t('settings.openWindowStartup')}
          disabled={!settings.launchAtStartup}
          checked={settings.launchMode === 'window'}
          onChange={(value) => void updateSettings({ launchMode: value ? 'window' : 'background' })}
        />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-ink-400">
        {t('settings.closingWindowLeavesApplication')}{' '}
        <strong className="font-semibold text-ink-300">{t('settings.quit')}</strong>.
      </p>
      <div className="mt-5 flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">{t('settings.updateModpacksAutomatically')}</div>
          <div className="mt-0.5 text-xs text-ink-400">{t('settings.whenNewVersionInstalled')}</div>
        </div>
        <Toggle
          label={t('settings.updateModpacksAutomatically')}
          checked={settings.autoUpdatePacks}
          onChange={(value) => void updateSettings({ autoUpdatePacks: value })}
        />
      </div>
      <div className="mt-3 ml-4 border-l border-tint/10 pl-4">
        <CheckInterval
          label={t('settings.checkPublishedModpacks')}
          minutes={settings.packCheckMinutes}
          onChange={(packCheckMinutes) => void updateSettings({ packCheckMinutes })}
        />
      </div>
      <div className="mt-5 flex items-center justify-between gap-6">
        <div>
          <div className="text-sm font-medium text-ink-100">{t('settings.updateApplicationAutomatically')}</div>
          <div className="mt-0.5 text-xs text-ink-400">{t('settings.newVersionInstallsItself2')}</div>
        </div>
        <Toggle
          label={t('settings.updateApplicationAutomatically')}
          checked={settings.autoUpdate}
          onChange={(value) => void updateSettings({ autoUpdate: value })}
        />
      </div>
      <div className="mt-3 ml-4 border-l border-tint/10 pl-4">
        <CheckInterval
          label={t('settings.checkNewVersionsApplication')}
          minutes={settings.appCheckMinutes}
          onChange={(appCheckMinutes) => void updateSettings({ appCheckMinutes })}
        />
      </div>
    </Section>
  );

  const about = (
    <Section key="about" title={t('settings.about')}>
      <p className="text-sm text-ink-200">
        {APP_NAME} v{appVersion}
        {releasedOn && (
          <span className="text-ink-400">
            {' '}
            {t('settings.released', { date: formatDate(`${releasedOn}T12:00:00`) })}
          </span>
        )}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-ink-400">
        {update
          ? t('settings.versionAvailableOfferedTop', { version: update.version })
          : settings.autoUpdate
            ? t('settings.newVersionInstallsItself')
            : t('settings.newVersionOfferedTop')}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={RefreshCw} disabled={checking} onClick={() => void checkAppUpdate()}>
          {t('settings.checkUpdates')}
        </Button>
        <Button size="sm" variant="ghost" icon={Sparkles} onClick={() => openDocs(CHANGELOG_PAGE)}>
          {t('common.whatsNew')}
        </Button>
        <Button size="sm" variant="ghost" icon={BookOpen} onClick={() => openDocs(HOME)}>
          {t('settings.documentation')}
        </Button>
        <Button size="sm" variant="ghost" icon={Bug} onClick={() => openReport(true)}>
          {t('common.reportProblem')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={FileText}
          onClick={() =>
            void window.api
              .openLog()
              .catch((err: unknown) =>
                useStore
                  .getState()
                  .pushToast({ kind: 'error', title: t('report.openLog'), message: errorMessage(err) }),
              )
          }
        >
          {t('report.openLog')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={ExternalLink}
          onClick={() => void window.api.openExternal(APP_REPO_URL)}
        >
          {t('settings.githubRepository')}
        </Button>
      </div>
    </Section>
  );

  const workspace = (
    <Section key="workspace" title={t('settings.contentFolder')}>
      <WorkspaceFolderSetting />
    </Section>
  );
  const curseForgeAccount = (
    <Section key="curseforge-account" title={t('settings.curseforgeAccount')}>
      <CurseForgeAccountSetting />
    </Section>
  );
  const modrinthAccount = (
    <Section key="modrinth-account" title={t('settings.modrinthAccount')}>
      <ModrinthAccountSetting />
    </Section>
  );
  const hangarAccount = (
    <Section key="hangar-account" title={t('settings.hangarAccount')}>
      <HangarAccountSetting />
    </Section>
  );
  const maintenance = (
    <Section key="maintenance" id={MAINTENANCE_SETTINGS_ID} title={t('settings.automaticUpdates')}>
      <MaintenanceSetting />
    </Section>
  );
  const claude = (
    <Section key="claude" title={t('settings.claudeCodeTerminal')}>
      <ClaudeCodeSetting />
    </Section>
  );

  // Colonnes CSS fluides : autant de colonnes que la largeur en permet (deux sur une petite fenêtre, quatre sur un écran
  // 1440p), chacune d'une largeur qui suit celle de la fenêtre, sans palier. Les sections se suivent de haut en bas,
  // colonne après colonne, et le navigateur équilibre les colonnes : la place reste bien remplie quelle que soit la
  // hauteur de chaque section (états, messages, style ouvert…).
  const sections = publisher
    ? [
        usage,
        languageSection,
        appearanceSection,
        startup,
        windowSection,
        shortcutSection,
        about,
        supportSection,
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
        supportSection,
      ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-[clamp(1rem,2.5vw,3rem)]">
      <div className="animate-fade-in absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
      {/* Seul le contenu défile : la barre de défilement reste sous le titre et au-dessus du bas de la fenêtre, loin
          des angles arrondis. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('common.settings')}
        data-layout="settings"
        className="animate-rise relative flex max-h-[calc(100vh-clamp(2rem,5vw,6rem))] w-full flex-col overflow-hidden rounded-3xl bg-ink-850 pb-6 shadow-2xl ring-1 ring-tint/10"
      >
        <div className="flex shrink-0 items-center justify-between px-8 pt-8 pb-6">
          <h2 className="font-display text-2xl font-bold tracking-tight">{t('common.settings')}</h2>
          <IconButton icon={X} label={t('common.close')} onClick={() => setOpen(false)} />
        </div>

        <div className="mr-1.5 min-h-0 overflow-y-auto pr-[1.625rem] pl-8">
          <div className="settings-columns">{sections}</div>
        </div>
      </div>
    </div>
  );
}
