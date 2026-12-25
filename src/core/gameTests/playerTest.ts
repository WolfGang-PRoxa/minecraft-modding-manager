// Test avec des joueurs : le serveur de test démarre (serverTest.ts), puis de vrais clients Minecraft, lancés hors
// ligne avec tous les mods du profil (ceux du client compris), le rejoignent. Une fois connectés, ils sont dispersés
// dans le monde (génération et chargement de terrain), de nuit (apparition des monstres), puis on vérifie qu'aucun
// client n'a planté ni n'a été déconnecté. Aucun compte Minecraft : le serveur local est hors ligne, et les clients ne
// se connectent qu'à lui. Les fichiers du jeu viennent de CurseForge (le profil doit avoir été lancé une fois).
import { spawn, type ChildProcess } from 'node:child_process';
import { copyFile, cp, link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { freemem } from 'node:os';
import { basename, join } from 'node:path';
import type { LogIssue, PlayerTestReport, TestPlayer } from '../../shared/studio';
import { pathExists } from '../fsutil';
import { startWindowHider, type WindowHider } from '../hiddenWindows';
import { modsOf } from '../profiles';
import { sendWindowsToBack, stopProcessTrees } from '../powershell';
import { describeError } from '../studio/analyze';
import { clientArguments, profileVersionId } from './clientLaunch';
import { curseForgeInstallDir, findJava, javaRequirement } from './java';
import { LogIssueCollector } from './logIssues';
import { crashReport, runServerTest, type ServerSession, type ServerTestOptions } from './serverTest';
import { readProfileMods } from './staticChecks';
import { t } from '../../shared/i18n';

type Json = Record<string, unknown>;

/** Dossiers du profil que le client lit (configurations, scripts, packs de ressources). Pas les shaders : trop lourds. */
const CLIENT_FOLDERS = [
  'config',
  'defaultconfigs',
  'kubejs',
  'scripts',
  'resourcepacks',
  'global_packs',
  'openloader',
  'paxi',
];

/** Réglages du jeu imposés aux clients du test : léger, muet, sans écran d'accueil qui bloquerait la connexion. */
const OPTIONS: Record<string, string> = {
  renderDistance: '6',
  simulationDistance: '6',
  maxFps: '30',
  enableVsync: 'false',
  fullscreen: 'false',
  pauseOnLostFocus: 'false',
  soundCategory_master: '0.0',
  narrator: '0',
  onboardAccessibility: 'false',
  skipMultiplayerWarning: 'true',
  joinedFirstServer: 'true',
  tutorialStep: 'none',
};

export const MAX_TEST_PLAYERS = 4;

export interface PlayerTestOptions extends Omit<ServerTestOptions, 'whileRunning'> {
  /** Dossier de travail des clients (un sous-dossier par joueur, vidé avant chaque test). */
  clientsDir: string;
  /** Nombre de joueurs (1 à 4, 2 par défaut). */
  players?: number;
  /** Temps de jeu une fois tout le monde connecté (90 s par défaut). */
  playMs?: number;
  /** Temps laissé à chaque client pour démarrer et rejoindre (10 min par défaut). */
  joinTimeoutMs?: number;
  /** Les fenêtres du jeu sont cachées (par défaut) ; sinon elles s'ouvrent derrière celles de l'utilisateur. */
  background?: boolean;
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => (clearTimeout(timer), resolve()), { once: true });
  });

/** Lien dur (même disque, instantané, sans place prise), sinon copie. */
async function linkOrCopy(from: string, to: string) {
  await link(from, to).catch(() => copyFile(from, to));
}

