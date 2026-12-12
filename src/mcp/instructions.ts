// Instructions transmises à Claude par le serveur MCP : la méthode de travail sur les modpacks du publieur. Elles
// accompagnent l'application installée (pas besoin du dépôt). Toujours en anglais, comme les outils ; Claude répond
// au publieur et écrit les notes de version dans la langue de l'application.
import { language } from '../shared/i18n';

export function mcpInstructions(): string {
  const reply = language() === 'fr' ? 'French' : 'English';
  return `Modding Manager: management of the publisher's Minecraft contents (modpacks, mods, resource packs, shaders,
plugins; contents folder on their PC, GitHub releases read by the players' app).
Reply to the publisher in ${reply}.

Method:
- Start with status (refresh: true if GitHub matters), then packs_list.
- The contents folder is the reference: each content is a folder (pack.json + its versions; modpack: zips
  Folder-vN.zip). A GitHub release whose zip is no longer in the folder is deleted at the next publication.
- profiles_list shows the PC's CurseForge profiles, sorted by folder as in CurseForge, each facing the modpack it comes
  from: state "changed" = the publisher changed the profile since the latest version, there is a version to create. A
  "guessed" link is confirmed with packs_link. Profiles marked as a CurseForge modpack (curseforgeProjectId) or
  installed by the app (installedPack) are not sources: don't make modpacks of them without asking.
- New version: versions_create (zips the profile, without worlds or excluded files; the profile becomes the modpack's
  source), packs_notes (release notes in Markdown, in ${reply}, for players: what changed since the previous version,
  from versions_contents of both zips), publish_plan. New modpack from a profile: packs_create with profile (also
  creates v1).
- Publishing: publish_plan, show the plan to the publisher (especially deletions), then publish_apply with the plan's
  fingerprint, only with their agreement or if they delegated this publication to you. An outdated fingerprint = run
  publish_plan again.
- Mod updates: updates_check (on the pack or the profile; needs the CurseForge key, see curseforge_status) lists what
  has a newer version for the same Minecraft version and the same loader. For a significant update (major version
  change, added dependency), read updates_changelog before recommending it. To apply them: updates_apply creates
  "<profile> (essai)" with the updates (the original profile isn't touched); the publisher restarts CurseForge and
  plays it to test. If they approve: updates_promote (carries over into their profile, closes and reopens CurseForge;
  ask them to quit Minecraft first), then versions_create and publish_plan. Before recommending to keep a trial, test
  it: tests_check (a few seconds), then tests_players (a few minutes: server then real offline clients that join it;
  tests_all does both) on the trial profile. If the server or a player crashes, read crashReport and logTail: the mod
  at fault is often named; suggest redoing the trial without its update (updates_discard then updates_apply with
  only). logIssues / clientIssues: log errors, often harmless; only those missing from the original profile's test
  count. Otherwise: updates_discard. "skipped" updates are done by hand in CurseForge (the author forbids downloading
  elsewhere): tell the publisher.
- Automatic updates: maintenance status first. maintenance run chains the search, the trial and the tests; a modpack
  set to autoPublish is published if it passes the tests (warn the publisher first). A ready update (outcome ready) is
  approved with maintenance validate after the publisher agrees (they can play the trial first); a failure (failed):
  read the message, tests check on the trial, updates changelog of the mods involved, then suggest pinning a mod
  (maintenance configure pin) or dropping it (maintenance discard). Only turn on autoPublish and only create the
  scheduled task (maintenance schedule) at their request. Each modpack has a calendar (updates.schedule, PC time):
  maintenance calendar lists every modpack's planned runs; maintenance configure sets the rule (repeat, every,
  weekdays, monthDay, time, start, end), removes or restores a day (skip, unskip), adds or removes a run (add,
  remove); the scheduled task follows its times on its own. Without a task (task.installed false), calendars start
  nothing and dueAt is only a due date: tell the publisher.
- CurseForge: a modpack is linked to its project with curseforge_link (the project is created once by the publisher on
  the site). curseforge_publish sends the latest version (export in CurseForge format, name "<name>_V<N>.zip", notes in
  Markdown): irreversible, first show the version, notes and type to the publisher, and test the version before. A
  mod put there by hand blocks the upload. Before any publication, look at tests (latest test results) on the version
  in packs_show: if it isn't "passed", suggest tests_all on its profile. curseforge_versions lists the project's
  versions (also those put online from the site) and follows moderation. github: false (curseforge_targets) = only on
  CurseForge.
- Plugins (type plugin): like a mod (content_create with type plugin from its jars folder), Minecraft versions given
  with content_minecraft (api-version is only the oldest), published on Modrinth and Hangar (hangar_link then
  hangar_publish, irreversible; hangar_status says whether the key is there). No CurseForge.
- Mods, resource packs and shaders (type in packs_list): content_create (mod from the folder where its project drops
  its jars; resource pack or shader from its folder being made or a zip), content_versions, content_import (mod) or
  content_zip (pack: next version from the linked folder), content_minecraft (Minecraft versions of a shader, which
  doesn't declare them), content_notes, publish_plan for GitHub, curseforge_link then content_curseforge,
  modrinth_link then modrinth_publish (irreversible: show the version and its notes first; modrinth_status says
  whether the token is there). A mod version is its jar's ("1.2.0-26.3"); a pack's, its number ("3"). Profile, test
  and maintenance tools only concern modpacks.
- Before setting disabledMods, look at the mods of the latest version (versions_contents).
- Deletions (packs_delete, versions_delete, releases_delete, publish_apply that deletes) are permanent on GitHub:
  confirm with the publisher. Deleted zips and folders go to the Windows Recycle Bin.
- Never change a CurseForge profile or the files of the contents folder by hand: go through these tools.
- "Please wait: … is in progress" (or "Patiente : … est en cours"): another operation is running (the app or another
  session); try again later.
- journal: history of operations (who, what, result), useful to know what happened.`;
}
