// État des mises à jour automatiques dans la fenêtre : réglages et derniers passages de chaque modpack, passage en
// cours depuis cette fenêtre. Relu avec la vue Studio, et au retour sur la fenêtre (un passage de la tâche planifiée a
// pu avoir lieu pendant ce temps).
import { create } from 'zustand';
import type { MaintenanceRecord, MaintenanceStatus, PackUpdates } from '../../../shared/studio';
import { needsTask } from '../../../shared/updateSchedule';
import { useStore } from '../store';
import { useStudio } from './store';
import { t } from '../lib/i18n';

interface MaintenanceState {
  status: (MaintenanceStatus & { claude: boolean }) | null;
  /** Modpack passé depuis cette fenêtre (un seul à la fois), et son étape. */
  running: string | null;
  step: string | null;
  refresh(): Promise<void>;
  run(folder: string): Promise<void>;
  validate(folder: string, publish: boolean): Promise<boolean>;
  discard(folder: string): Promise<boolean>;
}

const toast = (toast: Parameters<ReturnType<typeof useStore.getState>['pushToast']>[0]) =>
  useStore.getState().pushToast(toast);

/** Notification d'un passage, d'après son résultat. */
function announce(record: MaintenanceRecord): void {
  const title = `${record.name} : ${
    {
      'up-to-date': t('studio.maintenance.upDate'),
      manual: t('studio.maintenance.updatesMakeCurseforge'),
      ready: t('studio.maintenance.updateReadyApprove'),
      failed: t('studio.maintenance.failed'),
      created: t('studio.maintenance.versionCreated'),
      published: t('studio.maintenance.versionPublished'),
      skipped: t('studio.maintenance.runPostponed'),
    }[record.outcome]
  }`;
  toast({ kind: record.outcome === 'failed' ? 'error' : 'success', title, message: record.message });
}

let listening = false;

export const useMaintenance = create<MaintenanceState>((set, get) => ({
  status: null,
  running: null,
  step: null,

  async refresh() {
    if (!listening) {
      listening = true;
      window.studio.onMaintenanceProgress((step) => set({ step }));
      window.addEventListener('focus', () => void get().refresh());
    }
    try {
      set({ status: await window.studio.maintenanceStatus() });
    } catch {
      // Lecture impossible (dossier absent…) : la vue Studio l'explique déjà.
    }
  },

  async run(folder) {
    if (get().running) return;
    set({ running: folder, step: null });
    try {
      const result = await window.studio.runMaintenance([folder]);
      if (!result.ok) toast({ kind: 'error', title: t('studio.maintenance.runFailed'), message: result.error });
      else result.records.forEach(announce);
    } finally {
      set({ running: null, step: null });
      await refreshAll();
    }
  },

  async validate(folder, publish) {
    set({ running: folder, step: null });
    try {
      const result = await window.studio.validateUpdate(folder, publish);
      if (!result.ok) toast({ kind: 'error', title: t('studio.maintenance.approvalFailed'), message: result.error });
      else announce(result.record);
      return result.ok;
    } finally {
      set({ running: null, step: null });
      await refreshAll();
    }
  },

  async discard(folder) {
    const result = await window.studio.discardUpdate(folder);
    if (!result.ok) toast({ kind: 'error', title: t('studio.maintenance.discardFailed'), message: result.error });
    await refreshAll();
    return result.ok;
  },
}));

/** Relit la vue Studio (versions créées, essais retirés), qui relit aussi les mises à jour automatiques. */
async function refreshAll(): Promise<void> {
  await useStudio.getState().refresh();
}

/** Ouvre les paramètres sur la section de la tâche planifiée. */
export function openMaintenanceSettings(): void {
  useStore.getState().setSettingsOpen(true);
  // La fenêtre des paramètres se dessine au rendu suivant.
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      document.getElementById(MAINTENANCE_SETTINGS_ID)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    ),
  );
}

export const MAINTENANCE_SETTINGS_ID = 'parametres-mises-a-jour-automatiques';

/**
 * Le modpack a un calendrier mais aucune tâche planifiée ne lancera ses passages (Windows seulement : sans lecture de
 * la tâche, rien n'est affirmé).
 */
export function useTaskMissing(updates: Pick<PackUpdates, 'frequency' | 'schedule'>): boolean {
  return useMaintenance((s) => s.status?.task != null && !s.status.task.installed && needsTask(updates));
}

/**
 * Enregistre les réglages des mises à jour d'un modpack et les montre aussitôt (calendriers), avant la relecture
 * complète. Renvoie true si c'est fait.
 */
export async function configureUpdates(
  folder: string,
  changes: Partial<PackUpdates>,
  success?: string,
): Promise<boolean> {
  let saved: PackUpdates | null = null;
  const ok = await useStudio.getState().run(
    window.studio.configureUpdates(folder, changes).then((r) => {
      if (!r.ok) return r;
      saved = r.updates;
      return { ok: true as const };
    }),
    success,
  );
  const updates = saved as PackUpdates | null;
  if (ok && updates)
    useMaintenance.setState((s) =>
      s.status
        ? { status: { ...s.status, packs: s.status.packs.map((p) => (p.folder === folder ? { ...p, updates } : p)) } }
        : {},
    );
  return ok;
}
