// Modrinth : jeton du publieur, lien d'un mod avec son projet, versions du projet, mise en ligne d'une version.
import { z } from 'zod';
import { modrinthAuthStatus } from '../modrinth';
import { StudioError } from '../studio/analyze';
import { packOf } from './refs';
import { command } from './registry';
import { t } from '../../shared/i18n';

const modParam = z
  .string()
  .min(1)
  .describe('The mod: its folder name, published ID or display name (case is ignored).');

export const modrinthStatus = command({
  name: 'modrinth status',
  summary: 'Says whether the Modrinth token is available and accepted, and which account it belongs to.',
  description: 'Never shows it. It is saved in the app (Settings → Modrinth account), not by a command.',
  params: z.object({}),
  kind: 'read',
  run: () => modrinthAuthStatus({ dotenvDir: process.cwd() }),
  print: (s) =>
    !s.source
      ? t('cli.modrinthTokenMissing')
      : t('cli.modrinthToken', {
          value:
            s.source === 'saved'
              ? t('cli.source.saved')
              : s.source === 'env'
                ? t('cli.source.env')
                : t('cli.source.dotenv'),
          value2: s.valid
            ? t('cli.acceptedAccount2', { value: s.username ?? '?' })
            : s.valid === false
              ? t('cli.refused2')
              : t('cli.notChecked2'),
          value3: s.error ? ` (${s.error})` : '',
        }),
});

export const modrinthLink = command({
  name: 'modrinth link',
  summary: 'Links a mod to its Modrinth project (page address, slug or ID), or removes this link.',
  description:
    'The project is created once on the Modrinth site. Versions put online from the site are recognised by their file names.',
  params: z.object({
    pack: modParam,
    project: z.string().min(1).optional().describe('Address (modrinth.com/mod/…), slug or project ID.'),
    unlink: z.boolean().optional().describe('Remove the link.'),
  }),
  kind: 'write',
  async run({ pack: ref, project, unlink }, ctx) {
    if (!project === !unlink) throw new StudioError(t('cli.giveProjectOrUnlink'));
    const pack = await packOf(ctx, ref);
    if (unlink) {
      await ctx.service.updatePublishTargets(pack.folder, { unlinkModrinth: true });
      return { folder: pack.folder, project: null };
    }
    return { folder: pack.folder, project: await ctx.service.linkModrinth(pack.folder, project!) };
  },
  print: (r) =>
    r.project
      ? t('cli.linkedModrinthProject', { folder: r.folder, slug: r.project.slug, url: r.project.url })
      : t('cli.noLongerLinkedModrinth', { folder: r.folder }),
});

export const modrinthVersions = command({
  name: 'modrinth versions',
  summary: 'Versions of a mod’s Modrinth project, newest first, with the matching local version.',
  params: z.object({ pack: modParam }),
  kind: 'read',
  async run({ pack: ref }, ctx) {
    const pack = await packOf(ctx, ref);
    if (!pack.modrinth) throw new StudioError(t('cli.isnTLinkedAny3', { name: pack.name }));
    return { folder: pack.folder, versions: await ctx.service.modrinthVersions(pack.folder) };
  },
  print: (r) =>
    r.versions.length
      ? r.versions
          .map(
            (v) =>
              `${v.versionNumber} : ${v.name}, ${v.status}${v.date ? `, ${v.date.slice(0, 10)}` : ''}${v.version ? ` → ${v.version}` : ''}${v.sentByApp ? t('cli.sentByApp') : ''}`,
          )
          .join('\n')
      : t('cli.hasNoVersionModrinth', { folder: r.folder }),
});

export const modrinthPublish = command({
  name: 'modrinth publish',
  summary: 'Puts a version of a mod online on its Modrinth project.',
  description:
    'Its jars, named “<name> <version>”, number = jar version, with its Minecraft versions, its loaders, its notes and its required dependencies whose ID is also a Modrinth project (fabric-api…). Visible right away if the project is approved: show the publisher the version and its notes first. Only a version newer than the ones already sent is accepted.',
  params: z.object({
    pack: modParam,
    version: z.string().min(1).describe('Version declared by the jar (“1.2.0-26.3”).'),
    releaseType: z.enum(['release', 'beta', 'alpha']).optional().describe('Release type (release by default).'),
  }),
  kind: 'destructive',
  async run({ pack: ref, version, releaseType }, ctx) {
    const pack = await packOf(ctx, ref);
    const result = await ctx.service.publishModToModrinth(pack.folder, version, releaseType ?? 'release', (text) =>
      ctx.progress(text),
    );
    return {
      folder: pack.folder,
      version,
      ...result,
      url: pack.modrinth ? `${pack.modrinth.url}/version/${result.versionId}` : null,
    };
  },
  print: (r) =>
    [
      t('cli.versionPublishedModrinth', { version: r.version }),
      ...(r.unknownDependencies.length
        ? [t('cli.dependenciesNotFoundModrinth', { join: r.unknownDependencies.join(', ') })]
        : []),
      ...(r.url ? [r.url] : []),
    ].join('\n'),
});
