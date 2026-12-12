import { isAbsolute } from 'node:path';
import { z } from 'zod';
import { StudioError } from '../studio/analyze';
import { packOf, packParam } from './refs';
import { command } from './registry';
import { t } from '../../shared/i18n';

const versionParam = z.number().int().positive().describe('Version number (v28 → 28).');

export const curseforgeLink = command({
  name: 'curseforge link',
  summary: 'Links a modpack to its CurseForge project (number, page address or slug).',
  description:
    'For a project that already has versions, the modpack numbering continues after the highest (“_V27” → the next is v28) and the files attached to the export (overrides) are those of its latest version. The project must exist: it is created once on the CurseForge site.',
  params: z.object({
    pack: packParam,
    project: z.string().min(1).describe('Number, slug or page address of the project.'),
  }),
  kind: 'write',
  async run({ pack: ref, project }, ctx) {
    const pack = await packOf(ctx, ref);
    return { folder: pack.folder, ...(await ctx.service.linkCurseForge(pack.folder, project)) };
  },
  print: (r) =>
    t('cli.linked', {
      folder: r.folder,
      name: r.name,
      projectId: r.projectId,
      value: r.highestVersion ? t('cli.latestPublishedVersionV', { highestVersion: r.highestVersion }) : '',
    }) + t('cli.attachedFiles', { value: r.overrides.join(', ') || 'aucun' }),
});

export const curseforgeTargets = command({
  name: 'curseforge targets',
  summary: 'Sets where a modpack is published (GitHub or not) and the files attached to its CurseForge export.',
  description:
    'overrides: paths from the instance root (wildcards *, ?, **/) of the files put in the CurseForge export (resource packs, shader settings…), as in CurseForge’s export window. github: false = only on CurseForge (its GitHub releases are no longer touched). unlink removes the link with CurseForge.',
  params: z.object({
    pack: packParam,
    overrides: z.array(z.string()).optional().describe('Files attached to the export (replaces the list).'),
    github: z.boolean().optional().describe('Also publish on GitHub.'),
    unlink: z.boolean().optional().describe('Remove the link with the CurseForge project.'),
  }),
  kind: 'write',
  async run({ pack: ref, overrides, github, unlink }, ctx) {
    const pack = await packOf(ctx, ref);
    await ctx.service.updatePublishTargets(pack.folder, {
      overrides: overrides?.filter((o) => o.trim()),
      github,
      unlinkCurseForge: unlink,
    });
    const updated = await packOf(ctx, pack.folder);
    return { folder: updated.folder, github: updated.github, curseforge: updated.curseforge };
  },
});

export const curseforgeExport = command({
  name: 'curseforge export',
  summary: 'Creates the CurseForge export of a version in a file, without sending it, to check it.',
  params: z.object({
    pack: packParam,
    version: versionParam,
    output: z.string().min(1).describe('Absolute path of the zip to create.'),
  }),
  kind: 'write',
  async run({ pack: ref, version, output }, ctx) {
    if (!isAbsolute(output)) throw new StudioError(t('cli.zipPathMustAbsolute'));
    const pack = await packOf(ctx, ref);
    return { output, ...(await ctx.service.exportCurseForge(pack.folder, version, output)) };
  },
  print: (r) =>
    t('cli.curseforgeProjectsAttachedFiles', {
      output: r.output,
      projects: r.projects,
      value: r.overrides.join(', ') || 'aucun',
    }),
});

export const curseforgePublish = command({
  name: 'curseforge publish',
  summary: 'Puts a version online on the modpack’s CurseForge project (it then goes through moderation).',
  description:
    'Export in CurseForge format (manifest.json, modlist.html, attached files), display name “<name>_V<N>.zip”, version notes in Markdown. Irreversible: show the publisher the version, its notes and the type (release, beta, alpha) first, and test it before. Refused if a mod of the profile doesn’t come from CurseForge. The server pack still has to be attached by hand on the site.',
  params: z.object({
    pack: packParam,
    version: versionParam,
    releaseType: z.enum(['release', 'beta', 'alpha']).optional().describe('Release type (release by default).'),
  }),
  kind: 'destructive',
  async run({ pack: ref, version, releaseType }, ctx) {
    const pack = await packOf(ctx, ref);
    const fileId = await ctx.service.publishToCurseForge(pack.folder, version, releaseType ?? 'release', (text) =>
      ctx.progress(text),
    );
    return {
      folder: pack.folder,
      version,
      fileId,
      url: pack.curseforge?.url ? `${pack.curseforge.url}/files/${fileId}` : null,
    };
  },
  print: (r) =>
    t('cli.vSentCurseforgeFile', { version: r.version, fileId: r.fileId, value: r.url ? `\n${r.url}` : '' }),
});

export const curseforgeVersions = command({
  name: 'curseforge versions',
  summary:
    'Versions of a modpack’s CurseForge project, newest first, with their status (in moderation, approved, rejected…).',
  description:
    'Every version of the linked project: those sent by the app (sentByApp) and those put online from the site. number: number given by the app, otherwise the “_V<N>” of the display name (null without a number). A number already on CurseForge can’t be published there again: the next version must be higher. Server packs are not listed.',
  params: z.object({ pack: packParam }),
  kind: 'read',
  async run({ pack: ref }, ctx) {
    const pack = await packOf(ctx, ref);
    if (!pack.curseforge) throw new StudioError(t('cli.isnTLinkedAny', { name: pack.name }));
    return { folder: pack.folder, versions: await ctx.service.curseForgeVersions(pack.folder) };
  },
  print: (r) =>
    r.versions.length
      ? r.versions
          .map(
            (v) =>
              `${v.number === null ? '—' : `V${v.number}`} : ${v.displayName || `fichier ${v.fileId}`}, ${v.label}${v.date ? `, ${v.date.slice(0, 10)}` : ''}${v.sentByApp ? t('cli.sentByApp') : ''}`,
          )
          .join('\n')
      : t('cli.hasNoVersionCurseforge', { folder: r.folder }),
});
