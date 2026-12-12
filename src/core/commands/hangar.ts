// Hangar (plugins Paper) : clé du publieur, lien d'un plugin avec son projet, versions du projet, mise en ligne.
import { z } from 'zod';
import { hangarAuthStatus } from '../hangar';
import { StudioError } from '../studio/analyze';
import { packOf } from './refs';
import { command } from './registry';
import { t } from '../../shared/i18n';

const pluginParam = z
  .string()
  .min(1)
  .describe('The plugin: its folder name, published ID or display name (case is ignored).');

export const hangarStatus = command({
  name: 'hangar status',
  summary: 'Says whether the Hangar API key is available and accepted, and which account it belongs to.',
  description: 'Never shows it. It is saved in the app (Settings → Hangar account), not by a command.',
  params: z.object({}),
  kind: 'read',
  run: () => hangarAuthStatus({ dotenvDir: process.cwd() }),
  print: (s) =>
    !s.source
      ? t('cli.hangarKeyMissing')
      : t('cli.hangarKey', {
          value:
            s.source === 'saved'
              ? t('cli.savedApp')
              : s.source === 'env'
                ? t('cli.source.env')
                : t('cli.source.dotenv'),
          value2: s.valid
            ? t('cli.acceptedAccount', { value: s.username ?? '?' })
            : s.valid === false
              ? t('cli.refused')
              : t('cli.notChecked'),
          value3: s.error ? ` (${s.error})` : '',
        }),
});

export const hangarLink = command({
  name: 'hangar link',
  summary: 'Links a plugin to its Hangar project (page address or project name), or removes this link.',
  description: 'The project is created once on hangar.papermc.io.',
  params: z.object({
    pack: pluginParam,
    project: z.string().min(1).optional().describe('Address (hangar.papermc.io/<author>/<project>) or project name.'),
    unlink: z.boolean().optional().describe('Remove the link.'),
  }),
  kind: 'write',
  async run({ pack: ref, project, unlink }, ctx) {
    if (!project === !unlink) throw new StudioError(t('cli.giveProjectOrUnlink'));
    const pack = await packOf(ctx, ref);
    if (unlink) {
      await ctx.service.updatePublishTargets(pack.folder, { unlinkHangar: true });
      return { folder: pack.folder, project: null };
    }
    return { folder: pack.folder, project: await ctx.service.linkHangar(pack.folder, project!) };
  },
  print: (r) =>
    r.project
      ? t('cli.linkedHangarProject', {
          folder: r.folder,
          owner: r.project.owner,
          slug: r.project.slug,
          url: r.project.url,
        })
      : t('cli.noLongerLinkedHangar', { folder: r.folder }),
});

export const hangarVersions = command({
  name: 'hangar versions',
  summary: 'Versions of a plugin’s Hangar project, with the matching local version.',
  params: z.object({ pack: pluginParam }),
  kind: 'read',
  async run({ pack: ref }, ctx) {
    const pack = await packOf(ctx, ref);
    if (!pack.hangar) throw new StudioError(t('cli.isnTLinkedAny2', { name: pack.name }));
    return { folder: pack.folder, versions: await ctx.service.hangarVersions(pack.folder) };
  },
  print: (r) =>
    r.versions.length
      ? r.versions
          .map((v) =>
            t('cli.channel', {
              name: v.name,
              channel: v.channel,
              value: v.date ? `, ${v.date.slice(0, 10)}` : '',
              value2: v.sentByApp ? t('cli.sentByApp') : '',
            }),
          )
          .join('\n')
      : t('cli.hasNoVersionHangar', { folder: r.folder }),
});

export const hangarPublish = command({
  name: 'hangar publish',
  summary: 'Puts a version of a plugin online on its Hangar project, for Paper.',
  description:
    'The jar, with its Minecraft versions (content minecraft if its api-version isn’t enough) and its notes, in the Release channel (Snapshot with releaseType beta or alpha). Irreversible: show the publisher the version and its notes first.',
  params: z.object({
    pack: pluginParam,
    version: z.string().min(1).describe('Version declared by plugin.yml (“2.1.0”).'),
    releaseType: z.enum(['release', 'beta', 'alpha']).optional().describe('Release (default) or Snapshot.'),
  }),
  kind: 'destructive',
  async run({ pack: ref, version, releaseType }, ctx) {
    const pack = await packOf(ctx, ref);
    const result = await ctx.service.publishToHangar(pack.folder, version, releaseType ?? 'release', (text) =>
      ctx.progress(text),
    );
    return {
      folder: pack.folder,
      version: result.version,
      url: pack.hangar ? `${pack.hangar.url}/versions/${encodeURIComponent(result.version)}` : null,
    };
  },
  print: (r) => [t('cli.versionPublishedHangar', { version: r.version }), ...(r.url ? [r.url] : [])].join('\n'),
});
