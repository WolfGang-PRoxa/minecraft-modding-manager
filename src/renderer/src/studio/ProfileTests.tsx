// Tests d'un profil (ou de sa copie d'essai) avant de garder un essai ou de publier : vérification des fichiers,
// démarrage d'un serveur dédié, puis partie avec de vrais joueurs. Les derniers résultats restent affichés.
import { useEffect, useState } from 'react';
import { CircleCheck, CircleX, FileSearch, ListChecks, Server, Square, TriangleAlert, Users } from 'lucide-react';
import type {
  LogIssue,
  PlayerTestReport,
  ProfileTestReports,
  ProfileView,
  ServerTestReport,
  StaticCheckReport,
  VersionTests,
} from '../../../shared/studio';
import { Button } from '../components/Button';
import { Select } from '../components/Select';
import { formatRelative } from '../lib/format';
import { Spinner } from './Modal';
import { useStudio } from './store';
import { t } from '../lib/i18n';

const SEVERITY_STYLES = {
  error: 'text-red-300',
  warning: 'text-amber-glow',
  info: 'text-ink-400',
} as const;

const seconds = (ms: number) => `${Math.round(ms / 1000)} s`;

const TEST_PILLS = {
  passed: {
    get label() {
      return t('studio.tests.tested');
    },
    className: 'bg-grass-400/15 text-grass-300 ring-grass-400/30',
  },
  partial: {
    get label() {
      return t('studio.tests.partlyTested');
    },
    className: 'bg-sky-400/15 text-sky-300 ring-sky-400/30',
  },
  failed: {
    get label() {
      return t('studio.tests.testsFailing');
    },
    className: 'bg-red-500/15 text-red-300 ring-red-400/30',
  },
  never: {
    get label() {
      return t('studio.tests.notTested');
    },
    className: 'bg-tint/[0.04] text-ink-400 ring-tint/10',
  },
};

/** Bilan des derniers tests faits sur les mods d'une version ; `showUntested` : « Pas testée » plutôt que rien. */
export function TestsPill({ tests, showUntested = false }: { tests: VersionTests | null; showUntested?: boolean }) {
  if (!tests && !showUntested) return null;
  const pill = TEST_PILLS[tests?.state ?? 'never'];
  return (
    <span
      title={tests ? `${tests.summary} (${formatRelative(tests.at)})` : t('studio.tests.noTestsTheseMods')}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${pill.className}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {pill.label}
    </span>
  );
}

export function FilesReport({ report }: { report: StaticCheckReport }) {
  const problems = report.findings.filter((f) => f.severity !== 'info');
  return (
    <div className="text-sm">
      <p
        className={`flex items-center gap-2 ${problems.some((f) => f.severity === 'error') ? 'text-red-300' : problems.length ? 'text-amber-glow' : 'text-grass-400'}`}
      >
        {problems.length ? <TriangleAlert size={15} /> : <CircleCheck size={15} />}
        {problems.length
          ? t('studio.tests.pointsToCheck', { count: problems.length })
          : t('studio.tests.filesOrder')}{' '}
        {t('studio.tests.mods', { jars: report.jars })}{' '}
        <span className="text-ink-400">{formatRelative(report.checkedAt)}</span>
      </p>
      {report.findings.map((f) => (
        <div key={f.message} className="mt-1.5 pl-6">
          <p className={SEVERITY_STYLES[f.severity]}>{f.message}</p>
          <p className="font-mono text-[11px] break-all text-ink-500 select-text">{f.files.join(', ')}</p>
        </div>
      ))}
    </div>
  );
}

