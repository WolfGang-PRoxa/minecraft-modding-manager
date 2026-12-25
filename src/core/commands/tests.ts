import { z } from 'zod';
import type { LogIssue, PlayerTestReport, ServerTestReport, StaticCheckReport } from '../../shared/studio';
import { describeIssue } from '../gameTests/logIssues';
import { MAX_TEST_PLAYERS } from '../gameTests/playerTest';
import { profileFor, target } from './refs';
import { command } from './registry';
import { t } from '../../shared/i18n';

const SEVERITY = { error: '✖', warning: '⚠', info: '·' } as const;

const playersParam = z
  .number()
  .int()
  .min(1)
  .max(MAX_TEST_PLAYERS)
  .optional()
  .describe(t('cmd.shared.p.players', { max: MAX_TEST_PLAYERS }, 'en'));

const backgroundParam = z
  .boolean()
  .optional()
  .describe(t('cmd.shared.p.background', undefined, 'en'));

const printFiles = (r: StaticCheckReport) =>
  [
    t('cli.modsChecked', { profile: r.profile, jars: r.jars }),
    ...(r.findings.filter((f) => f.severity !== 'info').length ? [] : [t('cli.noProblemFound')]),
    ...r.findings.map((f) => `  ${SEVERITY[f.severity]} ${f.message}\n      ${f.files.join(', ')}`),
  ].join('\n');

const printIssues = (title: string, issues: LogIssue[] | undefined) => {
  const errors = (issues ?? []).filter((i) => i.level === 'error');
  if (!issues?.length) return [];
  return [
    t('cli.errorsWarnings', { title, errors: errors.length, warnings: issues.length - errors.length }),
    ...errors.slice(0, 10).map((i) => `    ✖ ${describeIssue(i)}`),
  ];
};

const printServer = (r: ServerTestReport) =>
  [
    `${r.profile} — ${r.outcome === 'started' ? '✔' : '✖'} ${r.message} (${Math.round(r.durationMs / 1000)} s)`,
    ...(r.clientOnly.length ? [t('cli.leftOutClient', { join: r.clientOnly.join(', ') })] : []),
    ...(r.crashReport ? [t('cli.crashReport', { file: r.crashReport.file })] : []),
    ...printIssues(t('cli.serverLog'), r.logIssues),
    ...(r.outcome === 'started' ? [] : [t('cli.endLog'), ...r.logTail.slice(-20).map((l) => `    ${l}`)]),
  ].join('\n');

const printPlayers = (r: PlayerTestReport) =>
  [
    `${r.profile} — ${r.outcome === 'passed' ? '✔' : '✖'} ${r.message} (${Math.round(r.durationMs / 1000)} s)`,
    ...r.players.map(
      (p) =>
        `  ${p.outcome === 'played' ? '✔' : '✖'} ${p.name} : ${p.message}${p.crashReport ? t('cli.nCrashReport', { file: p.crashReport.file }) : ''}`,
    ),
    ...(r.server ? printIssues(t('cli.serverLog'), r.server.logIssues) : []),
    ...printIssues(t('cli.gameLog'), r.clientIssues),
    ...r.players
      .filter((p) => p.outcome !== 'played' && p.logTail.length)
      .flatMap((p) => [t('cli.endSLog', { name: p.name }), ...p.logTail.slice(-15).map((l) => `    ${l}`)]),
  ].join('\n');

export const testsCheck = command({
  name: 'tests check',
  summary:
    'Checks a profile’s files without starting the game: duplicates, dependencies missing or in the wrong version, incompatibilities, wrong loader.',
  description:
    'A few seconds. An error (error) almost always stops the game from starting: missing dependency, version refused by a mod (of Minecraft, of the loader or of another mod), declared incompatibility. The profile can be a trial copy (“<profile> (essai)”): that is the one to test before keeping a trial.',
  params: z.object(target),
  kind: 'read',
  async run({ pack, profile }, ctx) {
    return ctx.service.checkProfile(await profileFor(ctx, pack, profile));
  },
  print: printFiles,
});

export const testsServer = command({
  name: 'tests server',
  summary:
    'Starts a dedicated server with the profile’s mods all the way, then stops it: detects most incompatibilities.',
  description:
    'A few minutes, without a window or an account. The first time for a loader version, the server is downloaded (cached afterwards). Client-only mods are left out. outcome “started” = passed; otherwise, crashReport (description, suspected mods) and logTail explain the failure. logIssues: log errors even when it starts (many are harmless: compare with the original profile’s test). Doesn’t test client mods: tests players does.',
  params: z.object({
    ...target,
    timeoutMinutes: z
      .number()
      .int()
      .positive()
      .max(60)
      .optional()
      .describe('Time before giving up (15 minutes by default).'),
  }),
  kind: 'write',
  async run({ pack, profile, timeoutMinutes }, ctx) {
    return ctx.service.testServer(await profileFor(ctx, pack, profile), (text) => ctx.progress(text), {
      signal: ctx.signal,
      timeoutMs: timeoutMinutes ? timeoutMinutes * 60_000 : undefined,
    });
  },
  print: printServer,
});

export const testsPlayers = command({
  name: 'tests players',
  summary: 'Test game: the server starts, then real Minecraft clients (all the profile’s mods) join it and play.',
  description:
    'A few minutes. The players (Testeur1, Testeur2…) are offline clients, without an account, that only connect to the local test server; their windows are hidden, unless the modpack’s tests are not played in the background. Once connected, they are spread far from each other, at night, then we check that no game crashed or was disconnected. outcome “passed” = passed; “unavailable” = test not possible here (profile never started from CurseForge, not enough memory); otherwise players says who failed and why (crashReport, logTail). The server test is included.',
  params: z.object({
    ...target,
    players: playersParam,
    background: backgroundParam,
    playSeconds: z
      .number()
      .int()
      .min(10)
      .max(1800)
      .optional()
      .describe('Play time once everyone is connected (90 s by default).'),
  }),
  kind: 'write',
  async run({ pack, profile, players, background, playSeconds }, ctx) {
    return ctx.service.testPlayers(await profileFor(ctx, pack, profile), (text) => ctx.progress(text), {
      signal: ctx.signal,
      players,
      background,
      playMs: playSeconds ? playSeconds * 1000 : undefined,
    });
  },
  print: printPlayers,
});

export const testsAll = command({
  name: 'tests all',
  summary: 'All of a profile’s tests in a row: files, then a game with players (server included).',
  description: 'What the “Test everything” button does and what automatic updates do. A few minutes.',
  params: z.object({ ...target, players: playersParam, background: backgroundParam }),
  kind: 'write',
  async run({ pack, profile, players, background }, ctx) {
    return ctx.service.testAll(await profileFor(ctx, pack, profile), (text) => ctx.progress(text), {
      signal: ctx.signal,
      players,
      background,
    });
  },
  print: (r) => [r.files && printFiles(r.files), r.players && printPlayers(r.players)].filter(Boolean).join('\n\n'),
});
