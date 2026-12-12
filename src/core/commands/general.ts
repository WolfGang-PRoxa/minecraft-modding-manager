import { z } from 'zod';
import { curseForgeAuthStatus } from '../curseforgeAuth';
import { command } from './registry';
import { t } from '../../shared/i18n';

export const status = command({
  name: 'status',
  summary: 'Overall status: contents folder, GitHub sign-in, modpacks, what is waiting to be organized or published.',
  description: 'Call first. refresh reads GitHub again (otherwise the GitHub state may be “unchecked”).',
  params: z.object({ refresh: z.boolean().optional().describe('Read GitHub again.') }),
  kind: 'read',
  async run({ refresh }, ctx) {
    const overview = await ctx.service.overview({ refreshRemote: refresh });
    const { github } = overview;
    return {
      workspaceDir: overview.settings.workspaceDir,
      workspaceExists: overview.workspaceExists,
      repo: github.repo,
      github: {
        state: github.state,
        login: github.login,
        canPush: github.canPush,
        private: github.repoPrivate,
        error: github.error,
      },
      packs: overview.packs.length,
      packsWithErrors: overview.packs.filter((p) => p.errors.length).map((p) => p.folder),
      zipsToRange: overview.toRange,
      strayZips: overview.strayZips,
      packsOnlyOnGitHub: overview.orphanPacks.map((o) => o.name),
      toPublish: overview.plan ? overview.plan.actions.length : null,
      busyElsewhere: ctx.service.otherProcessTask,
    };
  },
  print: (s) =>
    [
      t('cli.contentsFolder', {
        value: s.workspaceDir ?? t('cli.notChosen'),
        value2: s.workspaceDir && !s.workspaceExists ? t('cli.notFound') : '',
      }),
      t('cli.github2', {
        repo: s.repo,
        state: s.github.state,
        value: s.github.login ? ` (${s.github.login})` : '',
        value2: s.github.error ? ` · ${s.github.error}` : '',
      }),
      `${t('cli.contents', { count: s.packs })}${s.zipsToRange ? ` · ${t('cli.zipsToOrganize', { count: s.zipsToRange })}` : ''}${s.toPublish !== null ? ` · ${t('cli.changesToPublish', { count: s.toPublish })}` : ''}`,
      ...(s.busyElsewhere ? [t('cli.busyElsewhere', { busyElsewhere: s.busyElsewhere })] : []),
    ].join('\n'),
});

export const journal = command({
  name: 'journal',
  summary: 'Latest write operations (app, command line, Claude), most recent first.',
  params: z.object({
    limit: z.number().int().positive().max(500).optional().describe('Number of entries (20 by default).'),
  }),
  kind: 'read',
  run: ({ limit }, ctx) => ctx.service.recentOperations(limit ?? 20),
  print: (entries) =>
    entries.length
      ? entries
          .map(
            (e) =>
              `${e.at.slice(0, 16).replace('T', ' ')} ${e.ok ? '✔' : '✖'} ${e.operation} — ${e.source}${e.detail ? ` · ${e.detail}` : ''}${e.error ? ` · ${e.error}` : ''}`,
          )
          .join('\n')
      : t('cli.noOperationRecorded'),
});

const SOURCES = {
  get saved() {
    return t('cli.source.saved');
  },
  get env() {
    return t('cli.source.env');
  },
  get dotenv() {
    return t('cli.source.dotenv');
  },
} as const;

export const curseforgeStatus = command({
  name: 'curseforge status',
  summary: 'Says whether the CurseForge API key and the author token are available and accepted by CurseForge.',
  description:
    'Never shows them. They are saved in the app (Settings → CurseForge account), not by a command. The key is used to look for mod updates; the token, to put files online on CurseForge.',
  params: z.object({}),
  kind: 'read',
  run: () => curseForgeAuthStatus({ dotenvDir: process.cwd() }),
  print: (status) =>
    (['apiKey', 'uploadToken'] as const)
      .map((kind) => {
        const s = status[kind];
        const label = t(kind === 'apiKey' ? 'cli.curseforgeKey' : 'cli.curseforgeToken');
        if (!s.source) return t('cli.labelValue', { label, value: t(`cli.authState.${kind}.missing`) });
        const verdict = t(
          `cli.authState.${kind}.${s.valid ? 'accepted' : s.valid === false ? 'refused' : 'unchecked'}`,
        );
        return `${t('cli.labelValue', { label, value: `${SOURCES[s.source]}, ${verdict}` })}${s.error ? ` (${s.error})` : ''}`;
      })
      .join('\n'),
});