/** Erreurs d'un journal, repliées : beaucoup sont sans gravité, elles servent surtout à comparer deux tests. */
function Issues({ title, issues }: { title: string; issues: LogIssue[] | undefined }) {
  if (!issues?.length) return null;
  const errors = issues.filter((i) => i.level === 'error');
  return (
    <details className="mt-1.5 pl-6">
      <summary className="cursor-pointer text-xs text-ink-400">
        {t('studio.tests.errorSWarningS', { title, count: errors.length, value: issues.length - errors.length })}
      </summary>
      <ul className="mt-1.5 max-h-56 space-y-1 overflow-auto rounded-lg bg-ink-950/70 p-3 font-mono text-[11px] text-ink-300 select-text">
        {issues.map((i) => (
          <li key={i.key} className={i.level === 'error' ? 'text-red-300/90' : 'text-amber-glow/80'}>
            {i.source && <span className="text-ink-500">[{i.source}] </span>}
            {i.message}
            {i.count > 1 && <span className="text-ink-500"> ×{i.count}</span>}
            {i.detail && <span className="block pl-4 text-ink-400">{i.detail}</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Log({ title, lines }: { title: string; lines: string[] }) {
  if (!lines.length) return null;
  return (
    <details className="mt-2 pl-6">
      <summary className="cursor-pointer text-xs font-semibold text-ink-300">{title}</summary>
      <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-ink-950/70 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-ink-300 select-text">
        {lines.join('\n').trim()}
      </pre>
    </details>
  );
}

export function ServerReport({ report }: { report: ServerTestReport }) {
  const ok = report.outcome === 'started';
  return (
    <div className="text-sm">
      <p className={`flex items-center gap-2 ${ok ? 'text-grass-400' : 'text-red-300'}`}>
        {ok ? <CircleCheck size={15} /> : <CircleX size={15} />}
        <span>
          {report.message}{' '}
          <span className="text-ink-400">
            ({seconds(report.durationMs)} · {formatRelative(report.startedAt)})
          </span>
        </span>
      </p>
      {report.clientOnly.length > 0 && (
        <p className="mt-1 pl-6 text-xs text-ink-400">
          {t('studio.tests.leftAsideGameOnly', { join: report.clientOnly.join(', ') })}
        </p>
      )}
      <Issues title={t('studio.tests.serverLog')} issues={report.logIssues} />
      {!ok && (
        <Log
          title={t('studio.tests.endServerLog')}
          lines={report.crashReport?.excerpt.split('\n') ?? report.logTail.slice(-40)}
        />
      )}
    </div>
  );
}

export function PlayersReport({ report }: { report: PlayerTestReport }) {
  const tone =
    report.outcome === 'passed'
      ? 'text-grass-400'
      : report.outcome === 'unavailable'
        ? 'text-amber-glow'
        : 'text-red-300';
  return (
    <div className="text-sm">
      <p className={`flex items-center gap-2 ${tone}`}>
        {report.outcome === 'passed' ? (
          <CircleCheck size={15} />
        ) : report.outcome === 'unavailable' ? (
          <TriangleAlert size={15} />
        ) : (
          <CircleX size={15} />
        )}
        <span>
          {report.message}{' '}
          <span className="text-ink-400">
            ({seconds(report.durationMs)} · {formatRelative(report.startedAt)})
          </span>
        </span>
      </p>
      {report.players.map((p) => (
        <div key={p.name} className="mt-1 pl-6 text-xs">
          <p className={p.outcome === 'played' ? 'text-ink-300' : 'text-red-300'}>
            {p.outcome === 'played' ? '✔' : '✖'} {p.name} : {p.message}
          </p>
          {p.outcome !== 'played' && (
            <Log
              title={t('studio.tests.endSLog', { name: p.name })}
              lines={p.crashReport?.excerpt.split('\n') ?? p.logTail.slice(-40)}
            />
          )}
        </div>
      ))}
      <Issues title={t('studio.tests.gameLog')} issues={report.clientIssues} />
    </div>
  );
}

type Running = 'all' | 'files' | 'server' | 'players' | null;

/** Vérifier les fichiers, démarrer un serveur de test, puis y faire jouer de vrais clients, pour ce profil. */
export function ProfileTests({
  profilePath,
  label,
  pack,
}: {
  profilePath: string;
  label: string;
  /** Le modpack qui vient de ce profil : il retient le choix de l'arrière-plan. */
  pack: ProfileView['pack'];
}) {
  const pushToast = useStudio((s) => s.pushToast);
  const save = useStudio((s) => s.run);
  const [reports, setReports] = useState<ProfileTestReports>({ files: null, server: null, players: null });
  const [running, setRunning] = useState<Running>(null);
  const [step, setStep] = useState<string | null>(null);
  const [players, setPlayers] = useState(2);
  // Retenu pour ce modpack ; sans modpack, le choix ne vaut que tant que ce profil reste affiché.
  const [choice, setChoice] = useState<{ profilePath: string; background: boolean } | null>(null);
  const background = choice?.profilePath === profilePath ? choice.background : (pack?.backgroundTests ?? true);

  useEffect(() => {
    let alive = true;
    void window.studio.lastTests(profilePath).then((last) => alive && setReports(last));
    return () => {
      alive = false;
    };
  }, [profilePath]);
  useEffect(() => window.studio.onTestProgress(setStep), []);

  async function changeBackground(value: boolean) {
    setChoice({ profilePath, background: value });
    if (pack && !(await save(window.studio.setBackgroundTests(pack.folder, value)))) setChoice(null);
  }

  async function run(kind: Exclude<Running, null>) {
    setRunning(kind);
    setStep(null);
    try {
      if (kind === 'files') {
        const result = await window.studio.checkProfile(profilePath);
        if (result.ok) setReports((r) => ({ ...r, files: result.report }));
        else pushToast({ kind: 'error', title: t('studio.tests.couldNotCheck'), message: result.error });
      } else if (kind === 'server') {
        const result = await window.studio.testServer(profilePath);
        if (result.ok) setReports((r) => ({ ...r, server: result.report }));
        else pushToast({ kind: 'error', title: t('studio.tests.couldNotTestServer'), message: result.error });
      } else if (kind === 'players') {
        const result = await window.studio.testPlayers(profilePath, players, background);
        if (result.ok) setReports((r) => ({ ...r, players: result.report, server: result.report.server ?? r.server }));
        else pushToast({ kind: 'error', title: t('studio.tests.couldNotTestPlayers'), message: result.error });
      } else {
        const result = await window.studio.testAll(profilePath, players, background);
        if (result.ok)
          setReports((r) => ({
            files: result.reports.files,
            players: result.reports.players,
            server: result.reports.server ?? r.server,
          }));
        else pushToast({ kind: 'error', title: t('studio.tests.couldNotRunTests'), message: result.error });
      }
    } finally {
      setRunning(null);
    }
  }

  const long = running !== null && running !== 'files';
  // Le test du serveur compris dans la partie de test n'est pas affiché deux fois.
  const server = reports.server?.startedAt !== reports.players?.server?.startedAt ? reports.server : null;

  return (
    <div className="mt-5 rounded-2xl bg-tint/[0.03] px-5 py-4 ring-1 ring-inset ring-tint/[0.06]">
      <div className="flex flex-wrap items-center gap-4">
        <ListChecks size={20} className="shrink-0 text-ink-300" />
        <div className="min-w-0 flex-1 text-sm">
          <strong className="font-semibold text-ink-100">{t('studio.tests.tests')}</strong>{' '}
          <span className="text-ink-300">{t('studio.tests.beforePublishingFilesReal', { label })}</span>
        </div>
        {long ? (
          <Button size="sm" variant="ghost" icon={Square} onClick={() => void window.studio.cancelTest()}>
            {t('studio.tests.stopTest')}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="primary"
            icon={ListChecks}
            disabled={running !== null}
            onClick={() => void run('all')}
          >
            {t('studio.tests.testEverything')}
          </Button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 pl-9">
        <Button
          size="sm"
          variant="ghost"
          icon={FileSearch}
          disabled={running !== null}
          onClick={() => void run('files')}
        >
          {running === 'files' ? t('studio.tests.checking') : t('studio.tests.files')}
        </Button>
        <Button size="sm" variant="ghost" icon={Server} disabled={running !== null} onClick={() => void run('server')}>
          {t('studio.tests.serverOnly')}
        </Button>
        <Button size="sm" variant="ghost" icon={Users} disabled={running !== null} onClick={() => void run('players')}>
          {t('studio.tests.gamePlayers')}
        </Button>
        <span className="flex items-center gap-2 text-xs text-ink-400">
          {t('studio.tests.players')}
          <Select
            label={t('studio.tests.numberPlayers')}
            value={players}
            disabled={running !== null}
            onChange={setPlayers}
            options={[1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))}
            size="xs"
            className="w-14"
          />
        </span>
        <label
          className="flex cursor-pointer items-center gap-2 text-xs text-ink-400"
          title={t('studio.tests.backgroundHelp')}
        >
          <input
            type="checkbox"
            className="size-3.5 accent-grass-400"
            checked={background}
            disabled={running !== null}
            onChange={(e) => void changeBackground(e.target.checked)}
          />
          {t('studio.tests.background')}
        </label>
      </div>
      {long && (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink-300">
          <Spinner className="text-grass-300" /> <span className="truncate">{step ?? t('studio.tests.preparing')}</span>
        </p>
      )}
      {(running === 'players' || running === 'all') && (
        <p className="mt-1 pl-6 text-xs text-ink-400">
          {background ? t('studio.tests.gameWindowsHidden') : t('studio.tests.gameWindowsOpenBehind')}
        </p>
      )}
      {(reports.files || server || reports.players) && (
        <div className="mt-3 space-y-3">
          {reports.files && <FilesReport report={reports.files} />}
          {server && <ServerReport report={server} />}
          {reports.players?.server && <ServerReport report={reports.players.server} />}
          {reports.players && <PlayersReport report={reports.players} />}
        </div>
      )}
    </div>
  );
}
