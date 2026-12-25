import { isAbsolute } from 'node:path';
import { z } from 'zod';
import { CONTENT_KINDS } from '../../shared/content';
import { formatLoader } from '../../shared/format';
import type { DisabledMod, PackView, VersionView } from '../../shared/studio';
import { StudioError } from '../studio/analyze';
import { findProfile, packOf, packParam } from './refs';
import { command, type CommandContext } from './registry';
import { t } from '../../shared/i18n';

const versionSummary = (v: VersionView) => ({
  number: v.number,
  file: v.fileName,
  size: v.size,
  minecraftVersion: v.analysis?.minecraftVersion ?? null,
  modLoader: formatLoader(v.analysis?.modLoader ?? null),
  modCount: v.analysis?.modCount ?? null,
  github: v.remote,
  error: v.error,
});

const settingsSummary = (pack: PackView) => ({
  exclude: pack.settings.exclude,
  disabledMods: pack.settings.disabledMods.map((m) => m.name ?? m.file),
  keepPlayerConfigs: pack.settings.keepPlayerConfigs,
});

export const packsList = command({
  name: 'packs list',
  summary: 'Lists the modpacks of the contents folder, with their latest version and its status on GitHub.',
  description:
    'The status on GitHub (published, create, update…) is only known once GitHub has been read: pass refresh to read it again.',
  params: z.object({ refresh: z.boolean().optional().describe('Read GitHub again before answering.') }),
  kind: 'read',
  async run({ refresh }, ctx) {
    const overview = await ctx.service.overview({ refreshRemote: refresh });
    return overview.packs.map((pack) => ({
      folder: pack.folder,
      id: pack.id,
      type: pack.type,
      name: pack.name,
      group: pack.group,
      versions: pack.versions.length,
      latest: pack.versions[0] ? versionSummary(pack.versions[0]) : null,
      nextVersion: pack.nextVersion,
      pendingZips: pack.pending.length,
      onlyOnGitHub: pack.remoteOnly.map((r) => r.tag),
      settings: settingsSummary(pack),
      errors: pack.errors,
    }));
  },
  print: (packs) =>
    packs.length
      ? packs
          .map((p) => {
            const latest = p.latest
              ? t('cli.vMods', {
                  number: p.latest.number,
                  value: p.latest.minecraftVersion ?? '?',
                  value2: p.latest.modLoader ?? '?',
                  value3: p.latest.modCount ?? '?',
                  github: p.latest.github,
                })
              : t('cli.noVersion');
            const extra = [p.pendingZips ? t('cli.zipsToOrganize', { count: p.pendingZips }) : '', ...p.errors].filter(
              Boolean,
            );
            const kind = p.type === 'modpack' ? '' : ` [${CONTENT_KINDS[p.type].label}]`;
            return `${p.name}${kind} (${p.folder}) — ${latest}${extra.length ? `\n  ⚠ ${extra.join('\n  ⚠ ')}` : ''}`;
          })
          .join('\n')
      : t('cli.noModpackFolder'),
});

export const packsShow = command({
  name: 'packs show',
  summary: 'Details a modpack: info, version settings, all its versions, their notes and their test results.',
  params: z.object({ pack: packParam }),
  kind: 'read',
  async run({ pack: ref }, ctx) {
    const pack = await packOf(ctx, ref);
    return {
      folder: pack.folder,
      dir: pack.dir,
      id: pack.id,
      name: pack.name,
      description: pack.description,
      group: pack.group,
      settings: pack.settings,
      nextVersion: pack.nextVersion,
      versions: pack.versions.map((v) => ({
        ...versionSummary(v),
        modifiedAt: v.modifiedAt,
        notes: v.notes,
        warnings: v.analysis?.warnings ?? [],
        changesOnGitHub: v.changes,
        excludedFilesInside: v.excluded,
        tests: v.tests,
      })),
      pendingZips: pack.pending,
      onlyOnGitHub: pack.remoteOnly,
      errors: pack.errors,
    };
  },
});

