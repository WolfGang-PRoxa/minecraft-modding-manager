import { useEffect, useState, type ReactNode } from 'react';
import { Check, CircleCheck, CircleMinus, CircleX, Minus, Plus, RefreshCw, TriangleAlert, Upload } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PublishProgress, SyncAction, SyncActionKind } from '../../../shared/studio';
import { Button } from '../components/Button';
import { formatBytes, formatSpeed } from '../lib/format';
import { Modal, ProgressBar, Spinner } from './Modal';
import { useStudio } from './store';
import {
  publishToGitHub,
  stopGitHubPublication,
  TARGET_NAMES,
  usePublications,
  useRunningPublication,
} from './publications';
import { t } from '../lib/i18n';

export const KINDS: Record<SyncActionKind, { title: string; step: string; icon: LucideIcon; tone: string }> = {
  create: {
    get title() {
      return t('studio.publish.newVersions');
    },
    get step() {
      return t('studio.publish.newVersion');
    },
    icon: Plus,
    tone: 'bg-sky-400/15 text-sky-300',
  },
  update: {
    get title() {
      return t('studio.publish.updates');
    },
    get step() {
      return t('studio.publish.update');
    },
    icon: RefreshCw,
    tone: 'bg-amber-glow/15 text-amber-glow',
  },
  delete: {
    get title() {
      return t('studio.publish.deletions');
    },
    get step() {
      return t('studio.publication.deletion');
    },
    icon: Minus,
    tone: 'bg-red-500/15 text-red-300',
  },
};