/** Le dossier de jeu d'un joueur : les mods actifs du profil, ses configurations et ses réglages, allégés. */
async function prepareGameDir(profilePath: string, dir: string, jars: string[]) {
  await clearDir(dir);
  await mkdir(join(dir, 'mods'), { recursive: true });
  for (const jar of jars) await linkOrCopy(join(profilePath, 'mods', jar), join(dir, 'mods', jar));
  for (const folder of CLIENT_FOLDERS) {
    if (await pathExists(join(profilePath, folder)))
      await cp(join(profilePath, folder), join(dir, folder), { recursive: true });
  }
  const own = await readFile(join(profilePath, 'options.txt'), 'utf8').catch(() => '');
  const options = new Map(
    own
      .split(/\r?\n/)
      .filter((l) => l.includes(':'))
      .map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)]),
  );
  for (const [key, value] of Object.entries(OPTIONS)) options.set(key, value);
  await writeFile(join(dir, 'options.txt'), [...options].map(([k, v]) => `${k}:${v}`).join('\n') + '\n');
}

/**
 * Le jeu n'a pas pu charger ses mods : Forge et Fabric affichent alors une fenêtre d'erreur et attendent, au lieu de
 * quitter. Reconnu dans le journal du client.
 */
const LOADING_FAILED =
  /Mod loading has failed|Error loading mods|Incompatible mods? found|FormattedException|LoadingFailedException|---- Minecraft Crash Report ----/;

/**
 * Le serveur a refusé le client parce que leurs mods diffèrent (Forge : « Channels [man:man] rejected their server
 * side version number », puis « mismatched mod list »). Les canaux cités disent quels mods manquent d'un côté.
 */
const REJECTED_CHANNELS = /Channels \[([^\]]+)\] rejected their (?:server|client) side version/;
const MISMATCHED_MODS = /mismatched mod list/i;

/**
 * La connexion au serveur n'a pas abouti : le jeu reste sur l'écran de déconnexion au lieu de réessayer. Arrive quand
 * plusieurs clients chargés de mods se connectent en même temps à un serveur encore occupé.
 */
const CONNECT_FAILED = /ReadTimeoutException|Couldn't connect to server|ConnectException|Connection timed out/;
const CONNECTING = /\bConnecting to 127\.0\.0\.1\b/;

interface RunningClient {
  name: string;
  dir: string;
  child: ChildProcess;
  launchedAt: number;
  lines: string[];
  issues: LogIssueCollector;
  exitedAt: number | null;
  /** Ligne du journal qui dit que le chargement a échoué. */
  loadingFailed: string | null;
  joinedAt: number | null;
  kicked: string | null;
  /** Refusé par le serveur faute des mêmes mods : espaces de noms des canaux refusés (souvent l'id du mod). */
  refused: string[] | null;
  /**
   * Moment où le journal du jeu a signalé une connexion échouée avant de rejoindre (le jeu attend alors sur l'écran de
   * déconnexion). Une erreur réseau d'un mod peut y ressembler : elle ne compte que si le joueur n'a toujours pas
   * rejoint après `CONNECT_GRACE_MS`.
   */
  connectFailed: number | null;
  /** Relancé une fois après un échec de connexion : un second échec est définitif. */
  retried: boolean;
}

const CONNECT_GRACE_MS = 20_000;

/** La connexion a échoué pour de bon : signalée, et toujours pas rejoint un moment après. */
const connectionLost = (c: RunningClient) =>
  c.connectFailed !== null && c.joinedAt === null && Date.now() - c.connectFailed > CONNECT_GRACE_MS;

const gone = (c: RunningClient) =>
  c.exitedAt !== null ||
  c.loadingFailed !== null ||
  c.kicked !== null ||
  c.refused !== null ||
  (c.retried && connectionLost(c));

