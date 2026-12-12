import { z } from 'zod';
import { formatLoader } from '../../shared/format';
import type { ProfileState, ProfileView } from '../../shared/studio';
import { StudioError } from '../studio/analyze';
import { findProfile, packOf, packParam, profileParam } from './refs';
import { command } from './registry';
import { t } from '../../shared/i18n';

const STATE_LABELS: Record<ProfileState, string> = {
  get unlinked() {
    return t('cli.noModpack');
  },
  get 'no-version'() {
    return t('cli.modpackWithoutVersion');
  },
  get 'up-to-date'() {
    return t('cli.upDate2');
  },
  get older() {
    return t('cli.olderVersion');
  },
  get changed() {
    return t('cli.changedSinceLatestVersion');
  },
};

function describeProfile(p: ProfileView): string {
  const game = [p.minecraftVersion, formatLoader(p.modLoader), p.modCount !== null ? `${p.modCount} mods` : null]
    .filter(Boolean)
    .join(' · ');
  const pack = p.pack
    ? ` → ${p.pack.folder}${p.link === 'guessed' ? t('cli.guessedLink') : ''} : ${STATE_LABELS[p.state]}`
    : '';
  const origin = p.installedPack
    ? t('cli.installedAppV', { id: p.installedPack.id, version: p.installedPack.version })
    : p.curseforgeProjectId
      ? t('cli.curseforgeModpack')
      : '';
  const trial = p.trialOf ? t('cli.trialCopy') : p.trialPath ? t('cli.trialProgress') : '';
  return `${p.name} — ${game}${origin}${trial}${pack}`;
}

export const profilesList = command({
  name: 'profiles list',
  summary: 'The PC’s CurseForge profiles, sorted by folder as in CurseForge, each facing the modpack it comes from.',
  description:
    'state: unlinked (no modpack), no-version, up-to-date (same mods as the latest version), older (same mods as an older version), changed (its mods changed: enough to create the next version). link: saved (link saved) or guessed (deduced from mods or name; “packs link” saves it). curseforgeProjectId: the profile is an install of a CurseForge modpack. installedPack: installed by the app from GitHub.',
  params: z.object({
    folder: z.string().optional().describe('Only list this CurseForge folder (name, case ignored).'),
  }),
  kind: 'read',
  async run({ folder }, ctx) {
    const library = await ctx.service.library();
    if (library.error) throw new StudioError(library.error);
    const folders = folder
      ? library.folders.filter((f) => f.name.toLowerCase() === folder.trim().toLowerCase())
      : library.folders;
    if (folder && !folders.length) {
      throw new StudioError(
        t('cli.curseforgeFolderNotFound', { folder, join: library.folders.map((f) => f.name).join(', ') }),
      );
    }
    return { ...library, folders };
  },
  print: (library) =>
    [
      t('cli.instancesFolder', { instancesDir: library.instancesDir }),
      ...library.folders.flatMap((f) => [`\n${f.name}`, ...f.profiles.map((p) => `  ${describeProfile(p)}`)]),
      ...(library.packsWithoutProfile.length
        ? [t('cli.nmodpacksWithoutCurseforgeProfile', { join: library.packsWithoutProfile.join(', ') })]
        : []),
    ].join('\n'),
});

export const packsLink = command({
  name: 'packs link',
  summary: 'Links a modpack to the CurseForge profile its versions come from, or removes this link.',
  description:
    'Creating a version from a profile already makes the link. Useful to confirm a guessed link or change it.',
  params: z.object({
    pack: packParam,
    profile: profileParam.optional(),
    unlink: z.boolean().optional().describe('Remove the link.'),
  }),
  kind: 'write',
  async run({ pack: ref, profile: profileRef, unlink }, ctx) {
    if (!profileRef === !unlink) throw new StudioError(t('cli.giveEitherProfileUnlink'));
    const pack = await packOf(ctx, ref);
    const profile = profileRef ? await findProfile(ctx, profileRef) : null;
    await ctx.service.linkProfile(pack.folder, profile?.path ?? null);
    return { folder: pack.folder, profile: profile?.name ?? null };
  },
  print: ({ folder, profile }) =>
    profile ? t('cli.linkedProfile', { folder, profile }) : t('cli.noLongerLinkedProfile', { folder }),
});