export const packsCreate = command({
  name: 'packs create',
  summary: 'Creates a modpack in the contents folder, optionally from a CurseForge profile (with its v1).',
  description:
    'Its published ID is derived from the name and never changes. With profile, the profile is zipped as v1 and becomes the modpack’s source; without, add a version afterwards with “versions create”.',
  params: z.object({
    name: z.string().min(1).describe('Display name of the modpack.'),
    profile: z.string().min(1).optional().describe('Source CurseForge profile (name, guid or path), zipped as v1.'),
    includeSaves: z.boolean().optional().describe('With profile: include worlds in v1.'),
  }),
  kind: 'write',
  async run({ name, profile: profileRef, includeSaves }, ctx) {
    if (!profileRef) return { folder: await ctx.service.createPack(name), file: null };
    const profile = await findProfile(ctx, profileRef);
    const { folder, fileName } = await ctx.service.createPackFromProfile(
      name,
      profile.path,
      includeSaves ?? false,
      (done, total) => ctx.progress(t('cli.creatingZip'), done, total),
      ctx.signal,
    );
    return { folder, file: fileName };
  },
  print: ({ folder, file }) => t('cli.modpackCreated', { folder, value: file ? ` (${file})` : '' }),
});

export const packsEdit = command({
  name: 'packs edit',
  summary: 'Changes a modpack’s display name or description.',
  params: z.object({
    pack: packParam,
    name: z.string().optional().describe('New display name.'),
    description: z.string().optional().describe('New description (simple Markdown).'),
  }),
  kind: 'write',
  async run({ pack: ref, name, description }, ctx) {
    const pack = await packOf(ctx, ref);
    await ctx.service.updatePackInfo(pack.folder, {
      name: name ?? pack.name,
      description: description ?? pack.description,
    });
    return { folder: pack.folder };
  },
  print: ({ folder }) => t('cli.infoSaved', { folder }),
});

export const packsGroup = command({
  name: 'packs group',
  summary: 'Puts a modpack or a content in a Studio group, or takes it out.',
  description:
    'A group is a subfolder of the Studio’s left column, in the section of its type (Resource packs, Mods…): contents of the same group are gathered there. Nothing moves on disk or for players. Without group (or empty): taken out of its group.',
  params: z.object({
    pack: packParam,
    group: z.string().optional().describe('Group name (“Mystical Agriculture 3D”); missing or empty to take it out.'),
  }),
  kind: 'write',
  async run({ pack: ref, group }, ctx) {
    const pack = await packOf(ctx, ref);
    return { folder: pack.folder, group: await ctx.service.setPackGroup(pack.folder, group ?? null) };
  },
  print: ({ folder, group }) => (group ? t('cli.putGroup', { folder, group }) : t('cli.noLongerGroup', { folder })),
});

/** Mods désignés par leur fichier ou leur projet CurseForge, retrouvés dans la dernière version du modpack. */
async function resolveMods(ctx: CommandContext, pack: PackView, refs: string[]): Promise<DisabledMod[]> {
  const latest = pack.versions[0];
  if (!latest) throw new StudioError(t('cli.modpackHasNoVersion'));
  const { mods } = await ctx.service.zipContents(pack.folder, latest.fileName);
  return refs
    .filter((ref) => ref.trim())
    .map((ref) => {
      const wanted = ref
        .trim()
        .toLowerCase()
        .replace(/\.disabled$/, '');
      const mod =
        mods.find((m) => String(m.addonId) === wanted) ??
        mods.find((m) => m.fileName.toLowerCase().replace(/\.disabled$/, '') === wanted) ??
        mods.find((m) => m.name?.toLowerCase() === wanted);
      if (!mod) throw new StudioError(t('cli.modNotFound', { fileName: latest.fileName, ref }));
      return { addonId: mod.addonId, file: mod.fileName.replace(/\.disabled$/i, ''), name: mod.name };
    });
}

