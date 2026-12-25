// Fenêtres cachées des tests en arrière-plan (Windows seulement) : une vraie fenêtre, même occupée, disparaît, celles
// des processus lancés par elle aussi, et un processus non suivi garde la sienne.
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { describe, it } from 'node:test';
import { startWindowHider } from '../src/core/hiddenWindows';
import { powershell } from '../src/core/powershell';

const windows = process.platform === 'win32';
const POWERSHELL = 'powershell.exe';

/** Une petite fenêtre qui se dit prête, puis reste ouverte ; `busy` : sans traiter ses messages, comme un jeu qui charge. */
const windowScript = (busy: boolean) =>
  'Add-Type -AssemblyName System.Windows.Forms; $f=New-Object Windows.Forms.Form; $f.Width=220; $f.Height=120;' +
  " $f.Show(); [Console]::Out.WriteLine('open'); " +
  (busy ? 'Start-Sleep 60' : '[Windows.Forms.Application]::Run($f)');

const open = (script: string) =>
  spawn(POWERSHELL, ['-NoProfile', '-NonInteractive', '-Command', script], { stdio: ['ignore', 'pipe', 'ignore'] });

const opened = (child: ChildProcess) =>
  new Promise<void>((resolve, reject) => {
    child.stdout!.once('data', () => resolve());
    child.once('close', () => reject(new Error('fenêtre de test fermée')));
  });

/** Nombre de fenêtres WinForms visibles de ces processus. */
const visibleWindows = async (pids: number[]) =>
  Number(
    await powershell(
      "Add-Type -Namespace Mpm -Name Seen -MemberDefinition '" +
        '[DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr p);' +
        ' public delegate bool EnumProc(IntPtr h, IntPtr p);' +
        ' [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);' +
        ' [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);' +
        ' [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);\';' +
        ' $pids=[Console]::In.ReadToEnd().Trim() -split "," | ForEach-Object { [uint32]$_ }; $script:n=0;' +
        ' [Mpm.Seen]::EnumWindows({ param($h, $p) $id=[uint32]0; [void][Mpm.Seen]::GetWindowThreadProcessId($h, [ref]$id);' +
        ' $c=New-Object System.Text.StringBuilder 256; [void][Mpm.Seen]::GetClassName($h, $c, 256);' +
        ' if ($pids -contains $id -and $c.ToString() -like "WindowsForms*" -and [Mpm.Seen]::IsWindowVisible($h)) { $script:n++ }; $true }, [IntPtr]::Zero) | Out-Null; $script:n',
      pids.join(','),
    ),
  );

describe('fenêtres cachées', { skip: !windows && 'Windows seulement' }, () => {
  for (const busy of [false, true])
    it(`cache la fenêtre d’un processus suivi${busy ? ' qui ne répond pas' : ''}, pas celle d’un autre`, async () => {
      const hider = await startWindowHider('C:\\aucun\\java.exe');
      assert.ok(hider, 'surveillant démarré');
      const [game, other] = [open(windowScript(busy)), open(windowScript(false))];
      try {
        hider.add(game.pid!);
        await Promise.all([opened(game), opened(other)]);
        await sleep(500);
        assert.equal(await visibleWindows([game.pid!]), 0, 'fenêtre du jeu cachée');
        assert.equal(await visibleWindows([other.pid!]), 1, 'l’autre fenêtre reste visible');
        assert.deepEqual([...hider.hidden], [game.pid]);
        await hider.stop();
        assert.equal(hider.running, false);
        assert.equal(game.exitCode, null, 'le jeu continue après la fin normale du surveillant');
      } finally {
        await hider.stop();
        game.kill();
        other.kill();
      }
    });

  it('cache aussi la fenêtre d’un processus lancé par un processus suivi', async () => {
    const hider = await startWindowHider('C:\\aucun\\java.exe');
    assert.ok(hider);
    const encoded = Buffer.from(windowScript(false), 'utf16le').toString('base64');
    const parent = open(
      `$p=Start-Process powershell.exe -PassThru -ArgumentList '-NoProfile','-EncodedCommand','${encoded}'; [Console]::Out.WriteLine($p.Id); Start-Sleep 60`,
    );
    let childPid = 0;
    try {
      hider.add(parent.pid!);
      childPid = await new Promise<number>((resolve) =>
        parent.stdout!.once('data', (d: Buffer) => resolve(Number(d.toString().trim()))),
      );
      for (let i = 0; i < 40 && !hider.hidden.has(childPid); i++) await sleep(250);
      await sleep(1500);
      assert.ok(hider.hidden.has(childPid), 'fenêtre du processus lancé repérée');
      assert.equal(await visibleWindows([childPid]), 0);
    } finally {
      await hider.stop();
      if (childPid) process.kill(childPid);
      parent.kill();
    }
  });
});

describe('fenêtres cachées hors de Windows', { skip: windows && 'pas sous Windows' }, () => {
  it('ne démarre pas de surveillant', async () => {
    assert.equal(await startWindowHider('/usr/bin/java'), null);
  });
});
