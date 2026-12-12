import {
  AlarmClock,
  Bot,
  CircleCheck,
  CircleX,
  FolderCog,
  FolderOpen,
  KeyRound,
  Plug,
  RotateCcw,
  TerminalSquare,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { MaintenanceTask } from '../../../shared/studio';
import { formatRunTime, needsTask } from '../../../shared/updateSchedule';
import type {
  ClaudeCodeStatus,
  CurseForgeAuthStatus,
  CurseForgeSecretKind,
  CurseForgeSecretStatus,
  HangarAuthStatus,
  ModrinthAuthStatus,
} from '../../../shared/types';
import { Button } from '../components/Button';
import { Toggle } from '../components/Toggle';
import { formatDate, formatTime as formatClock } from '../lib/format';
import { useStore } from '../store';
import { useMaintenance } from './maintenanceStore';
import { openPath, refreshStudioIfOpen } from './store';
import { t } from '../lib/i18n';

/** Réglage « Dossier des contenus » (publieurs), dans les paramètres de l'application. */
export function WorkspaceFolderSetting() {
  const workspaceDir = useStore((s) => s.settings?.workspaceDir ?? null);
  const refreshLocal = useStore((s) => s.refreshLocal);

  async function change() {
    if (!(await window.studio.pickWorkspaceDir())) return;
    await refreshLocal();
    refreshStudioIfOpen({ remote: true });
  }

  return (
    <>
      <div className="rounded-xl bg-ink-950/60 px-4 py-3 font-mono text-[13px] break-all text-ink-100 ring-1 ring-inset ring-tint/[0.06] select-text">
        {workspaceDir ?? t('studio.settings.notChosenYetStudio')}
      </div>
      <p className="mt-2 text-xs text-ink-400">{t('studio.settings.oneSubfolderPerItem')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={FolderCog} onClick={() => void change()}>
          {t('studio.settings.change')}
        </Button>
        {workspaceDir && (
          <Button size="sm" variant="ghost" icon={FolderOpen} onClick={() => openPath(workspaceDir)}>
            {t('common.open')}
          </Button>
        )}
      </div>
    </>
  );
}

/** Connexion à Claude Code et commandes du terminal (publieurs), dans les paramètres de l'application. */
export function ClaudeCodeSetting() {
  const pushToast = useStore((s) => s.pushToast);
  const [status, setStatus] = useState<ClaudeCodeStatus | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void window.api.getClaudeCodeStatus().then(setStatus);
  }, []);

  async function connect() {
    setBusy(true);
    try {
      const result = await window.api.connectClaudeCode();
      if (result.ok)
        pushToast({
          kind: 'success',
          title: t('studio.settings.connectedClaudeCode'),
          message: t('studio.settings.openNewClaudeCode'),
        });
      else pushToast({ kind: 'error', title: t('studio.settings.couldNotConnectClaude'), message: result.error });
      setStatus(await window.api.getClaudeCodeStatus());
    } finally {
      setBusy(false);
    }
  }

  const code = 'rounded bg-ink-750 px-1.5 py-0.5 text-[12px] select-text';
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-3">
          <Bot size={18} className="mt-0.5 shrink-0 text-ink-400" />
          <div>
            <p className="text-sm text-ink-200">
              {!status
                ? t('studio.settings.lookingClaudeCode')
                : !status.installed
                  ? t('studio.settings.claudeCodeNotInstalled')
                  : status.connected
                    ? t('studio.settings.claudeCodeCanManage')
                    : t('studio.settings.claudeCodeInstalledBut')}
            </p>
            <p className="mt-0.5 text-xs text-ink-400">{t('studio.settings.usesSameOperationsStudio')}</p>
          </div>
        </div>
        {status?.installed && (
          <Button size="sm" icon={status.connected ? RotateCcw : Plug} disabled={busy} onClick={() => void connect()}>
            {status.connected ? t('studio.settings.reconnect') : t('studio.settings.connect')}
          </Button>
        )}
      </div>
      {status && !status.installed && (
        <p className="mt-3 text-xs leading-relaxed text-ink-400">
          {t('studio.settings.onceClaudeCodeInstalled')}{' '}
          <code className={`${code} break-all`}>{status.manualCommand}</code>
        </p>
      )}
      <div className="mt-5 flex gap-3 text-sm text-ink-300">
        <TerminalSquare size={18} className="mt-0.5 shrink-0 text-ink-400" />
        <p>
          {t('studio.settings.sameOperationsExistTerminal')} <code className={code}>mpm.cmd</code>
          {t('studio.settings.nextApplicationSExecutable')}
          <code className={code}>npm run mpm</code> {t('studio.settings.repositoryWithoutArgumentsLists')}
        </p>
      </div>
    </>
  );
}

