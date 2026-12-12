// `mpm` : les commandes du moteur en ligne de commande, et le serveur MCP (`mpm mcp`) qui les donne à Claude Code.
//
//   mpm                        liste des commandes
//   mpm <commande> --help      aide d'une commande
//   mpm packs list             exemple ; --json pour une sortie lisible par un programme
//   mpm organize | mpm publish rangement et publication avec aperçu et confirmation (alias : ranger, publier)
//   mpm mcp                    serveur MCP (stdio)
//
// Options communes : --dir <dossier des contenus>, --repo <propriétaire/dépôt>, --yes (pas de confirmation), --json.
// Depuis le dépôt : npm run mpm -- <commande>. Dans l'application installée : mpm.cmd, à côté de l'exécutable.
import { createInterface } from 'node:readline/promises';
import { z } from 'zod';
import { version } from '../../package.json';
import { APP_NAME } from '../shared/config';
import { parseRepo } from '../shared/repo';
import { COMMANDS } from '../core/commands';
import { createCommandRuntime } from '../core/commands/context';
import { printPlan } from '../core/commands/publish';
import type { Command, CommandContext } from '../core/commands/registry';
import { setCurseForgeApiOverride } from '../core/curseforgeAuth';
import { setModrinthApiOverride } from '../core/modrinth';
import { setHangarApiOverride } from '../core/hangar';
import { setGitHubApiOverride } from '../core/githubEnv';
import { describeError, StudioError } from '../core/studio/analyze';
import { startMcpServer } from '../mcp/server';
import { initLanguage } from '../core/settings';
import { language, t, translateFromEnglish } from '../shared/i18n';
import { commandHelp, parseParams } from './args';

const GLOBAL_FLAGS = new Set(['--json', '--yes', '-y', '--help', '-h']);
const GLOBAL_VALUES = new Set(['--dir', '--repo']);

interface Globals {
  json: boolean;
  yes: boolean;
  help: boolean;
  dir?: string;
  repo?: string;
}

function splitGlobals(argv: string[]): { globals: Globals; rest: string[] } {
  const globals: Globals = { json: false, yes: false, help: false };
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const [name, inline] = argv[i].split(/=(.*)/s, 2);
    if (GLOBAL_FLAGS.has(name)) {
      if (name === '--json') globals.json = true;
      else if (name === '--yes' || name === '-y') globals.yes = true;
      else globals.help = true;
    } else if (GLOBAL_VALUES.has(name)) {
      const value = inline ?? argv[++i];
      if (value === undefined) throw new StudioError(t('cli.expectsValue', { name }));
      globals[name === '--dir' ? 'dir' : 'repo'] = value;
    } else rest.push(argv[i]);
  }
  return { globals, rest };
}

/** Anciens noms français, gardés comme alias. */
const ALIASES: Record<string, string> = { ranger: 'organize', publier: 'publish' };

/** La commande dont le nom correspond au plus grand nombre de mots en tête des arguments. */
function findCommand(args: string[]): { command: Command; rest: string[] } | null {
  for (let words = Math.min(3, args.length); words > 0; words--) {
    const name = args.slice(0, words).join(' ');
    const command = COMMANDS.find((c) => c.name === name);
    if (command) return { command, rest: args.slice(words) };
  }
  return null;
}

function mainHelp(): string {
  const width = Math.max(...COMMANDS.map((c) => c.name.length)) + 2;
  return [
    t('cli.help.title', { app: APP_NAME, version }),
    '',
    ...COMMANDS.map((c) => `  ${c.name.padEnd(width)}${translateFromEnglish(c.summary)}`),
    '',
    `  ${'organize'.padEnd(width)}${t('cli.help.organize')}`,
    `  ${'publish'.padEnd(width)}${t('cli.help.publish')}`,
    `  ${'mcp'.padEnd(width)}${t('cli.help.mcp')}`,
    '',
    t('cli.help.globalOptions'),
    t('cli.help.commandHelp'),
  ].join('\n');
}

async function confirm(question: string, globals: Globals): Promise<boolean> {
  if (globals.yes) return true;
  if (!process.stdin.isTTY) throw new StudioError(`${question} ${t('cli.addYes')}`);
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  try {
    return /^(o|oui|y|yes)$/i.test((await rl.question(`${question} ${t('cli.yesNo')} `)).trim());
  } finally {
    rl.close();
  }
}

/** Avancement sur stderr (stdout reste au résultat), au plus toutes les 100 ms. */
function progressPrinter(): { progress: CommandContext['progress']; end(): void } {
  let last = 0;
  let shown = false;
  return {
    progress(message, done, total) {
      if (!process.stderr.isTTY) return;
      const now = Date.now();
      if (now - last < 100 && !(total && done === total)) return;
      last = now;
      const ratio = total ? Math.min(1, (done ?? 0) / total) : null;
      const bar =
        ratio === null ? '' : ` ${'█'.repeat(Math.round(ratio * 24)).padEnd(24, '░')} ${Math.round(ratio * 100)} %`;
      process.stderr.write(`\r${message.slice(0, 40).padEnd(40)}${bar}   `);
      shown = true;
    },
    end() {
      if (shown) process.stderr.write('\n');
      shown = false;
    },
  };
}

