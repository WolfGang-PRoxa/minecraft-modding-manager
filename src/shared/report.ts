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

/** Corps de l'issue : du Markdown simple, qui reste lisible tel quel dans un mail. En-têtes en anglais, texte du joueur tel quel. */
export function reportBody(report: IssueReport, modpack: string | null, diagnostics: string[]): string {
  const header = [`**Type:** ${REPORT_KINDS[report.kind].label}`, modpack && `**Modpack:** ${modpack}`]
    .filter(Boolean)
    .join(' · ');
  const parts = [header, report.description.trim()];
  if (report.includeDiagnostics && diagnostics.length > 0) {
    parts.push(['---', '**Technical information**', ...diagnostics.map((line) => `- ${line}`)].join('\n'));
  }
  parts.push(`_Sent from ${APP_NAME}._`);
  return parts.join('\n\n');
}
