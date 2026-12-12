// Les contenus du Studio qui ne sont pas des modpacks : mods (dossier lié où leur projet dépose ses jars), packs de
// ressources et shaders (dossier du pack en cours de création, ou zips) ; versions, notes, CurseForge.
import { isAbsolute } from 'node:path';
import { z } from 'zod';
import type { PackView } from '../../shared/studio';
import { StudioError } from '../studio/analyze';
import { CONTENT_KINDS, type ContentKind } from '../../shared/content';
import { packOf } from './refs';
import { command, type CommandContext } from './registry';
import { formatList, t } from '../../shared/i18n';

const modParam = z
  .string()
  .min(1)
  .describe('The content (mod, resource pack, shader): its folder name, published ID or display name.');
const modVersionParam = z
  .string()
  .min(1)
  .describe(
    'Version: the jar’s for a mod (“1.2.0-26.3”), the number for a resource pack or a shader (“3”), as shown by “content versions”.',
  );

/** Un contenu qui n'est pas un modpack ; `kinds` : ceux acceptés par la commande. */
async function modOf(
  ctx: CommandContext,
  ref: string,
  kinds: ContentKind[] = ['mod', 'resourcepack', 'shader', 'plugin'],
): Promise<PackView> {
  const pack = await packOf(ctx, ref);
  if (!kinds.includes(pack.type)) {
    throw new StudioError(
      t('cli.wrongKind', {
        folder: pack.folder,
        label: CONTENT_KINDS[pack.type].label,
        kinds: formatList(
          kinds.map((k) => CONTENT_KINDS[k].plural),
          'disjunction',
        ),
      }),
    );
  }
  return pack;
}

export const contentCreate = command({
  name: 'content create',
  summary: 'Creates a mod, a resource pack or a shader in the contents folder.',
  description:
    'Mod (type mod): from the folder where its project drops its jars (releases, build/libs…), which stays linked; name, ID, description and icon come from the latest jar, and only its version is imported unless versions is given. Resource pack (resourcepack) or shader: from the folder of the pack being made (which stays linked, and whose v1 is zipped) or from a zip (copied as v1). The source folder is never changed.',
  params: z.object({
    source: z.string().min(1).describe('Absolute path: jars folder of a mod or a plugin, folder or zip of a pack.'),
    type: z.enum(['mod', 'resourcepack', 'shader', 'plugin']).optional().describe('Content type (mod by default).'),
    versions: z.array(z.string().min(1)).optional().describe('Mod: versions to import; the latest by default.'),
  }),
  kind: 'write',
  async run({ source, type, versions }, ctx) {
    if (!isAbsolute(source)) throw new StudioError(t('cli.giveAbsolutePath'));
    const kind = type ?? 'mod';
    const folder =
      kind === 'mod' || kind === 'plugin'
        ? await ctx.service.createModFromSource(source, versions, kind)
        : await ctx.service.createPackContent(kind, source);
    return { folder, type: kind };
  },
  print: (r) =>
    t('cli.contentCreated', {
      label: CONTENT_KINDS[r.type].label.replace(/^./, (c) => c.toUpperCase()),
      folder: r.folder,
    }),
});

export const contentZip = command({
  name: 'content zip',
  summary: 'Zips the linked folder of a resource pack or a shader as its next version.',
  params: z.object({ pack: modParam }),
  kind: 'write',
  async run({ pack: ref }, ctx) {
    const pack = await modOf(ctx, ref, ['resourcepack', 'shader']);
    return { folder: pack.folder, number: await ctx.service.zipContentVersion(pack.folder) };
  },
  print: (r) => t('cli.vCreatedFolder', { number: r.number, folder: r.folder }),
});

export const contentMinecraft = command({
  name: 'content minecraft',
  summary: 'Gives the Minecraft versions of a resource pack, a shader or a plugin.',
  description:
    'They replace the file’s (pack.mcmeta, a plugin’s api-version, which is only the oldest targeted); an empty list goes back to the file’s. A shader doesn’t declare them. CurseForge, Modrinth and Hangar require them.',
  params: z.object({
    pack: modParam,
    versions: z.array(z.string().min(1)).describe('Minecraft versions (“26.3”).'),
  }),
  kind: 'write',
  async run({ pack: ref, versions }, ctx) {
    const pack = await modOf(ctx, ref, ['resourcepack', 'shader', 'plugin']);
    return { folder: pack.folder, versions: await ctx.service.setMinecraftVersions(pack.folder, versions) };
  },
  print: (r) =>
    r.versions.length
      ? t('cli.minecraft', { folder: r.folder, join: r.versions.join(', ') })
      : t('cli.versionsReadZip', { folder: r.folder }),
});

export const contentVersions = command({
  name: 'content versions',
  summary:
    'Versions of a mod, a resource pack or a shader (status on GitHub and CurseForge), and for a mod those of its linked folder to import.',
  params: z.object({ pack: modParam }),
  kind: 'read',
  async run({ pack: ref }, ctx) {
    const pack = await modOf(ctx, ref);
    const available = pack.source && pack.type === 'mod' ? await ctx.service.availableModVersions(pack.folder) : [];
    return {
      folder: pack.folder,
      source: pack.source,
      versions: pack.contentVersions.map((v) => ({
        version: v.version,
        files: v.files.map((f) => ({
          file: f.fileName,
          loaders: f.loaders,
          minecraftVersions: f.minecraftVersions,
          side: f.side,
          dependencies: f.dependencies,
        })),
        github: v.remote,
        curseforgeFileId: v.curseforgeFileId,
        notes: v.notes,
      })),
      toImport: available.map((v) => ({ version: v.version, files: v.files.map((f) => f.fileName) })),
      errors: pack.errors,
    };
  },
  print: (r) =>
    [
      ...r.versions.map((v) =>
        t('cli.github', {
          version: v.version,
          join: v.files.map((f) => f.file).join(', '),
          github: v.github,
          value: v.curseforgeFileId ? t('cli.curseforgeFile', { curseforgeFileId: v.curseforgeFileId }) : '',
        }),
      ),
      ...(r.versions.length ? [] : [t('cli.noVersionStudio')]),
      ...(r.toImport.length
        ? [t('cli.import', { source: r.source, join: r.toImport.map((v) => v.version).join(', ') })]
        : []),
      ...r.errors.map((e) => `⚠ ${e}`),
    ].join('\n'),
});

