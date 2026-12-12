import { z } from 'zod';
import { formatBytes } from '../../shared/format';
import type { SyncPlan } from '../../shared/studio';
import { StudioError } from '../studio/analyze';
import { command } from './registry';
import { t } from '../../shared/i18n';

const KIND_SIGNS = { create: '+', update: '~', delete: '−' } as const;

export function printPlan(plan: SyncPlan): string {
  const lines: string[] = [];
  if (plan.pendingZips) lines.push(t('cli.zipsNotOrganized', { count: plan.pendingZips }));
  lines.push(...plan.warnings.map((w) => `⚠ ${w}`));
  if (!plan.actions.length) return [...lines, t('cli.githubAlreadyUpDate')].join('\n');
  for (const action of plan.actions) {
    lines.push(`${KIND_SIGNS[action.kind]} ${action.label}`);
    lines.push(...action.details.map((d) => `    ${d}`), ...action.warnings.map((w) => `    ⚠ ${w}`));
  }
  lines.push(
    t('cli.changesToSend', { count: plan.actions.length, size: formatBytes(plan.uploadBytes) }),
    t('cli.fingerprint', { fingerprint: plan.fingerprint }),
  );
  return lines.join('\n');
}

export const publishPlan = command({
  name: 'publish plan',
  summary: 'Compares the contents folder with GitHub and lists what a publication would change.',
  description:
    'The folder is the reference: a version without a local zip is deleted from GitHub. Returns a fingerprint to pass to “publish apply”: publishing is refused if the folder or GitHub changes in the meantime.',
  params: z.object({}),
  kind: 'read',
  async run(_params, ctx) {
    const { view } = await ctx.service.freshPlan();
    return view;
  },
  print: printPlan,
});

export const publishApply = command({
  name: 'publish apply',
  summary: 'Publishes to GitHub the plan from “publish plan” (creating, updating and deleting releases).',
  description: 'Always show the plan to the publisher first: deleting releases is permanent.',
  params: z.object({ fingerprint: z.string().min(1).describe('Fingerprint returned by “publish plan”.') }),
  kind: 'destructive',
  async run({ fingerprint }, ctx) {
    const result = await ctx.service.publish(
      fingerprint,
      (progress) => {
        if (progress.current) ctx.progress(progress.current.text, progress.current.done, progress.current.total);
      },
      ctx.signal,
    );
    if (!result.ok) throw new StudioError(result.error);
    return { changes: result.done };
  },
  print: ({ changes }) => t('cli.githubUpToDate', { count: changes }),
});

export const releasesDelete = command({
  name: 'releases delete',
  summary: 'Removes right away from GitHub releases whose zip is no longer in the folder.',
  description: 'Refused for a release whose zip is still there: delete the version instead (“versions delete”).',
  params: z.object({ tags: z.array(z.string().min(1)).min(1).describe('Release tags (pack-<id>-v<N>).') }),
  kind: 'destructive',
  async run({ tags }, ctx) {
    const result = await ctx.service.deleteReleases(tags);
    if (!result.ok) throw new StudioError(result.error);
    return { removed: result.done };
  },
  print: ({ removed }) => t('cli.releasesRemoved', { count: removed }),
});

export const organizePlan = command({
  name: 'organize plan',
  summary: 'Lists the zips dropped by hand that “organize apply” would number (Folder-vN.zip).',
  params: z.object({}),
  kind: 'read',
  run: (_params, ctx) => ctx.service.organizePlan(),
  print: (plan) =>
    plan.total || plan.packs.some((p) => p.errors.length)
      ? plan.packs
          .flatMap((p) => [
            p.name,
            ...p.errors.map((e) => `  ✖ ${e}`),
            ...p.renames.map((r) => `  ${r.from} → ${r.to}${r.warning ? `  ⚠ ${r.warning}` : ''}`),
          ])
          .join('\n')
      : t('cli.everythingAlreadyOrganized'),
});

export const organizeApply = command({
  name: 'organize apply',
  summary: 'Numbers the zips dropped by hand in each modpack’s folder.',
  params: z.object({}),
  kind: 'write',
  async run(_params, ctx) {
    return { renamed: await ctx.service.applyOrganize() };
  },
  print: ({ renamed }) => t('cli.filesRenamed', { count: renamed }),
});
