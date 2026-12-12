import { z } from 'zod';
import type { AddonUpdate, TrialResult, UpdatePlan } from '../../shared/studio';
import { CurseForgeClient } from '../curseforgeApi';
import { trialPathOf } from '../trialUpdates';
import { profileFor, target } from './refs';
import { command } from './registry';
import { t } from '../../shared/i18n';

const RELEASE = ['', '', t('cli.beta'), t('cli.alpha')];

function printUpdate(u: AddonUpdate): string {
  const to = `${u.to.fileName}${RELEASE[u.to.releaseType] ?? ''}${u.downloadable ? '' : t('cli.doCurseforge2')}`;
  if (!u.from) return t('cli.dependency', { name: u.name, to, join: u.requiredBy.join(', ') });
  return `  ~ ${u.name} : ${u.from.fileName} → ${to}`;
}

export const updatesCheck = command({
  name: 'updates check',
  summary:
    'Looks on CurseForge for updates of a profile’s mods, resource packs and shaders (without changing anything).',
  description:
    'Same Minecraft version and same loader as the profile; missing required dependencies added. Needs the CurseForge API key (curseforge status). Files put there by hand (untracked) are never updated. To judge an update, read its release notes with “updates changelog”.',
  params: z.object({
    ...target,
    beta: z.boolean().optional().describe('Also accept beta versions (by default: stable versions only).'),
  }),
  kind: 'read',
  async run({ pack, profile, beta }, ctx) {
    return ctx.service.checkUpdates(await profileFor(ctx, pack, profile), beta ? 'beta' : 'release');
  },
  print: (plan: UpdatePlan) =>
    [
      t('cli.projectsChecked', {
        count: plan.checked,
        profile: plan.profile,
        minecraft: plan.minecraftVersion,
        loader: plan.modLoader ? ` · ${plan.modLoader}` : '',
      }),
      ...(plan.updates.length ? plan.updates.map(printUpdate) : [t('cli.everythingUpDate')]),
      ...plan.warnings.map((w) => `  ⚠ ${w}`),
      ...(plan.untracked.length ? [t('cli.putThereHandNot', { join: plan.untracked.join(', ') })] : []),
    ].join('\n'),
});

export const updatesApply = command({
  name: 'updates apply',
  summary: 'Creates the trial copy “<profile> (essai)” with the profile’s updates; the original profile isn’t touched.',
  description:
    'The trial shows up in CurseForge after it restarts: the publisher can play it. An update whose author forbids downloading outside CurseForge is left out (skipped): it is done in CurseForge. Then: “updates promote” carries the trial over into the original profile, “updates discard” drops it.',
  params: z.object({
    ...target,
    beta: z.boolean().optional().describe('Also accept beta versions.'),
    only: z
      .array(z.number().int().positive())
      .optional()
      .describe('Only these CurseForge projects (projectId from “updates check”).'),
  }),
  kind: 'write',
  async run({ pack, profile, beta, only }, ctx) {
    const path = await profileFor(ctx, pack, profile);
    return ctx.service.applyUpdatesToTrial(path, { channel: beta ? 'beta' : 'release', only }, (done, total, name) =>
      ctx.progress(name ? t('cli.update', { name }) : t('cli.updatesApplied'), done, total),
    );
  },
  print: (result: TrialResult) =>
    [
      t('cli.trialCreated', { trialPath: result.trialPath }),
      ...result.applied.map(printUpdate),
      ...result.skipped.map((s) => `  ✖ ${s.update.name} : ${s.reason}`),
      t('cli.restartCurseforgeSeePlay'),
    ].join('\n'),
});

export const updatesPromote = command({
  name: 'updates promote',
  summary: 'Carries the approved trial over into the original profile, then moves the trial to the Recycle Bin.',
  description:
    'Only the files of changed or added projects are carried over; worlds, settings and disabled mods of the original profile stay its own. CurseForge is closed while writing, then reopened. Refused if Minecraft is running from the profile or its trial. Then, “versions create” makes it a new version of the modpack.',
  params: z.object(target),
  kind: 'destructive',
  async run({ pack, profile }, ctx) {
    const path = await profileFor(ctx, pack, profile);
    return { profile: path, promoted: await ctx.service.promoteTrial(path) };
  },
  print: ({ promoted }) => t('cli.trialCarriedOver', { value: promoted.join(', ') || t('cli.nothingCarryOver') }),
});

export const updatesDiscard = command({
  name: 'updates discard',
  summary: 'Drops a profile’s trial (Recycle Bin); the original profile isn’t touched.',
  params: z.object(target),
  kind: 'destructive',
  async run({ pack, profile }, ctx) {
    const path = await profileFor(ctx, pack, profile);
    await ctx.service.discardTrial(path);
    return { trial: trialPathOf(path) };
  },
  print: ({ trial }) => t('cli.recycleBin', { trial }),
});

/** Texte brut d'un changelog HTML (assez pour être lu dans un terminal ou par Claude). */
export function htmlToText(html: string): string {
  return html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const updatesChangelog = command({
  name: 'updates changelog',
  summary: 'Release notes of a CurseForge file (text), to judge an update before applying it.',
  params: z.object({
    project: z.number().int().positive().describe('CurseForge project (projectId from “updates check”).'),
    file: z.number().int().positive().describe('File (to.fileId from “updates check”).'),
  }),
  kind: 'read',
  async run({ project, file }) {
    const client = await CurseForgeClient.create({ dotenvDir: process.cwd() });
    const text = htmlToText(await client.getChangelog(project, file));
    return { project, file, changelog: text.length > 20_000 ? `${text.slice(0, 20_000)}\n…` : text };
  },
  print: ({ changelog }) => changelog || t('cli.noReleaseNotes'),
});
