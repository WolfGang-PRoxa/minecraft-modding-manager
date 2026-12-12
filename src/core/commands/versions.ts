import { z } from 'zod';
import { StudioError } from '../studio/analyze';
import { findProfile, packOf, packParam, profileParam } from './refs';
import { command } from './registry';
import { t } from '../../shared/i18n';

const fileParam = z.string().min(1).describe('Name of the zip in the modpack folder (for example My_Pack-v3.zip).');

export const versionsCreate = command({
  name: 'versions create',
  summary: 'Creates a modpack’s next version by zipping a CurseForge profile.',
  description:
    'The player’s data (worlds, screenshots, logs…) and the modpack’s excluded files are not zipped. The version stays local until it is published (“publish plan” then “publish apply”). The profile becomes the modpack’s source (“profiles list” then compares its mods with the versions’).',
  params: z.object({
    pack: packParam,
    profile: profileParam,
    includeSaves: z.boolean().optional().describe('Include worlds (saves folder).'),
  }),
  kind: 'write',
  async run({ pack: ref, profile: profileRef, includeSaves }, ctx) {
    const pack = await packOf(ctx, ref);
    const profile = await findProfile(ctx, profileRef);
    const fileName = await ctx.service.zipInstance(
      pack.folder,
      profile.path,
      includeSaves ?? false,
      (done, total) => ctx.progress(t('cli.creatingZip'), done, total),
      ctx.signal,
    );
    return { folder: pack.folder, file: fileName, profile: profile.name };
  },
  print: ({ folder, file }) => t('cli.created', { file, folder }),
});

export const versionsDelete = command({
  name: 'versions delete',
  summary: 'Deletes a version: its zip goes to the Recycle Bin and its release is removed from GitHub.',
  description: 'Its number stays taken: the next version doesn’t reuse it.',
  params: z.object({ pack: packParam, version: z.number().int().positive().describe('Version number.') }),
  kind: 'destructive',
  async run({ pack: ref, version }, ctx) {
    const pack = await packOf(ctx, ref);
    const result = await ctx.service.deleteVersion(pack.folder, version);
    if (!result.ok) throw new StudioError(result.error);
    return { folder: pack.folder, version, releasesRemoved: result.done };
  },
  print: ({ folder, version }) => t('cli.vDeleted', { version, folder }),
});

export const versionsStrip = command({
  name: 'versions strip',
  summary: 'Removes from a modpack zip the files excluded in its settings (the zip is rewritten).',
  params: z.object({ pack: packParam, file: fileParam }),
  kind: 'destructive',
  async run({ pack: ref, file }, ctx) {
    const pack = await packOf(ctx, ref);
    const removed = await ctx.service.stripExcluded(
      pack.folder,
      file,
      (done, total) => ctx.progress(t('cli.rewritingZip'), done, total),
      ctx.signal,
    );
    return { folder: pack.folder, file, removed };
  },
  print: ({ file, removed }) => t('cli.filesRemovedFrom', { count: removed, file }),
});

export const versionsContents = command({
  name: 'versions contents',
  summary: 'Contents of a modpack zip: its mods (with their CurseForge project) and its files.',
  description: 'Without path, only top-level folders are detailed (number of files and size).',
  params: z.object({
    pack: packParam,
    file: fileParam,
    path: z.string().optional().describe('Only list the files under this folder (for example config).'),
  }),
  kind: 'read',
  async run({ pack: ref, file, path }, ctx) {
    const pack = await packOf(ctx, ref);
    const contents = await ctx.service.zipContents(pack.folder, file);
    const mods = contents.mods.map((m) => ({
      file: m.fileName,
      name: m.name,
      curseforgeProject: m.addonId,
      disabled: m.disabled,
      size: m.size,
    }));
    if (path) {
      const prefix =
        path
          .replace(/\\/g, '/')
          .replace(/^\/+|\/+$/g, '')
          .toLowerCase() + '/';
      return { mods, files: contents.files.filter((f) => f.path.toLowerCase().startsWith(prefix)) };
    }
    const folders = new Map<string, { files: number; size: number }>();
    for (const entry of contents.files) {
      const top = entry.path.includes('/') ? `${entry.path.split('/')[0]}/` : entry.path;
      const folder = folders.get(top) ?? { files: 0, size: 0 };
      folder.files++;
      folder.size += entry.size;
      folders.set(top, folder);
    }
    return { mods, files: [...folders].map(([name, info]) => ({ path: name, ...info })) };
  },
});

export const versionsFile = command({
  name: 'versions file',
  summary: 'Reads a text file from a modpack zip (configuration, script…), cut at 256 KB.',
  params: z.object({
    pack: packParam,
    file: fileParam,
    path: z.string().min(1).describe('Path of the file in the instance.'),
  }),
  kind: 'read',
  async run({ pack: ref, file, path }, ctx) {
    const pack = await packOf(ctx, ref);
    const preview = await ctx.service.previewZipEntry(pack.folder, file, path);
    if (preview.kind === 'text') return { path, text: preview.text, truncated: preview.truncated };
    if (preview.kind === 'image') return { path, kind: 'image' };
    return { path, kind: preview.kind };
  },
  print: (result) => result.text ?? t('cli.fileCanTShown', { path: result.path, kind: result.kind }),
});
