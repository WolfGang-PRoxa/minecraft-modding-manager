// Claude dans la boucle : quand un passage échoue, Claude Code (celui du publieur, sur son PC) est lancé sans fenêtre
// pour en chercher la cause. Il n'a que des commandes en lecture du serveur MCP de l'application : il explique et
// propose, il ne change rien. Sa réponse est gardée avec le passage, affichée dans le Studio et lisible par Claude.
import type { MaintenanceRecord } from '../../shared/studio';
import { language } from '../../shared/i18n';

/** Nom du serveur MCP de l'application dans Claude Code. */
export const MCP_SERVER_NAME = 'modding-manager';

/** Outils MCP permis pour analyser un échec : lecture seulement. */
export const ANALYSIS_TOOLS = [
  'status',
  'packs_show',
  'profiles_list',
  'maintenance_status',
  'updates_check',
  'updates_changelog',
  'tests_check',
  'journal',
].map((tool) => `mcp__${MCP_SERVER_NAME}__${tool}`);

/** La demande faite à Claude pour un passage qui a échoué. */
export function failurePrompt(record: MaintenanceRecord): string {
  return [
    `The automatic update run of the modpack “${record.name}” (folder ${record.folder}) failed:`,
    record.message,
    '',
    record.changes.length ? `Updates tried:\n${record.changes.map((c) => `- ${c}`).join('\n')}` : 'No update tried.',
    record.trialPath ? `\nTrial copy (CurseForge profile): ${record.trialPath}` : '',
    '',
    'Find the cause with the modding-manager tools (maintenance_status, tests_check on the trial copy, ' +
      'updates_changelog of the mods involved). You cannot change anything. ' +
      `Reply in ${language() === 'fr' ? 'French' : 'English'}, in 6 lines at most, without a ` +
      'title: the likely cause, the mod or mods involved, and what you suggest to the publisher (pin a mod with ' +
      '“maintenance configure”, wait for a fixed version, approve anyway…).',
  ].join('\n');
}
