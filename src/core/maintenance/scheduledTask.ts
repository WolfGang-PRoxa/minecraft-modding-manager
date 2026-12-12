// La tâche planifiée de Windows qui lance les passages dont le tour est venu, chaque jour aux heures des calendriers
// des modpacks (un déclencheur quotidien par heure). Elle tourne sous le compte de l'utilisateur, seulement quand sa
// session est ouverte (verrouillée ou non) : il faut sa session pour lire ses jetons (DPAPI) et pour fermer et
// rouvrir CurseForge. Elle peut réveiller le PC en veille.
import type { MaintenanceTask, PackUpdates } from '../../shared/studio';
import { isTimeKey, taskTimes } from '../../shared/updateSchedule';
import { powershell } from '../powershell';
import { t } from '../../shared/i18n';

export const MAINTENANCE_TASK_NAME = 'Modding Manager - mises a jour des modpacks';

/** Ce que la tâche lance : l'exécutable de l'application avec ses arguments. */
export interface MaintenanceLauncher {
  execute: string;
  arguments: string;
}

// Les données passent par l'entrée standard, en UTF-8 (chemins accentués), jamais dans la ligne de commande.
const UTF8 = '[Console]::InputEncoding=[Text.Encoding]::UTF8; [Console]::OutputEncoding=[Text.Encoding]::UTF8;';

const READ = `${UTF8}
$n=[Console]::In.ReadToEnd().Trim()
$t=Get-ScheduledTask -TaskPath '\\' -TaskName $n -ErrorAction SilentlyContinue
if (-not $t) { 'null'; exit }
$i=Get-ScheduledTaskInfo -InputObject $t
$a=$t.Actions | Select-Object -First 1
$g=@($t.Triggers | ForEach-Object { [string]$_.StartBoundary })
function d($x) { if ($x -and $x.Year -gt 2000) { $x.ToString('o') } else { $null } }
[pscustomobject]@{ execute=$a.Execute; arguments=$a.Arguments; starts=$g; wake=[bool]$t.Settings.WakeToRun;
  lastRun=(d $i.LastRunTime); nextRun=(d $i.NextRunTime) } | ConvertTo-Json -Compress`;

const REGISTER = `${UTF8}
$d=[Console]::In.ReadToEnd() | ConvertFrom-Json
$a=New-ScheduledTaskAction -Execute $d.execute -Argument $d.arguments
$g=@($d.times | ForEach-Object { New-ScheduledTaskTrigger -Daily -At ([datetime]::ParseExact($_,'HH:mm',$null)) })
$s=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 8) -MultipleInstances IgnoreNew
$s.WakeToRun=[bool]$d.wake
$p=New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
$r=@{ TaskPath='\\'; TaskName=$d.name; Description=$d.description; Action=$a; Settings=$s; Principal=$p }
if ($g.Count) { $r.Trigger=$g }
Register-ScheduledTask @r -Force | Out-Null`;

const UNREGISTER = `${UTF8}
$n=[Console]::In.ReadToEnd().Trim()
if (Get-ScheduledTask -TaskPath '\\' -TaskName $n -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskPath '\\' -TaskName $n -Confirm:$false }`;

const sameLauncher = (a: MaintenanceLauncher, b: { execute?: string; arguments?: string }) =>
  a.execute.toLowerCase() === (b.execute ?? '').toLowerCase() && a.arguments === (b.arguments ?? '');

/** La tâche telle que Windows la connaît ; `launcher` : ce qu'elle devrait lancer depuis ce programme. */
export async function readMaintenanceTask(
  launcher: MaintenanceLauncher | null,
  name = MAINTENANCE_TASK_NAME,
): Promise<MaintenanceTask> {
  const raw = JSON.parse((await powershell(READ, name)) || 'null') as {
    execute?: string;
    arguments?: string;
    starts?: string[] | string | null;
    wake?: boolean;
    lastRun?: string | null;
    nextRun?: string | null;
  } | null;
  if (!raw) return { installed: false, times: [], wake: false, lastRunAt: null, nextRunAt: null, foreign: false };
  const starts = Array.isArray(raw.starts) ? raw.starts : raw.starts ? [raw.starts] : [];
  return {
    installed: true,
    times: [...new Set(starts.map((s) => /T(\d\d:\d\d)/.exec(s ?? '')?.[1]).filter((t) => t !== undefined))].sort(),
    wake: raw.wake === true,
    lastRunAt: raw.lastRun ?? null,
    nextRunAt: raw.nextRun ?? null,
    foreign: !launcher || !sameLauncher(launcher, raw),
  };
}

/** Le programme que lance la tâche, tel que Windows l'a enregistré (null sans tâche). */
export async function maintenanceTaskExecutable(name = MAINTENANCE_TASK_NAME): Promise<string | null> {
  const raw = JSON.parse((await powershell(READ, name)) || 'null') as { execute?: string } | null;
  return raw?.execute ?? null;
}

/** Crée (ou remplace) la tâche : un passage par jour à chacune des heures `times` (« HH:MM »), aucune possible. */
export async function installMaintenanceTask(
  launcher: MaintenanceLauncher,
  options: { times: string[]; wake: boolean },
  name = MAINTENANCE_TASK_NAME,
): Promise<void> {
  const invalid = options.times.find((t) => !isTimeKey(t));
  if (invalid !== undefined) throw new Error(t('engine.invalidTimeExpectedHh', { invalid }));
  await powershell(
    REGISTER,
    JSON.stringify({
      name,
      description:
        'Mises a jour automatiques des modpacks de Modding Manager, aux heures de leurs calendriers (modpacks dont le tour est venu).',
      execute: launcher.execute,
      arguments: launcher.arguments,
      times: [...new Set(options.times)].sort().slice(0, 48),
      wake: options.wake,
    }),
  );
}

/**
 * Remet les heures de la tâche d'accord avec les calendriers des modpacks, si elle existe et lance cette installation.
 * Ne touche à rien si elles le sont déjà. Renvoie la tâche telle qu'elle est ensuite.
 */
export async function syncMaintenanceTask(
  launcher: MaintenanceLauncher,
  packs: Array<Pick<PackUpdates, 'frequency' | 'schedule'>>,
  current?: MaintenanceTask,
  now = new Date(),
): Promise<MaintenanceTask> {
  const task = current ?? (await readMaintenanceTask(launcher));
  if (!task.installed || task.foreign) return task;
  const times = taskTimes(packs, now);
  if (times.join(',') === task.times.join(',')) return task;
  await installMaintenanceTask(launcher, { times, wake: task.wake });
  return readMaintenanceTask(launcher);
}

export async function removeMaintenanceTask(name = MAINTENANCE_TASK_NAME): Promise<void> {
  await powershell(UNREGISTER, name);
}