function startClient(
  java: string,
  args: string[],
  name: string,
  dir: string,
  previous: RunningClient | null = null,
): RunningClient {
  const child = spawn(java, args, { cwd: dir, windowsHide: true });
  const client: RunningClient = {
    name,
    dir,
    child,
    launchedAt: previous?.launchedAt ?? Date.now(),
    lines: previous ? [...previous.lines, '--- Connection to the server failed: the game is restarted once ---'] : [],
    issues: previous?.issues ?? new LogIssueCollector(),
    exitedAt: null,
    loadingFailed: null,
    joinedAt: null,
    kicked: null,
    refused: null,
    connectFailed: null,
    retried: previous !== null,
  };
  let buffer = '';
  /** Le jeu a commencé à se connecter au serveur : une erreur réseau d'avant (vérification de version d'un mod) ne compte pas. */
  let connecting = false;
  const onData = (chunk: Buffer) => {
    buffer += chunk.toString();
    const parts = buffer.split(/\r?\n/);
    buffer = parts.pop() ?? '';
    for (const line of parts) {
      client.lines.push(line);
      if (client.lines.length > 200) client.lines.shift();
      client.issues.add(line);
      if (client.loadingFailed === null && LOADING_FAILED.test(line)) client.loadingFailed = line.trim().slice(0, 300);
      if (client.joinedAt === null) {
        const channels = REJECTED_CHANNELS.exec(line);
        if (channels) {
          const namespaces = channels[1].split(',').map((c) => c.trim().split(':')[0].toLowerCase());
          client.refused = [...new Set([...(client.refused ?? []), ...namespaces.filter(Boolean)])];
        } else if (MISMATCHED_MODS.test(line)) client.refused ??= [];
        else if (CONNECTING.test(line)) connecting = true;
        else if (connecting && CONNECT_FAILED.test(line)) client.connectFailed ??= Date.now();
      }
    }
  };
  child.stdout?.on('data', onData);
  child.stderr?.on('data', onData);
  child.on('close', () => (client.exitedAt ??= Date.now()));
  child.on('error', (err) => {
    client.lines.push(t('engine.javaCouldNotStart', { message: err.message }));
    client.exitedAt ??= Date.now();
  });
  return client;
}

/** Ferme les jeux et ce qu'ils ont lancé à côté, puis laisse Windows libérer leurs dossiers. */
async function stopClients(clients: RunningClient[], java: string) {
  const pids = clients.map((c) => c.child.pid).filter((pid): pid is number => typeof pid === 'number');
  const since = new Date(Math.min(...clients.map((c) => c.launchedAt)) - 1000);
  if (process.platform === 'win32' && pids.length) await stopProcessTrees(pids, { executable: java, since });
  for (const client of clients) if (client.exitedAt === null) client.child.kill();
  await sleep(1000);
}

/** Vide un dossier, en réessayant le temps qu'un processus qui vient d'être arrêté le libère. */
async function clearDir(dir: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await rm(dir, { recursive: true, force: true });
    } catch (err) {
      if (attempt >= 10) throw err;
      await sleep(500);
    }
  }
}

/** Mémoire de chaque client : celle du profil, bornée (un client de test n'a pas besoin de 15 Go). */
const clientMemory = (instance: Json) => Math.min(Math.max(Number(instance.allocatedMemory) || 4096, 3072), 8192);

/**
 * Le test avec des joueurs. Si le serveur refuse les clients parce qu'il lui manque des mods écartés comme « du
 * client » (fichier CurseForge marqué « Client » à tort, alors que le mod sert aussi au serveur), le test est refait
 * une fois avec ces mods sur le serveur.
 */
export async function runPlayerTest(profilePath: string, options: PlayerTestOptions): Promise<PlayerTestReport> {
  const first = await runPlayerTestOnce(profilePath, options, []);
  if (!first.refused.length || options.signal?.aborted) return first.report;
  const { jars, clientOnly } = await readProfileMods(profilePath);
  const refused = new Set(first.refused);
  const missing = clientOnly.filter((file) =>
    jars.find((j) => j.file === file)?.meta?.mods.some((m) => refused.has(m.id.toLowerCase())),
  );
  if (!missing.length) return first.report;
  options.onStep?.(t('engine.serverRefusesPlayersWithout', { join: missing.join(', ') }));
  const second = await runPlayerTestOnce(profilePath, options, missing);
  const note = t('engine.alsoPutServerWhich', { join: missing.join(', ') });
  return { ...second.report, message: `${second.report.message} ${note}` };
}