function output(result: unknown, command: Command | null, globals: Globals): void {
  if (globals.json) process.stdout.write(JSON.stringify({ ok: true, result: result ?? null }, null, 2) + '\n');
  else if (command?.print) process.stdout.write(command.print(result as never) + '\n');
  else if (typeof result === 'string') process.stdout.write(result + '\n');
  else process.stdout.write(JSON.stringify(result ?? null, null, 2) + '\n');
}

async function run(
  command: Command,
  raw: Record<string, unknown>,
  runtime: Runtime,
  globals: Globals,
): Promise<unknown> {
  const parsed = command.params.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => t('cli.labelValue', { label: i.path.join('.') || t('cli.parameters'), value: i.message }))
      .join(t('cli.issueSeparator'));
    throw new StudioError(t('cli.seeHelp', { issues, command: command.name }));
  }
  if (command.kind === 'destructive' && !(await confirm(t('cli.destructive', { command: command.name }), globals))) {
    throw new StudioError(t('cli.cancelled'));
  }
  const printer = progressPrinter();
  const controller = new AbortController();
  process.once('SIGINT', () => controller.abort());
  try {
    return await command.run(parsed.data, runtime.context({ progress: printer.progress, signal: controller.signal }));
  } finally {
    printer.end();
  }
}

type Runtime = Awaited<ReturnType<typeof createCommandRuntime>>;

/** `mpm organize` et `mpm publish` : l'aperçu, une confirmation, puis l'opération. */
async function interactive(name: 'organize' | 'publish', runtime: Runtime, globals: Globals): Promise<void> {
  const byName = (n: string) => COMMANDS.find((c) => c.name === n)!;
  if (name === 'organize') {
    const plan = (await run(byName('organize plan'), {}, runtime, globals)) as { total: number };
    output(plan, byName('organize plan'), globals);
    if (plan.total && (await confirm(t('cli.renameFiles', { count: plan.total }), globals))) {
      output(await run(byName('organize apply'), {}, runtime, globals), byName('organize apply'), globals);
    }
    return;
  }
  const plan = (await run(byName('publish plan'), {}, runtime, globals)) as Parameters<typeof printPlan>[0];
  if (!globals.json) process.stdout.write(printPlan(plan) + '\n');
  if (!plan.actions.length) return;
  const deletions = plan.actions.filter((a) => a.kind === 'delete').length;
  const question = deletions ? t('cli.publishDeleting', { count: deletions }) : t('cli.publishQuestion');
  if (!(await confirm(question, globals))) throw new StudioError(t('cli.cancelled'));
  output(
    await run(byName('publish apply'), { fingerprint: plan.fingerprint }, runtime, { ...globals, yes: true }),
    byName('publish apply'),
    globals,
  );
}

async function main(): Promise<void> {
  // Langue de l'application (settings.json), sinon celle du système.
  await initLanguage();
  z.config(language() === 'fr' ? z.locales.fr() : z.locales.en());
  // Le faux GitHub des tests (MM_GITHUB_API) n'est jamais pris en compte dans l'application installée.
  if (!/app\.asar/i.test(process.argv[1] ?? '')) {
    setGitHubApiOverride(process.env.MM_GITHUB_API);
    setCurseForgeApiOverride(process.env.MM_CURSEFORGE_API);
    setModrinthApiOverride(process.env.MM_MODRINTH_API);
    setHangarApiOverride(process.env.MM_HANGAR_API);
  }
  const { globals, rest } = splitGlobals(process.argv.slice(2));
  const repo = globals.repo ? parseRepo(globals.repo) : undefined;
  if (globals.repo && !repo) throw new StudioError(t('cli.invalidRepo', { repo: globals.repo }));

  if (rest[0] === 'mcp') {
    const runtime = await createCommandRuntime({
      holder: 'Claude (MCP)',
      workspaceDir: globals.dir,
      repo: repo ?? undefined,
    });
    await startMcpServer(runtime);
    return;
  }
  if (!rest.length || rest[0] === 'help') {
    process.stdout.write(mainHelp() + '\n');
    return;
  }

  const args = rest.map((word, i) => (i === 0 ? (ALIASES[word] ?? word) : word));
  const found = findCommand(args);
  if (!found && args[0] !== 'organize' && args[0] !== 'publish') {
    throw new StudioError(t('cli.unknownCommand', { command: rest.join(' ') }));
  }
  if (found && globals.help) {
    process.stdout.write(commandHelp(found.command) + '\n');
    return;
  }
  const runtime = await createCommandRuntime({
    holder: t('cli.holder'),
    workspaceDir: globals.dir,
    repo: repo ?? undefined,
    dotenvDir: process.cwd(),
    onAnalyzing: (file) => file && process.stderr.isTTY && process.stderr.write(`${t('cli.analyzing', { file })}\n`),
  });
  if (!found) return interactive(args[0] as 'organize' | 'publish', runtime, globals);
  output(await run(found.command, parseParams(found.command, found.rest), runtime, globals), found.command, globals);
}

main().catch((err: unknown) => {
  const message = describeError(err);
  if (process.argv.includes('--json'))
    process.stdout.write(JSON.stringify({ ok: false, error: message }, null, 2) + '\n');
  else process.stderr.write(`✖ ${message}\n`);
  process.exitCode = 1;
});