const SECRET_INFO: Record<CurseForgeSecretKind, { label: string; hint: string; url: string; site: string }> = {
  apiKey: {
    get label() {
      return t('studio.settings.curseforgeApiKey');
    },
    get hint() {
      return t('studio.settings.lookUpdatesModsTexture');
    },
    url: 'https://console.curseforge.com/',
    site: 'console.curseforge.com',
  },
  uploadToken: {
    get label() {
      return t('studio.settings.authorToken');
    },
    get hint() {
      return t('studio.settings.putModpacksOnlineCurseforge');
    },
    url: 'https://authors.curseforge.com/account/api-tokens',
    site: 'authors.curseforge.com',
  },
};

function SecretRow({
  kind,
  status,
  onChange,
}: {
  kind: CurseForgeSecretKind;
  status: CurseForgeSecretStatus | null;
  onChange: () => void;
}) {
  const pushToast = useStore((s) => s.pushToast);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const info = SECRET_INFO[kind];

  async function save(next: string | null) {
    setBusy(true);
    try {
      const result = await window.api.saveCurseForgeSecret(kind, next);
      if (result.ok) {
        pushToast({
          kind: 'success',
          title: t(next === null ? `studio.secret.${kind}.removed` : `studio.secret.${kind}.saved`),
        });
        setValue('');
      } else {
        pushToast({ kind: 'error', title: t('studio.settings.couldNotSave'), message: result.error });
      }
    } finally {
      setBusy(false);
      onChange();
    }
  }

  const state = !status
    ? t('studio.settings.checking')
    : !status.source
      ? t(`studio.secret.${kind}.missing`)
      : status.valid
        ? t(
            `studio.secret.${kind}.${status.source === 'saved' ? 'accepted' : status.source === 'env' ? 'acceptedEnv' : 'acceptedDotenv'}`,
          )
        : status.valid === false
          ? t(`studio.secret.${kind}.rejected`)
          : (status.error ?? t(`studio.secret.${kind}.unchecked`));

  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-100">{info.label}</p>
          <p className="mt-0.5 text-xs text-ink-400">
            {t('studio.settings.create', { hint: info.hint })}{' '}
            <button
              type="button"
              className="font-semibold text-grass-300 hover:text-grass-400"
              onClick={() => void window.api.openExternal(info.url)}
            >
              {info.site}
            </button>
            .
          </p>
        </div>
        <span
          className={`flex shrink-0 items-center gap-1.5 text-xs ${status?.valid ? 'text-grass-400' : status?.valid === false ? 'text-red-300' : 'text-ink-400'}`}
        >
          {status?.valid ? <CircleCheck size={14} /> : status?.valid === false ? <CircleX size={14} /> : null}
          {state}
        </span>
      </div>
      <div className="mt-2.5 flex gap-2">
        <input
          type="password"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={status?.source === 'saved' ? t('studio.settings.pasteReplace') : t('studio.settings.pasteHere')}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-lg bg-ink-950/60 px-3 py-1.5 font-mono text-sm text-ink-100 ring-1 ring-tint/10 outline-none placeholder:font-sans placeholder:text-ink-500 focus:ring-grass-400/50"
        />
        <Button size="sm" icon={KeyRound} disabled={busy || !value.trim()} onClick={() => void save(value)}>
          {t('studio.settings.checkSave')}
        </Button>
        {status?.source === 'saved' && (
          <Button size="sm" variant="ghost" icon={Trash2} disabled={busy} onClick={() => void save(null)}>
            {t('studio.settings.remove')}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Clé de l'API et jeton d'auteur CurseForge (publieurs), chiffrés pour la session Windows. */
export function CurseForgeAccountSetting() {
  const [status, setStatus] = useState<CurseForgeAuthStatus | null>(null);
  const load = useCallback(() => void window.api.getCurseForgeAuth().then(setStatus), []);
  useEffect(load, [load]);
  return (
    <>
      <div className="divide-y divide-tint/[0.05]">
        <SecretRow kind="apiKey" status={status?.apiKey ?? null} onChange={load} />
        <SecretRow kind="uploadToken" status={status?.uploadToken ?? null} onChange={load} />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('studio.settings.checkedCurseforgeBeforeBeing')}</p>
    </>
  );
}

/** Paramètres → Compte Modrinth (publieurs) : le jeton d'accès personnel qui met les mods en ligne sur Modrinth. */
export function ModrinthAccountSetting() {
  const pushToast = useStore((s) => s.pushToast);
  const [status, setStatus] = useState<ModrinthAuthStatus | null>(null);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => void window.api.getModrinthAuth().then(setStatus), []);
  useEffect(load, [load]);

  async function save(next: string | null) {
    setBusy(true);
    try {
      const result = await window.api.saveModrinthToken(next);
      if (result.ok) {
        pushToast({
          kind: 'success',
          title: next === null ? t('studio.settings.modrinthTokenRemoved') : t('studio.settings.modrinthTokenSaved'),
        });
        setValue('');
      } else {
        pushToast({ kind: 'error', title: t('studio.settings.couldNotSave'), message: result.error });
      }
    } finally {
      setBusy(false);
      load();
    }
  }

  const state = !status
    ? t('studio.settings.checking')
    : !status.source
      ? t('studio.settings.missing2')
      : status.valid
        ? t('studio.settings.account', {
            value:
              status.source === 'saved'
                ? t('studio.settings.saved2')
                : status.source === 'env'
                  ? t('studio.settings.foundEnvironmentVariable2')
                  : t('studio.settings.foundEnvFile2'),
            value2: status.username ?? '?',
          })
        : status.valid === false
          ? t('studio.settings.rejectedModrinthReplace')
          : (status.error ?? t('studio.settings.notChecked'));

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-100">{t('studio.settings.personalAccessToken')}</p>
          <p className="mt-0.5 text-xs text-ink-400">
            {t('studio.settings.putModsOnlineTheir')}{' '}
            <button
              type="button"
              className="font-semibold text-grass-300 hover:text-grass-400"
              onClick={() => void window.api.openExternal('https://modrinth.com/settings/pats')}
            >
              modrinth.com/settings/pats
            </button>{' '}
            {t('studio.settings.readUserDataRead')}
          </p>
        </div>
        <span
          className={`flex shrink-0 items-center gap-1.5 text-xs ${status?.valid ? 'text-grass-400' : status?.valid === false ? 'text-red-300' : 'text-ink-400'}`}
        >
          {status?.valid ? <CircleCheck size={14} /> : status?.valid === false ? <CircleX size={14} /> : null}
          {state}
        </span>
      </div>
      <div className="mt-2.5 flex gap-2">
        <input
          type="password"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={status?.source === 'saved' ? t('studio.settings.pasteReplace') : 'mrp_…'}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-lg bg-ink-950/60 px-3 py-1.5 font-mono text-sm text-ink-100 ring-1 ring-tint/10 outline-none placeholder:font-sans placeholder:text-ink-500 focus:ring-grass-400/50"
        />
        <Button size="sm" icon={KeyRound} disabled={busy || !value.trim()} onClick={() => void save(value)}>
          {t('studio.settings.checkSave')}
        </Button>
        {status?.source === 'saved' && (
          <Button size="sm" variant="ghost" icon={Trash2} disabled={busy} onClick={() => void save(null)}>
            {t('studio.settings.remove')}
          </Button>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('studio.settings.checkedModrinthBeforeBeing')}</p>
    </>
  );
}

/** Paramètres → Compte Hangar (publieurs) : la clé d'API qui met les plugins en ligne sur Hangar. */
export function HangarAccountSetting() {
  const pushToast = useStore((s) => s.pushToast);
  const [status, setStatus] = useState<HangarAuthStatus | null>(null);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => void window.api.getHangarAuth().then(setStatus), []);
  useEffect(load, [load]);

  async function save(next: string | null) {
    setBusy(true);
    try {
      const result = await window.api.saveHangarKey(next);
      if (result.ok) {
        pushToast({
          kind: 'success',
          title: next === null ? t('studio.settings.hangarKeyRemoved') : t('studio.settings.hangarKeySaved'),
        });
        setValue('');
      } else {
        pushToast({ kind: 'error', title: t('studio.settings.couldNotSave'), message: result.error });
      }
    } finally {
      setBusy(false);
      load();
    }
  }

  const state = !status
    ? t('studio.settings.checking')
    : !status.source
      ? t('studio.settings.missing')
      : status.valid
        ? t('studio.settings.account', {
            value:
              status.source === 'saved'
                ? t('studio.settings.saved')
                : status.source === 'env'
                  ? t('studio.settings.foundEnvironmentVariable')
                  : t('studio.settings.foundEnvFile'),
            value2: status.username ?? '?',
          })
        : status.valid === false
          ? t('studio.settings.rejectedHangarReplace')
          : (status.error ?? t('studio.settings.notChecked'));

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-100">{t('studio.settings.apiKey')}</p>
          <p className="mt-0.5 text-xs text-ink-400">
            {t('studio.settings.putPluginsOnlineTheir')}{' '}
            <button
              type="button"
              className="font-semibold text-grass-300 hover:text-grass-400"
              onClick={() => void window.api.openExternal('https://hangar.papermc.io/auth/settings/api-keys')}
            >
              {t('studio.settings.hangarPapermcIoSettings')}
            </button>{' '}
            {t('studio.settings.createVersionPermission')}
          </p>
        </div>
        <span
          className={`flex shrink-0 items-center gap-1.5 text-xs ${status?.valid ? 'text-grass-400' : status?.valid === false ? 'text-red-300' : 'text-ink-400'}`}
        >
          {status?.valid ? <CircleCheck size={14} /> : status?.valid === false ? <CircleX size={14} /> : null}
          {state}
        </span>
      </div>
      <div className="mt-2.5 flex gap-2">
        <input
          type="password"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={status?.source === 'saved' ? t('studio.settings.pasteReplace') : t('studio.settings.pasteHere')}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-lg bg-ink-950/60 px-3 py-1.5 font-mono text-sm text-ink-100 ring-1 ring-tint/10 outline-none placeholder:font-sans placeholder:text-ink-500 focus:ring-grass-400/50"
        />
        <Button size="sm" icon={KeyRound} disabled={busy || !value.trim()} onClick={() => void save(value)}>
          {t('studio.settings.checkSave')}
        </Button>
        {status?.source === 'saved' && (
          <Button size="sm" variant="ghost" icon={Trash2} disabled={busy} onClick={() => void save(null)}>
            {t('studio.settings.remove')}
          </Button>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('studio.settings.checkedHangarBeforeBeing')}</p>
    </>
  );
}

