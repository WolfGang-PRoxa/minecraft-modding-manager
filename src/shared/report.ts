import { APP_NAME } from './config';
import { t } from './i18n';
import type { IssueReport, ReportKind } from './types';

export const REPORT_TITLE_MAX = 120;
export const REPORT_DESCRIPTION_MAX = 5000;

/** Les deux sortes de signalement, leur nom dans l'issue (toujours en anglais) et l'étiquette GitHub. */
export const REPORT_KINDS: Record<ReportKind, { label: string; issueLabel: string }> = {
  bug: { label: 'Bug', issueLabel: 'bug' },
  suggestion: { label: 'Suggestion', issueLabel: 'enhancement' },
};

/** Ce qui empêche d'envoyer le signalement, sinon null. */
export function reportProblem(report: IssueReport): string | null {
  const title = report.title.trim();
  const description = report.description.trim();
  if (title.length < 5) return t('report.error.titleTooShort');
  if (title.length > REPORT_TITLE_MAX) return t('report.error.titleTooLong', { max: REPORT_TITLE_MAX });
  if (description.length < 10) return t('report.error.descriptionTooShort');
  if (description.length > REPORT_DESCRIPTION_MAX)
    return t('report.error.descriptionTooLong', { max: REPORT_DESCRIPTION_MAX });
  return null;
}

/** Lignes du journal jointes au plus, chacune coupée à LOG_LINE_MAX caractères. */
export const REPORT_LOG_LINES = 50;
const LOG_LINE_MAX = 400;

/** Fin du journal, repliée sous un titre : les lignes les plus récentes qui tiennent dans `room` caractères. */
function logSection(lines: string[], room: number): string | null {
  const wrap = (kept: string[]) =>
    ['<details><summary>End of the log</summary>', '', '```text', ...kept, '```', '', '</details>'].join('\n');
  const kept = lines
    .slice(-REPORT_LOG_LINES)
    .map((line) => (line.length > LOG_LINE_MAX ? `${line.slice(0, LOG_LINE_MAX)}…` : line));
  while (kept.length > 0 && wrap(kept).length > room) kept.shift();
  return kept.length > 0 ? wrap(kept) : null;
}

/**
 * Corps de l'issue : du Markdown simple, qui reste lisible tel quel dans un mail. En-têtes en anglais, texte du joueur
 * tel quel. `maxLength` (page GitHub ouverte dans le navigateur, dont l'adresse est limitée) : la fin du journal est
 * raccourcie pour tenir, le reste est gardé.
 */
export function reportBody(
  report: IssueReport,
  modpack: string | null,
  diagnostics: string[],
  log: string[] = [],
  maxLength = Infinity,
): string {
  const header = [`**Type:** ${REPORT_KINDS[report.kind].label}`, modpack && `**Modpack:** ${modpack}`]
    .filter(Boolean)
    .join(' · ');
  const parts = [header, report.description.trim()];
  if (report.includeDiagnostics && diagnostics.length > 0) {
    parts.push(['---', '**Technical information**', ...diagnostics.map((line) => `- ${line}`)].join('\n'));
  }
  const footer = `_Sent from ${APP_NAME}._`;
  if (report.includeLog && log.length > 0) {
    const room = maxLength - [...parts, footer].join('\n\n').length - 2;
    const section = logSection(log, room);
    if (section) parts.push(section);
  }
  parts.push(footer);
  return parts.join('\n\n');
}
