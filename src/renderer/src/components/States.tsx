import type { ReactNode } from 'react';
import { CloudUpload, LifeBuoy, RefreshCw, WifiOff } from 'lucide-react';
import { showDocs } from '../docs/store';
import { docAnchor } from '../docs/content';
import { useStore } from '../store';
import { Button } from './Button';
import { Logo } from './Logo';
import { t } from '../lib/i18n';

export function LoadingView() {
  return (
    <div aria-busy="true" aria-label={t('common.loading')}>
      <div className="skeleton mx-[clamp(1.5rem,2.5vw,4rem)] mt-6 h-[min(56vh,560px)] rounded-[calc(var(--radius-4xl)*0.875)]" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(clamp(300px,17vw,440px),100%),1fr))] gap-6 px-[clamp(1.5rem,2.5vw,4rem)] pt-10">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-2xl bg-ink-850 ring-1 ring-tint/[0.06]">
            <div className="skeleton aspect-[16/9]" />
            <div className="space-y-3 p-5">
              <div className="skeleton h-5 w-2/3 rounded-md" />
              <div className="skeleton h-4 w-1/2 rounded-md" />
              <div className="skeleton h-11 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CenteredMessage({ children }: { children: ReactNode }) {
  return (
    <div className="animate-rise flex min-h-[70vh] flex-col items-center justify-center px-8 text-center">
      {children}
    </div>
  );
}

export function EmptyView() {
  const refresh = useStore((s) => s.refresh);
  const refreshing = useStore((s) => s.refreshing);
  const publisher = useStore((s) => s.settings?.role === 'publisher');
  const openStudio = useStore((s) => s.openStudio);
  return (
    <CenteredMessage>
      <div className="relative">
        <div className="absolute inset-0 scale-150 rounded-full bg-grass-400/20 blur-3xl" />
        <Logo size={96} className="relative drop-shadow-2xl" />
      </div>
      <h2 className="mt-8 font-display text-3xl font-bold tracking-tight">{t('library.noModpacksYet')}</h2>
      <p className="mt-3 max-w-md text-ink-300">
        {publisher ? t('library.repositoryHasNoModpacks') : t('library.soonNewModpackPublished')}
      </p>
      <div className="mt-8 flex gap-3">
        {publisher && (
          <Button variant="primary" icon={CloudUpload} onClick={openStudio}>
            {t('common.openStudio')}
          </Button>
        )}
        <Button icon={RefreshCw} disabled={refreshing} onClick={() => void refresh(true)}>
          {t('common.refresh')}
        </Button>
      </div>
    </CenteredMessage>
  );
}

export function ErrorView({ message }: { message: string }) {
  const refresh = useStore((s) => s.refresh);
  const refreshing = useStore((s) => s.refreshing);
  return (
    <CenteredMessage>
      <div className="flex size-20 items-center justify-center rounded-3xl bg-amber-glow/10 text-amber-glow ring-1 ring-amber-glow/30">
        <WifiOff size={36} />
      </div>
      <h2 className="mt-8 font-display text-3xl font-bold tracking-tight">{t('library.couldNotLoadModpacks')}</h2>
      <p className="mt-3 max-w-md text-ink-300">{message}</p>
      <div className="mt-8 flex gap-3">
        <Button variant="primary" icon={RefreshCw} disabled={refreshing} onClick={() => void refresh(true)}>
          {t('common.retry')}
        </Button>
        <Button
          variant="ghost"
          icon={LifeBuoy}
          onClick={() => showDocs('troubleshooting', docAnchor('modpack-list', 'liste-des-modpacks'))}
        >
          {t('library.troubleshootingHelp')}
        </Button>
      </div>
    </CenteredMessage>
  );
}