/** Un test avec des joueurs ; `refused` : canaux que le serveur a refusés aux clients (mods absents d'un côté). */
async function runPlayerTestOnce(
  profilePath: string,
  options: PlayerTestOptions,
  keepOnServer: string[],
): Promise<{ report: PlayerTestReport; refused: string[] }> {
  const started = Date.now();
  const step = options.onStep ?? (() => {});
  const signature = (await modsOf(profilePath))?.signature ?? null;
  const base = {
    profile: basename(profilePath),
    profilePath,
    startedAt: new Date(started).toISOString(),
    modsSignature: signature,
  };
  const unavailable = (message: string) => ({
    report: {
      ...base,
      durationMs: Date.now() - started,
      outcome: 'unavailable' as const,
      message,
      players: [],
      server: null,
      clientIssues: [],
    },
    refused: [],
  });

  const { instance, jars } = await readProfileMods(profilePath);
  const installDir = curseForgeInstallDir(options.instancesDir);
  const minecraftVersion = typeof instance.gameVersion === 'string' ? instance.gameVersion : null;
  const versionId = profileVersionId(instance);
  if (!minecraftVersion || !versionId) return unavailable(t('engine.noMinecraftVersion'));

  // Assez de mémoire libre pour le serveur et les clients ? Sinon, moins de joueurs.
  const memory = clientMemory(instance);
  const wanted = Math.min(Math.max(options.players ?? 2, 1), MAX_TEST_PLAYERS);
  const freeMb = freemem() / 1024 / 1024;
  const fits = Math.floor((freeMb - 4096) / Math.max(memory * 0.6, 2048));
  const count = Math.min(wanted, fits);
  if (count < 1) return unavailable(t('engine.notEnoughFreeMemory', { round: Math.round(freeMb / 1024) }));

  let java: string;
  let argsFor: (name: string, port: number) => Promise<string[]>;
  try {
    java = await findJava(installDir, await javaRequirement(installDir, minecraftVersion));
    argsFor = (name, port) =>
      clientArguments({
        installDir,
        versionId,
        gameDir: join(options.clientsDir, name),
        nativesDir: join(options.clientsDir, name, 'natives'),
        username: name,
        memoryMb: memory,
        server: { host: '127.0.0.1', port },
        width: 854,
        height: 480,
      });
    // Vérifie tout de suite que le jeu est installé (fichiers de version, bibliothèques), avant de démarrer le serveur.
    await argsFor('Testeur1', 25565);
  } catch (err) {
    return unavailable(describeError(err));
  }

  const names = Array.from({ length: count }, (_, i) => `Testeur${i + 1}`);
  const clients: RunningClient[] = [];
  let phase = '';
  /** En arrière-plan : cache les fenêtres du jeu. Null si elles restent visibles. */
  let hider: WindowHider | null = null;
  /** L'arrière-plan était demandé, mais les fenêtres n'ont pas pu être cachées (ou plus jusqu'au bout). */
  let notHidden = false;
  const launch = (args: string[], name: string, previous?: RunningClient) => {
    const client = startClient(java, args, name, join(options.clientsDir, name), previous);
    if (client.child.pid !== undefined) hider?.add(client.child.pid);
    return client;
  };
  /** Moment où le test a fini et fermé les jeux : un jeu fermé avant a planté. */
  let endedAt = Infinity;

  const server = await runServerTest(profilePath, {
    ...options,
    keepOnServer,
    whileRunning: async (session: ServerSession) => {
      const stopListening = session.onLine((line) => {
        for (const client of clients) {
          if (
            client.joinedAt === null &&
            new RegExp(`\\b${client.name}(\\[[^\\]]*\\])? (joined the game|logged in with entity id)`).test(line)
          ) {
            client.joinedAt = Date.now();
          }
          // « Testeur1 lost connection: … », ou depuis Minecraft 26 « Testeur1 (/127.0.0.1:5000) lost connection: … »
          const lost = new RegExp(`\\b${client.name}(?: \\([^)]*\\))? lost connection: (.+)$`).exec(line);
          if (lost && client.kicked === null && phase !== 'fin') client.kicked = lost[1].trim();
        }
      });
      try {
        step(t('engine.preparingPlayers', { count }));
        for (const name of names)
          await prepareGameDir(
            profilePath,
            join(options.clientsDir, name),
            jars.map((j) => j.file),
          );
        // Prêt avant le premier jeu : aucune de ses fenêtres ne doit lui échapper.
        if (options.background ?? true) {
          hider = await startWindowHider(java);
          notHidden = hider === null;
        }
        for (const name of names) {
          step(t('engine.startingSGame', { name }));
          clients.push(launch(await argsFor(name, session.port), name));
          await sleep(3000, options.signal);
        }

        // Tout le monde rejoint (le jeu met une à plusieurs minutes à démarrer avec beaucoup de mods).
        const deadline = Date.now() + (options.joinTimeoutMs ?? 10 * 60_000);
        let serverDown = false;
        void session.exited.then(() => (serverDown = true));
        // Sans arrière-plan, les fenêtres du jeu passent derrière celles de l'utilisateur tant que le jeu charge (il
        // peut en ouvrir plusieurs) ; une fois le joueur connecté, on n'y touche plus : l'utilisateur peut regarder la partie.
        const pushBack = async () => {
          if (process.platform !== 'win32' || hider?.running) return;
          if (hider) notHidden = true;
          const loading = clients.filter((c) => !gone(c) && (c.joinedAt === null || Date.now() - c.joinedAt < 6000));
          await sendWindowsToBack(
            loading.map((c) => c.child.pid).filter((pid): pid is number => typeof pid === 'number'),
          );
        };
        while (!options.signal?.aborted && !serverDown && Date.now() < deadline) {
          await pushBack();
          // Connexion échouée (serveur encore occupé par un autre joueur) : le jeu reste sur l'écran de déconnexion.
          // Il est relancé une fois ; un second échec compte.
          for (const [index, client] of clients.entries()) {
            if (client.retried || !connectionLost(client) || gone(client)) continue;
            step(t('engine.newConnectionAttempt', { name: client.name }));
            client.child.kill();
            for (let i = 0; i < 20 && client.exitedAt === null; i++) await sleep(500);
            clients[index] = launch(await argsFor(client.name, session.port), client.name, client);
          }
          const waiting = clients.filter((c) => c.joinedAt === null && !gone(c));
          if (!waiting.length) break;
          const joined = clients.filter((c) => c.joinedAt !== null).length;
          step(t('engine.startingGames', { joined, count: clients.length }));
          await sleep(2000, options.signal);
        }
        const playing = clients.filter((c) => c.joinedAt !== null && !gone(c));
        if (!playing.length || serverDown || options.signal?.aborted) return;

        // La partie : dispersés loin les uns des autres (terrain neuf à générer et à afficher), de nuit.
        phase = 'jeu';
        const playMs = options.playMs ?? 90_000;
        session.command('gamemode creative @a');
        session.command('time set midnight');
        session.command('spreadplayers 0 0 300 2000 false @a');
        const end = Date.now() + playMs;
        let spreadAgain = Date.now() + playMs / 2;
        while (!options.signal?.aborted && !serverDown && Date.now() < end) {
          if (!clients.some((c) => c.joinedAt !== null && !gone(c))) break;
          await pushBack();
          const still = clients.filter((c) => c.joinedAt !== null && !gone(c)).length;
          step(t('engine.gameInProgress', { count: still, seconds: Math.ceil((end - Date.now()) / 1000) }));
          if (Date.now() > spreadAgain) {
            session.command('spreadplayers 0 0 300 2000 false @a');
            spreadAgain = Infinity;
          }
          await sleep(2000, options.signal);
        }
      } finally {
        phase = 'fin';
        endedAt = Date.now();
        stopListening();
        session.command('kick @a End of test');
        await sleep(2000);
        await stopClients(clients, java);
        await hider?.stop();
      }
    },
  });

  // Le bilan de chaque joueur.
  const players: TestPlayer[] = [];
  for (const name of names) {
    const client = clients.find((c) => c.name === name);
    if (!client) {
      players.push({
        name,
        outcome: 'not-joined',
        message: t('engine.notStartedServerDidn'),
        joinedAfterMs: null,
        crashReport: null,
        logTail: [],
      });
      continue;
    }
    const crash = await crashReport(client.dir, client.launchedAt).catch(() => null);
    const joinedAfterMs = client.joinedAt === null ? null : client.joinedAt - client.launchedAt;
    const tail = client.lines.slice(-60);
    let player: TestPlayer;
    if (client.kicked !== null) {
      player = {
        name,
        outcome: 'kicked',
        message: t('engine.disconnectedServer', { kicked: client.kicked }),
        joinedAfterMs,
        crashReport: crash,
        logTail: tail,
      };
    } else if (crash || client.loadingFailed !== null || (client.exitedAt !== null && client.exitedAt < endedAt)) {
      const what = crash?.description
        ? `${t('engine.colon')}${crash.description}${crash.suspects.length ? t('engine.suspectedMods', { list: crash.suspects.join(', ') }) : ''}`
        : client.loadingFailed && !client.loadingFailed.includes('Crash Report')
          ? `${t('engine.colon')}${client.loadingFailed.replace(/^\[[^\]]*\]\s*(\[[^\]]*\]\s*)*:?\s*/, '')}`
          : '';
      const when = client.joinedAt === null ? (client.loadingFailed ? 'loading' : 'beforeJoining') : 'duringGame';
      player = {
        name,
        outcome: 'crashed',
        message: t(`engine.gameCrashed.${when}`, { what }),
        joinedAfterMs,
        crashReport: crash,
        logTail: tail,
      };
    } else if (client.joinedAt === null && client.refused !== null) {
      player = {
        name,
        outcome: 'not-joined',
        message: t('engine.refusedServerTheirMods', {
          value: client.refused.length ? ` (${client.refused.join(', ')})` : '',
        }),
        joinedAfterMs: null,
        crashReport: null,
        logTail: tail,
      };
    } else if (client.joinedAt === null && client.connectFailed !== null && client.retried) {
      player = {
        name,
        outcome: 'not-joined',
        message: t('engine.couldnTConnectServer'),
        joinedAfterMs: null,
        crashReport: null,
        logTail: tail,
      };
    } else if (client.joinedAt === null) {
      player = {
        name,
        outcome: 'not-joined',
        message: t('engine.didnTJoinServer'),
        joinedAfterMs: null,
        crashReport: null,
        logTail: tail,
      };
    } else {
      player = {
        name,
        outcome: 'played',
        message: t('engine.joinedSPlayedEnd', { round: Math.round(joinedAfterMs! / 1000) }),
        joinedAfterMs,
        crashReport: null,
        logTail: [],
      };
    }
    players.push(player);
  }

  const failedPlayers = players.filter((p) => p.outcome !== 'played');
  const passed = server.outcome === 'started' && failedPlayers.length === 0;
  const message =
    server.outcome !== 'started'
      ? server.message
      : passed
        ? `${t('engine.playersJoinedPlayed', { count: players.length })}${count < wanted ? t('engine.fewerPlayersMemory', { count, wanted }) : ''}`
        : failedPlayers.map((p) => `${p.name} : ${p.message}`).join(' ');
  const note = notHidden ? ` ${t('engine.windowsNotHidden')}` : '';
  const clientIssues: LogIssue[] = clients[0]?.issues.list() ?? [];
  return {
    report: {
      ...base,
      durationMs: Date.now() - started,
      outcome: passed ? 'passed' : 'failed',
      message: `${message}${note}`,
      players,
      server,
      clientIssues,
    },
    refused: [...new Set(clients.flatMap((c) => c.refused ?? []))],
  };
}
