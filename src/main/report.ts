import { app, shell } from 'electron';
import { release } from 'node:os';
import { APP_REPO } from '../shared/config';
import { repoSlug, repoUrl } from '../shared/repo';
import { REPORT_KINDS, REPORT_LOG_LINES, reportBody, reportProblem } from '../shared/report';
import { info, tail } from './logger';
import type { IssueReport, ReportInfo, ReportResult } from '../shared/types';
import { accountFor, resolveCredential } from '../core/auth';
import { getCurseForgeStatus } from '../core/curseforge';
import { getCatalog } from './github';
import { GITHUB_HEADERS, repoApiBase } from '../core/githubEnv';
import { listInstalled } from './installer';
import { getSettings } from '../core/settings';
import { language, t } from '../shared/i18n';

// Signalement d'un problème depuis l'application : une issue sur le dépôt de l'application, créée avec le compte
// GitHub connecté. Sans compte, la page GitHub s'ouvre dans le navigateur, déjà remplie.

// Le contenu de l'issue est toujours en anglais : seul le texte du joueur reste dans sa langue.
const ROLES = { publisher: 'publisher', receiver: 'receiver' };
const INSTANCES_SOURCES = { settings: 'chosen by hand', curseforge: 'detected', default: 'default location' };

/** Ce qui aide à comprendre un problème, sans rien de personnel : ni chemin, ni nom de compte. */
async function diagnostics(): Promise<string[]> {
  const settings = await getSettings();
  const curseForge = await getCurseForgeStatus(settings);
  const installed = await listInstalled(curseForge.instancesDir);
  const flavor = curseForge.flavor === 'overwolf' ? 'Overwolf' : 'standalone app';
  return [
    `App: ${app.getVersion()}${app.isPackaged ? '' : ' (development)'}`,
    `Language: ${language()}`,
    `Windows: ${release()} (${process.arch})`,
    `Role: ${settings.role ? ROLES[settings.role] : 'not chosen yet'}`,
    `Modpack repository: ${repoSlug(settings.repo)}`,
    `CurseForge: ${curseForge.installed ? `detected (${flavor})` : 'not found'}`,
    `Instances folder: ${curseForge.instancesDirExists ? 'present' : 'missing'} (${INSTANCES_SOURCES[curseForge.instancesDirSource]})`,
    `Modpacks installed by the app: ${installed.map((i) => `${i.id} v${i.version}`).join(', ') || 'none'}`,
  ];
}

async function modpackLabel(id: string | null): Promise<string | null> {
  if (!id) return null;
  const modpack = (await getCatalog()).modpacks.find((m) => m.id === id);
  return modpack ? `${modpack.latest.name} (latest version: v${modpack.latest.version})` : id;
}

const issueBody = async (report: IssueReport, maxLength?: number) =>
  reportBody(
    report,
    await modpackLabel(report.modpackId),
    await diagnostics(),
    report.includeLog ? tail(REPORT_LOG_LINES) : [],
    maxLength,
  );

export async function reportInfo(): Promise<ReportInfo> {
  const credential = await resolveCredential();
  // Un jeton refusé par GitHub ne permettra pas de créer l'issue : on fait comme s'il n'y avait pas de compte.
  const account = credential ? await accountFor(credential).catch(() => null) : null;
  return { account, diagnostics: await diagnostics() };
}

/** Clé du message de chaque refus de GitHub. */
const ERRORS: Record<number, string> = {
  401: 'report.error.401',
  403: 'report.error.403',
  404: 'report.error.403',
  410: 'report.error.410',
  422: 'report.error.422',
};

export async function submitReport(report: IssueReport): Promise<ReportResult> {
  const problem = reportProblem(report);
  if (problem) return { ok: false, error: problem };
  const credential = await resolveCredential();
  if (!credential) return { ok: false, error: t('report.error.noAccount') };

  let res: Response;
  try {
    res = await fetch(`${repoApiBase(APP_REPO)}/issues`, {
      method: 'POST',
      headers: { ...GITHUB_HEADERS, Authorization: `Bearer ${credential.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: report.title.trim(),
        body: await issueBody(report),
        // Ignorée par GitHub si le compte n'a pas le droit d'étiqueter : le type est aussi dans le texte.
        labels: [REPORT_KINDS[report.kind].issueLabel],
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return { ok: false, error: t('main.canTReachGithub') };
  }
  if (res.status !== 201)
    return { ok: false, error: t(ERRORS[res.status] ?? 'report.error.status', { status: res.status }) };
  const issue = (await res.json()) as { number: number; html_url: string };
  info('report', `Issue #${issue.number} created`);
  return { ok: true, number: issue.number, url: issue.html_url };
}

// Une adresse trop longue est refusée par GitHub : on garde de la marge pour le titre et l'encodage.
const BROWSER_BODY_MAX = 4000;

/** Ouvre la page « nouvelle issue » de GitHub, déjà remplie : il ne reste qu'à la valider. */
export async function openReportInBrowser(report: IssueReport): Promise<void> {
  const body = await issueBody(report, BROWSER_BODY_MAX);
  const query = new URLSearchParams({
    title: report.title.trim(),
    body: body.length > BROWSER_BODY_MAX ? `${body.slice(0, BROWSER_BODY_MAX)}…` : body,
    labels: REPORT_KINDS[report.kind].issueLabel,
  });
  await shell.openExternal(`${repoUrl(APP_REPO)}/issues/new?${query}`);
}