const formatTime = (iso: string) => t('common.dateAtTime', { date: formatDate(iso), time: formatClock(iso) });

/** Tâche planifiée des mises à jour automatiques, et Claude pour les échecs (publieurs), dans les paramètres. */
export function MaintenanceSetting() {
  const pushToast = useStore((s) => s.pushToast);
  const status = useMaintenance((s) => s.status);
  const refresh = useMaintenance((s) => s.refresh);
  const [wake, setWake] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const task: MaintenanceTask | null = status?.task ?? null;
  const shownWake = wake ?? (task?.installed ? task.wake : true);
  const scheduled = (status?.packs ?? []).filter((p) => needsTask(p.updates)).length;
  const times = task?.times.map(formatRunTime).join(', ') ?? '';

  async function schedule(next: { wake: boolean } | null) {
    setBusy(true);
    try {
      const result = await window.studio.scheduleMaintenance(next);
      if (!result.ok) pushToast({ kind: 'error', title: t('studio.settings.couldNotSetUp'), message: result.error });
      else
        pushToast({
          kind: 'success',
          title: next ? t('studio.settings.scheduledTaskSaved') : t('studio.settings.scheduledTaskRemoved'),
        });
      setWake(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex gap-3">
        <AlarmClock size={18} className="mt-0.5 shrink-0 text-ink-400" />
        <div className="text-sm">
          <p className="text-ink-200">
            {!status
              ? t('studio.settings.readingScheduledTask')
              : task?.installed
                ? task.times.length
                  ? t(task.wake ? 'studio.settings.taskDailyWake' : 'studio.settings.taskDaily', { times })
                  : t('studio.settings.scheduledTaskReadyBut')
                : t('studio.settings.noScheduledTaskUpdates')}
          </p>
          <p className="mt-0.5 text-xs text-ink-400">
            {task?.installed && task.nextRunAt
              ? t('studio.settings.nextRun', { nextRunAt: formatTime(task.nextRunAt) })
              : ''}
            {task?.lastRunAt ? t('studio.settings.last', { lastRunAt: formatTime(task.lastRunAt) }) : ''}
            {scheduled
              ? t('studio.settings.modpacksWithCalendar', { count: scheduled })
              : t('studio.settings.setEachModpackS')}
          </p>
          {task?.foreign && (
            <p className="mt-1 text-xs text-amber-glow">{t('studio.settings.runsAnotherInstallationApplication')}</p>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-ink-200">
          <Toggle size="sm" label={t('studio.settings.wakePc')} checked={shownWake} onChange={setWake} />
          {t('studio.settings.wakePcSleep')}
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="sm"
          icon={AlarmClock}
          disabled={busy || !status}
          onClick={() => void schedule({ wake: shownWake })}
        >
          {task?.installed ? t('common.save') : t('studio.settings.enable')}
        </Button>
        {task?.installed && (
          <Button size="sm" variant="ghost" icon={Trash2} disabled={busy} onClick={() => void schedule(null)}>
            {t('studio.settings.removeTask')}
          </Button>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('studio.settings.taskRunsUnderAccount')}</p>

      <div className="mt-5 flex items-center justify-between gap-6">
        <div className="flex gap-3">
          <Bot size={18} className="mt-0.5 shrink-0 text-ink-400" />
          <div>
            <div className="text-sm font-medium text-ink-100">{t('studio.settings.handFailuresOverClaude')}</div>
            <div className="mt-0.5 text-xs text-ink-400">{t('studio.settings.whenUpdateFailsTests')}</div>
          </div>
        </div>
        <Toggle
          label={t('studio.settings.handFailuresOverClaude')}
          checked={status?.claude ?? false}
          disabled={!status}
          onChange={(enabled) => void window.studio.setMaintenanceClaude(enabled).then(refresh)}
        />
      </div>
    </>
  );
}