function WarningBox({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-xl bg-amber-glow/10 px-4 py-3 text-sm text-ink-100 ring-1 ring-inset ring-amber-glow/25">
      <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber-glow" />
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function ActionRow({ action }: { action: SyncAction }) {
  const kind = KINDS[action.kind];
  return (
    <div className="flex gap-3 rounded-xl bg-tint/[0.03] px-4 py-3 ring-1 ring-inset ring-tint/[0.05]">
      <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg ${kind.tone}`}>
        <kind.icon size={14} strokeWidth={2.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink-100">{action.label}</p>
        {action.details.map((detail) => (
          <p key={detail} className="mt-0.5 text-sm text-ink-300">
            {detail}
          </p>
        ))}
        {action.warnings.map((warning) => (
          <p key={warning} className="mt-1.5 flex gap-1.5 text-xs leading-relaxed text-amber-glow/90">
            <TriangleAlert size={13} className="mt-px shrink-0" /> {warning}
          </p>
        ))}
      </div>
    </div>
  );
}

const STEP_ICONS = {
  pending: <span className="block size-2 rounded-full bg-ink-500" />,
  running: <Spinner size={16} className="text-grass-300" />,
  done: <Check size={16} strokeWidth={3} className="text-grass-400" />,
  error: <CircleX size={16} className="text-red-400" />,
  skipped: <CircleMinus size={16} className="text-ink-500" />,
};

export function ProgressView({ progress }: { progress: PublishProgress | null }) {
  if (!progress) {
    return (
      <div className="flex items-center gap-3 py-6 text-ink-300">
        <Spinner /> {t('studio.publication.lastCheckGithub')}
      </div>
    );
  }
  return (
    <div className="space-y-1">
      {progress.steps.map((step, i) => {
        const running = step.status === 'running';
        const current = running ? progress.current : null;
        return (
          <div
            key={step.tag}
            className={`rounded-xl px-4 py-3 ${running ? 'bg-tint/[0.05] ring-1 ring-inset ring-tint/[0.06]' : ''}`}
          >
            <div className="flex items-center gap-3">
              <span className="flex size-5 items-center justify-center">{STEP_ICONS[step.status]}</span>
              <span
                className={`flex-1 font-medium ${step.status === 'pending' || step.status === 'skipped' ? 'text-ink-400' : 'text-ink-100'}`}
              >
                {KINDS[step.kind].step} · {step.label}
              </span>
              <span className="text-xs text-ink-500">
                {i + 1}/{progress.steps.length}
              </span>
            </div>
            {current && (
              <div className="mt-3 pl-8">
                <div className="mb-1.5 flex justify-between text-xs text-ink-300 tabular-nums">
                  <span>{current.text}</span>
                  {current.total > 0 && (
                    <span>
                      {formatBytes(current.done)} / {formatBytes(current.total)} {formatSpeed(current.bytesPerSecond)}
                    </span>
                  )}
                </div>
                {current.total > 0 && <ProgressBar ratio={current.done / current.total} />}
              </div>
            )}
            {step.error && <p className="mt-2 pl-8 text-sm text-red-300 select-text">{step.error}</p>}
          </div>
        );
      })}
    </div>
  );
}

/** Suivi de la publication sur GitHub, en cours ou terminée ; la fermer ne l'arrête pas. */
export function PublishFollowDialog() {
  const github = usePublications((s) => s.github);
  const following = usePublications((s) => s.following);
  const follow = usePublications((s) => s.follow);
  const running = usePublications((s) => s.running.find((p) => p.target === 'github') ?? null);
  if (!following || !github) return null;
  const { result } = github;
  const hide = () => follow(false);

  return (
    <Modal
      title={
        running
          ? t('studio.publish.publishingProgress')
          : result?.ok
            ? t('studio.publish.publishingFinished')
            : t('studio.publish.publishingInterrupted')
      }
      subtitle={running ? t('studio.publish.carriesBackgroundIfWindow') : undefined}
      onClose={hide}
      footer={
        running ? (
          <>
            <p className="flex-1 text-xs text-ink-400">{t('studio.publish.stoppingLeavesGithubConsistent')}</p>
            <Button variant="danger" disabled={running.stopping} onClick={stopGitHubPublication}>
              {running.stopping ? t('studio.publication.stopping') : t('studio.publication.stop')}
            </Button>
            <Button variant="primary" onClick={hide}>
              {t('studio.publish.hide')}
            </Button>
          </>
        ) : (
          <>
            <div className="flex-1" />
            <Button variant="primary" onClick={hide}>
              {t('common.close')}
            </Button>
          </>
        )
      }
    >
      {result && (
        <div
          className={`mb-5 flex items-start gap-3 rounded-2xl px-5 py-4 ring-1 ring-inset ${
            result.ok ? 'bg-grass-400/10 ring-grass-400/30' : 'bg-red-500/10 ring-red-400/25'
          }`}
        >
          {result.ok ? (
            <CircleCheck size={22} className="mt-0.5 shrink-0 text-grass-400" />
          ) : (
            <CircleX size={22} className="mt-0.5 shrink-0 text-red-400" />
          )}
          <div>
            <p className="font-semibold text-ink-100">
              {result.ok
                ? t('studio.publish.githubNowMatchesFolder')
                : result.cancelled
                  ? t('studio.publish.publishingStopped')
                  : t('studio.publish.publishingStoppedError')}
            </p>
            <p className="mt-0.5 text-sm text-ink-300 select-text">
              {result.ok
                ? t('studio.publication.changesApplied', { count: result.done })
                : t('studio.publish.whatWasDoneKept', { value: result.cancelled ? '' : `${result.error} ` })}
            </p>
          </div>
        </div>
      )}
      <ProgressView progress={github.progress} />
    </Modal>
  );
}

export function PublishDialog() {
  const plan = useStudio((s) => s.overview?.plan ?? null);
  const github = useStudio((s) => s.overview?.github);
  const refresh = useStudio((s) => s.refresh);
  const close = useStudio((s) => s.closeDialog);
  const busy = useRunningPublication();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // L'aperçu repart d'un état de GitHub tout frais.
    void refresh({ remote: true }).then(() => setChecking(false));
  }, [refresh]);

  function start() {
    if (!plan) return;
    // La fenêtre se ferme : la publication continue en arrière-plan, suivie dans l'encart des publications.
    close();
    void publishToGitHub(plan.fingerprint, plan.actions.length);
  }

  if (checking) {
    return (
      <Modal title={t('studio.publish.publishGithub')} onClose={close}>
        <div className="flex items-center gap-3 py-8 text-ink-300">
          <Spinner size={20} /> {t('studio.publish.comparingFolderGithub')}
        </div>
      </Modal>
    );
  }

  if (!plan) {
    return (
      <Modal title={t('studio.publish.publishGithub')} onClose={close}>
        <div className="flex items-start gap-3 rounded-2xl bg-red-500/10 px-5 py-4 ring-1 ring-inset ring-red-400/25">
          <CircleX size={22} className="mt-0.5 shrink-0 text-red-400" />
          <div>
            <p className="font-semibold text-ink-100">{t('studio.publish.githubCannotReached')}</p>
            <p className="mt-0.5 text-sm text-ink-300">
              {github?.state === 'no-token'
                ? t('studio.publish.noGithubTokenSign')
                : (github?.error ?? t('studio.publish.tryAgainMoment'))}
            </p>
          </div>
        </div>
      </Modal>
    );
  }

  const groups = (['create', 'update', 'delete'] as const)
    .map((kind) => ({ kind, actions: plan.actions.filter((a) => a.kind === kind) }))
    .filter((g) => g.actions.length > 0);
  const deletions = plan.actions.filter((a) => a.kind === 'delete').length;

  return (
    <Modal
      title={t('studio.publish.publishGithub')}
      subtitle={github ? t('studio.publish.repository', { repo: github.repo }) : undefined}
      onClose={close}
      width="max-w-3xl"
      footer={
        plan.actions.length === 0 ? (
          <>
            <div className="flex-1" />
            <Button variant="primary" onClick={close}>
              {t('common.close')}
            </Button>
          </>
        ) : (
          <>
            <p className={`flex-1 text-sm ${busy ? 'text-amber-glow' : 'text-ink-400'}`}>
              {busy
                ? t('studio.publish.uploadProgressPublishOnce', { value: TARGET_NAMES[busy.target] })
                : plan.uploadBytes > 0
                  ? t('studio.publish.send', { uploadBytes: formatBytes(plan.uploadBytes) })
                  : t('studio.publish.nothingSend')}
            </p>
            <Button variant="ghost" onClick={close}>
              {t('common.cancel')}
            </Button>
            <Button variant={deletions ? 'danger' : 'primary'} icon={Upload} disabled={!!busy} onClick={start}>
              {t('studio.publish.publishChanges', { count: plan.actions.length })}
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4">
        {plan.pendingZips > 0 && (
          <WarningBox>{t('studio.publish.pendingZips', { count: plan.pendingZips })}</WarningBox>
        )}
        {plan.warnings.length > 0 && (
          <WarningBox>
            {plan.warnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </WarningBox>
        )}

        {plan.actions.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl bg-grass-400/10 px-5 py-4 ring-1 ring-inset ring-grass-400/30">
            <CircleCheck size={22} className="shrink-0 text-grass-400" />
            <p className="font-medium text-ink-100">{t('studio.publish.githubAlreadyUpDate')}</p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.kind}>
              <h3 className="mb-2 text-xs font-semibold tracking-widest text-ink-400 uppercase">
                {KINDS[group.kind].title} · {group.actions.length}
              </h3>
              <div className="space-y-2">
                {group.actions.map((action) => (
                  <ActionRow key={action.tag} action={action} />
                ))}
              </div>
            </section>
          ))
        )}

        {deletions > 0 && (
          <p className="text-sm text-red-300">
            {deletions > 1
              ? t('studio.publish.theseReleasesWillPermanently', { deletions })
              : t('studio.publish.releaseWillPermanentlyDeleted')}
          </p>
        )}
      </div>
    </Modal>
  );
}
