import { useEffect } from 'react';
import { CurseForgeMissingBanner, OfflineBanner, ShortcutBanner } from './components/Banners';
import { ContentSections } from './components/ContentLibrary';
import { DetailsPanel } from './components/DetailsPanel';
import { Hero } from './components/Hero';
import { ModpackCard } from './components/ModpackCard';
import { ReportDialog } from './components/ReportDialog';
import { SettingsDialog } from './components/SettingsDialog';
import { EmptyView, ErrorView, LoadingView } from './components/States';
import { TitleBar } from './components/TitleBar';
import { Toasts } from './components/Toasts';
import { UpdateBar } from './components/UpdateBar';
import { SetupView } from './components/Usage';
import { t, useLanguage } from './lib/i18n';
import { DocsCenter } from './docs/DocsCenter';
import { useDocs } from './docs/store';
import { PublicationsTray } from './studio/PublicationsTray';
import { PublishFollowDialog } from './studio/PublishDialog';
import { StudioView } from './studio/StudioView';
import { useStore } from './store';
import { applyAppearance, useSystemDark } from './lib/appearance';
import { stepScale } from '../../shared/appearance';

function Library() {
  const catalog = useStore((s) => s.catalog);
  const loading = useStore((s) => s.loading);

  if (loading && !catalog) return <LoadingView />;
  if (!catalog) return <ErrorView message={t('library.tryAgainMoment')} />;
  if (catalog.modpacks.length === 0 && catalog.contents.length === 0) {
    return catalog.error ? <ErrorView message={catalog.error} /> : <EmptyView />;
  }
  if (catalog.modpacks.length === 0) {
    return (
      <div className="pt-8">
        <ContentSections />
      </div>
    );
  }

  const [featured, ...others] = catalog.modpacks;
  return (
    <>
      <Hero modpack={featured} />
      {others.length > 0 && (
        <section data-layout="library" className="px-[clamp(1.5rem,2.5vw,4rem)] pt-12 pb-16">
          <div className="mb-6 flex items-baseline gap-3">
            <h2 className="font-display text-2xl font-bold tracking-tight">{t('library.otherModpacks')}</h2>
            <span className="text-sm text-ink-400">{others.length}</span>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(clamp(300px,17vw,440px),100%),1fr))] gap-6">
            {others.map((modpack, index) => (
              <ModpackCard key={modpack.id} modpack={modpack} index={index} />
            ))}
          </div>
        </section>
      )}
      {others.length === 0 && <div className="h-16" />}
      <ContentSections />
    </>
  );
}

export function App() {
  const init = useStore((s) => s.init);
  const refreshLocal = useStore((s) => s.refreshLocal);
  // Premier lancement : la langue ou le rôle ne sont pas encore choisis.
  const needsSetup = useStore((s) => s.settings !== null && (s.settings.language === null || s.settings.role === null));
  // Un changement de langue ré-affiche toute la fenêtre.
  useLanguage();
  const studio = useStore((s) => s.view === 'studio' && s.settings?.role === 'publisher');
  const appearance = useStore((s) => s.settings?.appearance);
  const systemDark = useSystemDark();

  useEffect(() => {
    if (appearance) applyAppearance(appearance, systemDark);
  }, [appearance, systemDark]);

  useEffect(() => {
    void init();
    // Si l'utilisateur supprime un profil dans CurseForge, on le voit au retour sur la fenêtre.
    // Les releases, elles, sont relues régulièrement par l'application (Paramètres → Démarrage et mises à jour).
    const onFocus = () => void refreshLocal();
    window.addEventListener('focus', onFocus);
    // Raccourcis de toute la fenêtre. F1 ouvre ou ferme l'aide, sauf derrière une fenêtre de dialogue, qui garde la main.
    const onKey = (e: KeyboardEvent) => {
      // Ctrl + / Ctrl - / Ctrl 0 : taille de l'interface, partout.
      if (e.ctrlKey && !e.altKey && ['+', '=', '-', '0'].includes(e.key)) {
        const { settings, updateAppearance } = useStore.getState();
        if (!settings) return;
        e.preventDefault();
        const scale = e.key === '0' ? 1 : stepScale(settings.appearance.scale, e.key === '-' ? -1 : 1);
        if (scale !== settings.appearance.scale) void updateAppearance({ scale });
        return;
      }
      // Ctrl W : ferme la fenêtre, comme sa croix (l'application reste en arrière-plan).
      if (e.ctrlKey && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        window.api.closeWindow();
        return;
      }
      // Ctrl , : ouvre ou ferme les paramètres, sauf derrière une autre fenêtre de dialogue.
      if (e.ctrlKey && !e.altKey && e.key === ',') {
        const { settings, settingsOpen, setSettingsOpen } = useStore.getState();
        const dialogs = document.querySelectorAll('[aria-modal="true"]').length;
        if (!settings || dialogs > (settingsOpen ? 1 : 0)) return;
        e.preventDefault();
        setSettingsOpen(!settingsOpen);
        return;
      }
      if (e.key !== 'F1' || document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      useDocs.getState().toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('keydown', onKey);
    };
  }, [init, refreshLocal]);

  return (
    <div className="relative flex h-full flex-col">
      <div className="pointer-events-none fixed inset-0">
        <div className="pixel-grid absolute inset-0" />
        <div className="absolute -top-40 -left-40 size-[640px] rounded-full bg-grass-500/[0.07] blur-[120px]" />
        <div className="absolute -right-40 -bottom-60 size-[720px] rounded-full bg-sky-500/[0.05] blur-[140px]" />
      </div>

      <TitleBar />
      <UpdateBar />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <main className="relative h-full overflow-y-auto">
          {needsSetup ? (
            <SetupView />
          ) : studio ? (
            <StudioView />
          ) : (
            <>
              <CurseForgeMissingBanner />
              <OfflineBanner />
              <ShortcutBanner />
              <Library />
            </>
          )}
        </main>
        <DetailsPanel />
        <DocsCenter />
      </div>

      <SettingsDialog />
      <ReportDialog />
      <PublishFollowDialog />
      <Toasts>
        <PublicationsTray />
      </Toasts>
    </div>
  );
}