export const packsSettings = command({
  name: 'packs settings',
  summary: 'Sets a modpack’s versions: excluded files, mods disabled for players, kept configurations.',
  description:
    'Each missing setting stays as it is; a given list replaces the old one (empty list, or empty value on the command line: remove everything). Excluded files apply to zips created afterwards, never to an existing zip (see “versions strip”). Disabled mods and keepPlayerConfigs go into the modpack.json of every version at the next publication.',
  params: z.object({
    pack: packParam,
    exclude: z
      .array(z.string())
      .optional()
      .describe('Paths from the instance root (folder = all its contents; wildcards *, ?, **/).'),
    disabledMods: z
      .array(z.string())
      .optional()
      .describe(
        'Installed mods disabled for players: file, CurseForge project or name, taken from the latest version.',
      ),
    keepPlayerConfigs: z.boolean().optional().describe('An update keeps the config files the player changed.'),
    backgroundTests: z
      .boolean()
      .optional()
      .describe('Test games are played in the background, their windows hidden (default); otherwise they open.'),
  }),
  kind: 'write',
  async run({ pack: ref, exclude, disabledMods, keepPlayerConfigs, backgroundTests }, ctx) {
    const pack = await packOf(ctx, ref);
    if (backgroundTests !== undefined) await ctx.service.setBackgroundTests(pack.folder, backgroundTests);
    const settings = {
      exclude: exclude ?? pack.settings.exclude,
      disabledMods: disabledMods ? await resolveMods(ctx, pack, disabledMods) : pack.settings.disabledMods,
      keepPlayerConfigs: keepPlayerConfigs ?? pack.settings.keepPlayerConfigs,
    };
    await ctx.service.updatePackSettings(pack.folder, settings);
    const saved = await packOf(ctx, pack.folder);
    return { ...saved.settings, backgroundTests: saved.backgroundTests };
  },
});

export const packsNotes = command({
  name: 'packs notes',
  summary: 'Writes a version’s notes (Markdown), shown to players and in the GitHub release.',
  params: z.object({
    pack: packParam,
    version: z.number().int().positive().describe('Version number (v3 → 3).'),
    notes: z.string().describe('Full text of the notes; empty to clear them.'),
  }),
  kind: 'write',
  async run({ pack: ref, version, notes }, ctx) {
    const pack = await packOf(ctx, ref);
    if (!pack.versions.some((v) => v.number === version)) {
      throw new StudioError(t('cli.hasNoV', { folder: pack.folder, version }));
    }
    await ctx.service.setNotes(pack.folder, version, notes);
    return { folder: pack.folder, version };
  },
  print: ({ folder, version }) => t('cli.notesVSaved', { version, folder }),
});

export const packsCover = command({
  name: 'packs cover',
  summary: 'Changes a modpack’s image (png, jpg or webp, 16:9 recommended), or removes it.',
  params: z.object({
    pack: packParam,
    file: z.string().optional().describe('Absolute path of the new image.'),
    remove: z.boolean().optional().describe('Remove the image.'),
  }),
  kind: 'write',
  async run({ pack: ref, file, remove }, ctx) {
    if (!file === !remove) throw new StudioError(t('cli.giveEitherFileRemove'));
    if (file && !isAbsolute(file)) throw new StudioError(t('cli.imagePathMustAbsolute'));
    const pack = await packOf(ctx, ref);
    await ctx.service.setCover(pack.folder, file ?? null);
    return { folder: pack.folder, cover: file ? t('cli.changed') : t('cli.removed2') };
  },
  print: ({ folder, cover }) => t('cli.image', { folder, cover }),
});

export const packsDelete = command({
  name: 'packs delete',
  summary: 'Deletes a modpack: its folder goes to the Recycle Bin and all its releases are removed from GitHub.',
  description: 'Irreversible on GitHub. The original CurseForge profile is never touched.',
  params: z.object({ pack: packParam }),
  kind: 'destructive',
  async run({ pack: ref }, ctx) {
    const pack = await packOf(ctx, ref);
    const result = await ctx.service.deletePack(pack.folder);
    if (!result.ok) throw new StudioError(result.error);
    return { folder: pack.folder, releasesRemoved: result.done };
  },
  print: ({ folder, releasesRemoved }) => t('cli.packDeleted', { folder, count: releasesRemoved }),
});