export const contentImport = command({
  name: 'content import',
  summary: 'Copies versions from a mod’s linked folder into the Studio (by default the latest one missing).',
  params: z.object({
    pack: modParam,
    versions: z.array(z.string().min(1)).optional().describe('Versions to import.'),
  }),
  kind: 'write',
  async run({ pack: ref, versions }, ctx) {
    const pack = await modOf(ctx, ref, ['mod', 'plugin']);
    return { folder: pack.folder, imported: await ctx.service.importModVersions(pack.folder, versions) };
  },
  print: (r) => t('cli.importedInto', { folder: r.folder, join: r.imported.join(', ') }),
});

export const contentSource = command({
  name: 'content source',
  summary: 'Links a content to its folder (a mod’s jars, the folder of a pack being made), or removes this link.',
  params: z.object({
    pack: modParam,
    source: z.string().min(1).optional().describe('Absolute path of the folder.'),
    unlink: z.boolean().optional().describe('Remove the link.'),
  }),
  kind: 'write',
  async run({ pack: ref, source, unlink }, ctx) {
    if (!source === !unlink) throw new StudioError(t('cli.giveSourceOrUnlink'));
    if (source && !isAbsolute(source)) throw new StudioError(t('cli.giveAbsolutePathFolder'));
    const pack = await modOf(ctx, ref);
    await ctx.service.linkModSource(pack.folder, source ?? null);
    return { folder: pack.folder, source: source ?? null };
  },
  print: (r) =>
    r.source
      ? t('cli.takesVersions', { folder: r.folder, source: r.source })
      : t('cli.noLongerLinkedAny', { folder: r.folder }),
});

export const contentNotes = command({
  name: 'content notes',
  summary: 'Writes the notes of a content version (Markdown), shown in the GitHub release, on CurseForge and Modrinth.',
  params: z.object({
    pack: modParam,
    version: modVersionParam,
    notes: z.string().describe('Full text of the notes; empty to clear them.'),
  }),
  kind: 'write',
  async run({ pack: ref, version, notes }, ctx) {
    const pack = await modOf(ctx, ref);
    if (!pack.contentVersions.some((v) => v.version === version))
      throw new StudioError(t('engine.noVersion2', { folder: pack.folder, version }));
    await ctx.service.setNotes(pack.folder, version, notes);
    return { folder: pack.folder, version };
  },
  print: (r) => t('cli.notesVersionSaved', { version: r.version, folder: r.folder }),
});

export const contentDelete = command({
  name: 'content delete',
  summary:
    'Deletes a content version: its files go to the Recycle Bin, its release is removed from GitHub. Its CurseForge and Modrinth files stay.',
  params: z.object({ pack: modParam, version: modVersionParam }),
  kind: 'destructive',
  async run({ pack: ref, version }, ctx) {
    const pack = await modOf(ctx, ref);
    const result = await ctx.service.deleteModVersion(pack.folder, version);
    if (!result.ok) throw new StudioError(result.error);
    return { folder: pack.folder, version, releasesRemoved: result.done };
  },
  print: (r) =>
    t('cli.versionDeleted', {
      version: r.version,
      folder: r.folder,
      value: r.releasesRemoved ? t('cli.releaseRemovedGithub') : '',
    }),
});

export const contentCurseforge = command({
  name: 'content curseforge',
  summary:
    'Puts a version of a mod, a resource pack or a shader online on its CurseForge project (it then goes through moderation). Not plugins.',
  description:
    'Each file is sent (named like the jar without “.jar” for a mod, “<name> v<N>” for a pack), with its Minecraft versions, its loader, its side (client, server) and its required dependencies whose ID is also a CurseForge project (fabric-api…). Irreversible: show the publisher the version, its notes and the type first. Only a version newer than the ones already sent is accepted. The project is linked with “curseforge link”.',
  params: z.object({
    pack: modParam,
    version: modVersionParam,
    releaseType: z.enum(['release', 'beta', 'alpha']).optional().describe('Release type (release by default).'),
  }),
  kind: 'destructive',
  async run({ pack: ref, version, releaseType }, ctx) {
    const pack = await modOf(ctx, ref);
    const result = await ctx.service.publishModToCurseForge(pack.folder, version, releaseType ?? 'release', (text) =>
      ctx.progress(text),
    );
    return {
      folder: pack.folder,
      version,
      ...result,
      url: pack.curseforge?.url ? `${pack.curseforge.url}/files/${result.fileIds[0]}` : null,
    };
  },
  print: (r) =>
    [
      t('cli.versionSentCurseforgeFile', { version: r.version, join: r.fileIds.join(', ') }),
      ...(r.unknownDependencies.length
        ? [t('cli.dependenciesNotFoundCurseforge', { join: r.unknownDependencies.join(', ') })]
        : []),
      ...(r.url ? [r.url] : []),
    ].join('\n'),
});
