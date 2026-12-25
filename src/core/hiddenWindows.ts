import { spawn } from 'node:child_process';

/**
 * Surveillant de fenêtres (C# 5, compilé par Windows PowerShell 5.1 ; pas de guillemet simple : le texte est placé
 * entre guillemets simples). Cache chaque fenêtre des processus suivis dès que Windows annonce son affichage, et rend
 * le clavier à la fenêtre que l'utilisateur avait devant lui.
 *
 * - `SetWindowPos` avec `SWP_NOSENDCHANGING` plutôt que `ShowWindow` : la fenêtre disparaît sans attendre que le jeu,
 *   occupé à charger ses mods, traite ses messages. L'appel attend quand même ensuite : il part dans un autre fil.
 * - Un processus suivi reste ouvert (`Handle`) : Windows ne redonne pas son numéro à un autre programme.
 * - Sont suivis aussi les processus lancés par ceux-là, et les Java du test devenus orphelins (Crash Assistant relance
 *   le sien par un processus qui disparaît aussitôt), comme dans `stopProcessTrees`.
 * - Entrée standard : le Java du test, puis un numéro de processus par ligne, puis `stop`. Si elle se ferme sans
 *   `stop`, l'application a disparu en plein test : les jeux, que personne ne voit, sont arrêtés.
 */
const WATCHER = `
using System; using System.Collections.Generic; using System.Diagnostics; using System.IO;
using System.Runtime.InteropServices; using System.Threading;
namespace Mpm { public static class Hider {
  delegate void WinEvent(IntPtr hook, uint type, IntPtr h, int idObject, int idChild, uint thread, uint time);
  delegate bool EnumProc(IntPtr h, IntPtr p);
  [StructLayout(LayoutKind.Sequential)] struct Msg { public IntPtr h; public uint message; public IntPtr w; public IntPtr l; public uint time; public int x; public int y; public uint extra; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Entry { public uint size; public uint usage; public uint pid; public IntPtr heap; public uint module; public uint threads; public uint parent; public int priority; public uint flags; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string file; }
  [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint min, uint max, IntPtr module, WinEvent f, uint pid, uint thread, uint flags);
  [DllImport("user32.dll")] static extern int GetMessageW(out Msg m, IntPtr h, uint min, uint max);
  [DllImport("user32.dll")] static extern IntPtr DispatchMessageW(ref Msg m);
  [DllImport("user32.dll")] static extern bool PostThreadMessageW(uint thread, uint message, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern IntPtr SetTimer(IntPtr h, IntPtr id, uint ms, IntPtr f);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr p);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint flags);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
  [DllImport("kernel32.dll")] static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint pid);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32FirstW(IntPtr s, ref Entry e);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32NextW(IntPtr s, ref Entry e);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);

  static readonly object Sync = new object();
  static readonly Dictionary<uint, Process> Tracked = new Dictionary<uint, Process>();
  static readonly HashSet<uint> Others = new HashSet<uint>();
  static readonly HashSet<IntPtr> Hiding = new HashSet<IntPtr>();
  static readonly HashSet<uint> Reported = new HashSet<uint>();
  static readonly DateTime Since = DateTime.Now;
  static string java = "";
  static IntPtr userWindow = IntPtr.Zero;
  static int ticks = 0;

  static void Say(string line) { lock (Console.Out) { Console.Out.WriteLine(line); Console.Out.Flush(); } }

  static bool Track(uint pid) {
    if (Tracked.ContainsKey(pid)) return true;
    try { Process p = Process.GetProcessById((int)pid); IntPtr keep = p.Handle; Tracked[pid] = p; Others.Remove(pid); return true; }
    catch { return false; }
  }
  static bool StartedAfter(uint pid, DateTime when) {
    try { using (Process p = Process.GetProcessById((int)pid)) return p.StartTime >= when; } catch { return false; }
  }
  static bool IsTestJava(uint pid) {
    try { using (Process p = Process.GetProcessById((int)pid)) return p.StartTime >= Since && String.Equals(p.MainModule.FileName, java, StringComparison.OrdinalIgnoreCase); } catch { return false; }
  }
  static void Refresh() {
    List<Entry> all = new List<Entry>(); HashSet<uint> alive = new HashSet<uint>();
    IntPtr snapshot = CreateToolhelp32Snapshot(2, 0);
    if (snapshot == new IntPtr(-1)) return;
    Entry e = new Entry(); e.size = (uint)Marshal.SizeOf(typeof(Entry));
    for (bool more = Process32FirstW(snapshot, ref e); more; more = Process32NextW(snapshot, ref e)) { all.Add(e); alive.Add(e.pid); }
    CloseHandle(snapshot);
    string name = Path.GetFileName(java);
    bool found = true;
    while (found) {
      found = false;
      foreach (Entry c in all) {
        if (Tracked.ContainsKey(c.pid)) continue;
        Process parent;
        bool ours = Tracked.TryGetValue(c.parent, out parent)
          ? StartedAfter(c.pid, parent.StartTime)
          : String.Equals(c.file, name, StringComparison.OrdinalIgnoreCase) && !alive.Contains(c.parent) && IsTestJava(c.pid);
        if (ours && Track(c.pid)) found = true;
      }
    }
  }
  static bool IsOurs(uint pid) {
    lock (Sync) {
      if (Tracked.ContainsKey(pid)) return true;
      if (Tracked.Count == 0 || Others.Contains(pid)) return false;
      Refresh();
      if (Tracked.ContainsKey(pid)) return true;
      Others.Add(pid); return false;
    }
  }
  static uint Owner(IntPtr h) { uint pid; GetWindowThreadProcessId(h, out pid); return pid; }
  static void GiveBackKeyboard() {
    IntPtr front = GetForegroundWindow();
    if (front == IntPtr.Zero) return;
    if (!IsOurs(Owner(front))) { userWindow = front; return; }
    if (userWindow != IntPtr.Zero && IsWindowVisible(userWindow)) SetForegroundWindow(userWindow);
  }
  static void Hide(IntPtr h, uint pid) {
    lock (Sync) { if (!Hiding.Add(h)) return; if (Reported.Add(pid)) Say("hidden " + pid); }
    ThreadPool.QueueUserWorkItem(delegate {
      try { SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, 0x487); GiveBackKeyboard(); }
      finally { lock (Sync) Hiding.Remove(h); }
    });
  }
  static void OnEvent(IntPtr hook, uint type, IntPtr h, int idObject, int idChild, uint thread, uint time) {
    if (type == 3) { GiveBackKeyboard(); return; }
    if (idObject != 0 || idChild != 0 || h == IntPtr.Zero || GetAncestor(h, 2) != h) return;
    uint pid = Owner(h);
    if (IsOurs(pid)) Hide(h, pid);
  }
  static bool OnWindow(IntPtr h, IntPtr p) {
    if (!IsWindowVisible(h)) return true;
    uint pid = Owner(h);
    if (IsOurs(pid)) Hide(h, pid);
    return true;
  }
  static void Read(uint loop) {
    bool stopped = false; string line;
    while ((line = Console.In.ReadLine()) != null) {
      line = line.Trim(); uint pid;
      if (line == "stop") { stopped = true; break; }
      if (UInt32.TryParse(line, out pid)) lock (Sync) Track(pid);
    }
    if (!stopped) lock (Sync) { Refresh(); foreach (Process p in Tracked.Values) { try { p.Kill(); } catch { } } }
    PostThreadMessageW(loop, 0x12, IntPtr.Zero, IntPtr.Zero);
  }
  public static void Run() {
    java = (Console.In.ReadLine() ?? "").Trim();
    ThreadPool.SetMinThreads(16, 4);
    userWindow = GetForegroundWindow();
    WinEvent onEvent = OnEvent; EnumProc onWindow = OnWindow;
    SetWinEventHook(0x8002, 0x8002, IntPtr.Zero, onEvent, 0, 0, 2);
    SetWinEventHook(3, 3, IntPtr.Zero, onEvent, 0, 0, 2);
    SetTimer(IntPtr.Zero, IntPtr.Zero, 100, IntPtr.Zero);
    uint loop = GetCurrentThreadId();
    Thread reader = new Thread(delegate() { Read(loop); }); reader.IsBackground = true; reader.Start();
    Say("ready");
    Msg m;
    while (GetMessageW(out m, IntPtr.Zero, 0, 0) > 0) {
      if (m.message == 0x113) {
        if (++ticks % 5 == 0) lock (Sync) { Others.Clear(); if (Tracked.Count > 0) Refresh(); }
        EnumWindows(onWindow, IntPtr.Zero);
      }
      DispatchMessageW(ref m);
    }
    GC.KeepAlive(onEvent); GC.KeepAlive(onWindow);
  }
} }`;

