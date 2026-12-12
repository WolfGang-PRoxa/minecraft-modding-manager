// Textes tirés des mises à jour : une ligne par projet (journal, fenêtre, Claude) et notes de la version créée.
import { t } from '../../shared/i18n';
import type { AddonUpdate, MaintenanceRecord } from '../../shared/studio';

const kindSuffix = (kind: AddonUpdate['kind']) => (kind === 'mod' ? '' : t(`engine.notes.kind.${kind}`));

/** Ligne d'un ajout, dans l'une ou l'autre langue (les passages déjà enregistrés gardent la leur). */
const isAddedLine = (line: string) => / : ajouté, |: added, /.test(line);

/** « Fabric API : fabric-api-0.92.1.jar → fabric-api-0.92.2.jar », ou l'ajout d'une dépendance. */
export function changeLine(update: AddonUpdate): string {
  const name = `${update.name}${kindSuffix(update.kind)}`;
  if (!update.from)
    return t('engine.notes.added', { name, file: update.to.fileName, requiredBy: update.requiredBy.join(', ') });
  return t('engine.notes.updated', { name, from: update.from.fileName, to: update.to.fileName });
}

/** Notes de la version créée par un passage (Markdown), que Claude ou le publieur peuvent réécrire ensuite. */
export function versionNotes(record: Pick<MaintenanceRecord, 'changes'>): string {
  const updated = record.changes.filter((c) => !isAddedLine(c));
  const added = record.changes.filter(isAddedLine);
  return [
    t('engine.notes.intro'),
    ...(updated.length ? ['', `**${t('engine.notes.updatedTitle')}**`, '', ...updated.map((c) => `- ${c}`)] : []),
    ...(added.length ? ['', `**${t('engine.notes.addedTitle')}**`, '', ...added.map((c) => `- ${c}`)] : []),
  ].join('\n');
}