const SCRIPT =
  '[Console]::InputEncoding=[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding $false; ' +
  `$ErrorActionPreference='Stop'; Add-Type -TypeDefinition '${WATCHER}'; [Mpm.Hider]::Run()`;

/** Temps laissé à PowerShell pour compiler et démarrer le surveillant. */
const READY_TIMEOUT_MS = 20_000;

export interface WindowHider {
  /** Faux si le surveillant s'est arrêté : les fenêtres ne sont plus cachées. */
  readonly running: boolean;
  /** Les processus dont au moins une fenêtre a été cachée. */
  readonly hidden: ReadonlySet<number>;
  /** Cache désormais les fenêtres de ce processus et de ceux qu'il lance. */
  add(pid: number): void;
  /** Fin normale : le surveillant s'arrête sans toucher aux processus. */
  stop(): Promise<void>;
}

/**
 * Démarre le surveillant qui cache les fenêtres d'un test, à appeler avant de lancer les jeux. `java` : le Java du
 * test. Renvoie null s'il ne peut pas démarrer (hors de Windows, PowerShell restreint).
 */
export function startWindowHider(java: string): Promise<WindowHider | null> {
  if (process.platform !== 'win32') return Promise.resolve(null);
  return new Promise((resolve) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', SCRIPT], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const hidden = new Set<number>();
    let running = true;
    const ended = new Promise<void>((done) => {
      const end = () => {
        running = false;
        clearTimeout(timer);
        resolve(null);
        done();
      };
      child.on('error', end);
      child.on('close', end);
    });
    const timer = setTimeout(() => child.kill(), READY_TIMEOUT_MS);
    // Le surveillant peut disparaître pendant une écriture : `close` le signale déjà.
    child.stdin.on('error', () => {});
    const send = (line: string) => void (running && child.stdin.write(`${line}\n`));
    const hider: WindowHider = {
      get running() {
        return running;
      },
      hidden,
      add: (pid) => send(String(pid)),
      async stop() {
        send('stop');
        const late = setTimeout(() => child.kill(), 3000);
        await ended;
        clearTimeout(late);
      },
    };
    let buffer = '';
    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line === 'ready') {
          clearTimeout(timer);
          resolve(hider);
        } else if (line.startsWith('hidden ')) hidden.add(Number(line.slice(7)));
      }
    });
    send(java);
  });
}
