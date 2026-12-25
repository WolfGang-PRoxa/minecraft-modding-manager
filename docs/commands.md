# Claude Code and commands

Everything the Studio does also exists as commands: Claude Code can use them to manage the modpacks at the
publisher’s request, and they also run in a terminal. They work on the same folder, the same repository and the same
GitHub connection as the app: you can freely switch from one to the other.

## Connecting Claude Code

If [Claude Code](https://claude.com/claude-code) is installed on the PC, open **Settings → Claude Code and terminal**
(publisher mode) and click **Connect**. The app registers itself in Claude Code’s configuration (an MCP server named
`modding-manager`); the connection stays valid after the app’s updates. **Reconnect** makes it again, for example if
the app changed folder.

In a new Claude Code session, just ask for example:

- “How are my modpacks doing?”
- “Create v12 of LMA-26.3 from my CurseForge profile, write the notes and show me what will be published.”
- “Disable Sodium for players in Hardcore Endgame.”
- “Why did the last publication fail?”

Claude uses exactly the commands of this page. Before a publication, it shows the plan (what will be created, updated
or deleted on GitHub); deletions are final on GitHub, so it asks for approval. Claude Code also asks for permission
the first time it uses each tool. Claude replies in the app’s language.

Without Claude Code installed, the app shows the command that makes the same connection, to type once Claude Code is
installed.

## In a terminal

The installed app contains `mpm.cmd`, next to its executable:

```bash
%LOCALAPPDATA%\Programs\minecraft-modding-manager\mpm.cmd status
```

Without arguments, `mpm` lists its commands; `mpm <command> --help` details a command. Its messages are in the app’s
language (or the system’s, if the app has not been launched yet). From the app’s source code, it is
`npm run mpm -- <command>` (see [Development](development.md)).

Two shortcuts chain the preview, a confirmation and the operation:

```bash
mpm organize   # numbers the zips dropped by hand (old name: ranger)
mpm publish    # brings GitHub in line with the folder (old name: publier)
```

From the source code, `npm run modpacks:organize` and `npm run modpacks:publish` do the same.

## The commands

| Command                           | Effect                                                                                                                                                                                                                                              |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`                          | Overall status: contents folder, GitHub connection, what is waiting to be organised or published.                                                                                                                                                   |
| `packs list`                      | The modpacks, with their latest version and its status on GitHub.                                                                                                                                                                                   |
| `packs show`                      | A modpack in detail: info, settings, versions and notes.                                                                                                                                                                                            |
| `packs create`                    | Creates a modpack, optionally from a CurseForge profile (with its v1).                                                                                                                                                                              |
| `packs edit`                      | Changes a modpack’s name or description.                                                                                                                                                                                                            |
| `packs group`                     | Puts a modpack or a content in a [group](studio.md#organising-into-groups) of the left column, or takes it out (without `--group`).                                                                                                                 |
| `packs settings`                  | [Version settings](version-settings.md): excluded files, mods disabled for players, kept configurations, tests in the background.                                                                                                                   |
| `packs notes`                     | Writes a version’s notes.                                                                                                                                                                                                                           |
| `packs cover`                     | Changes or removes a modpack’s image.                                                                                                                                                                                                               |
| `packs link`                      | Links a modpack to the CurseForge profile its versions come from, or removes this link.                                                                                                                                                             |
| `packs delete`                    | Deletes a modpack (folder to the Recycle Bin, releases removed from GitHub).                                                                                                                                                                        |
| `profiles list`                   | The PC’s CurseForge profiles, sorted by folder as in CurseForge, each facing its modpack: up to date, or changed since its latest version.                                                                                                          |
| `versions create`                 | Creates a modpack’s next version from a CurseForge profile.                                                                                                                                                                                         |
| `versions contents`               | The mods and files of a zip.                                                                                                                                                                                                                        |
| `versions file`                   | The text of a file of a zip (configuration, script…).                                                                                                                                                                                               |
| `versions strip`                  | Removes from a zip the files excluded in the settings.                                                                                                                                                                                              |
| `versions delete`                 | Deletes a version (zip to the Recycle Bin, release removed from GitHub).                                                                                                                                                                            |
| `content create`                  | Creates a [mod](studio.md#mods) or a [plugin](studio.md#plugins) (from the folder of its jars), a [resource pack or a shader](studio.md#resource-packs-and-shaders) (from its folder or a zip): `--type mod`, `resourcepack`, `shader` or `plugin`. |
| `content versions`                | The versions of a mod, a resource pack or a shader (status on GitHub and CurseForge), and for a mod those of its linked folder to import.                                                                                                           |
| `content import`                  | Mod or plugin: copies versions from the linked folder into the Studio (by default the most recent missing one).                                                                                                                                     |
| `content zip`                     | Resource pack or shader: zips the linked folder as the next version.                                                                                                                                                                                |
| `content source`                  | Links a content to another folder, or removes this link (`--unlink`).                                                                                                                                                                               |
| `content minecraft`               | Gives the Minecraft versions of a resource pack, a shader or a plugin.                                                                                                                                                                              |
| `content notes`                   | Writes the notes of a content’s version.                                                                                                                                                                                                            |
| `content delete`                  | Deletes a content’s version (files to the Recycle Bin, release removed from GitHub).                                                                                                                                                                |
| `content curseforge`              | Uploads a content’s version to its CurseForge project (it goes through moderation).                                                                                                                                                                 |
| `updates check`                   | Looks on CurseForge for updates of a profile’s mods, texture packs and shaders, for the same Minecraft version and the same loader, with the dependencies that would be missing. Changes nothing.                                                   |
| `updates changelog`               | The release notes of a CurseForge file, to judge an update.                                                                                                                                                                                         |
| `updates apply`                   | Creates the trial copy `<profile> (essai)`, with the updates: the original profile is not touched.                                                                                                                                                  |
| `updates promote`                 | Copies the approved trial into the original profile, then puts the trial in the Recycle Bin.                                                                                                                                                        |
| `updates discard`                 | Discards the trial (Recycle Bin).                                                                                                                                                                                                                   |
| `tests check`                     | Checks a profile’s files without launching the game: duplicates, dependencies missing or in a refused version, incompatibilities, wrong loader.                                                                                                     |
| `tests server`                    | Starts a dedicated server with the profile’s mods, then stops it: the test that finds most incompatibilities.                                                                                                                                       |
| `tests players`                   | Test game: the server starts, then real Minecraft clients join it and play for a while.                                                                                                                                                             |
| `tests all`                       | All of a profile’s tests in a row: files, then game with players (server included).                                                                                                                                                                 |
| `maintenance status`              | [Automatic updates](automatic-updates.md): settings of each modpack, last and next run, scheduled task.                                                                                                                                             |
| `maintenance configure`           | Sets a modpack’s automatic updates: calendar (repetition, days, time, period, removed or added runs), betas, automatic publication, pinned mods.                                                                                                    |
| `maintenance calendar`            | The calendar of all modpacks: the planned automatic runs, day by day (`--days`, `--skipped`).                                                                                                                                                       |
| `maintenance run`                 | Starts a run: updates, trial copy and tests, for the given modpacks, those whose turn has come (`--due`), or all.                                                                                                                                   |
| `maintenance validate`            | Approves a modpack’s pending trial: it becomes the next version, published (unless `--no-publish`).                                                                                                                                                 |
| `maintenance discard`             | Discards a modpack’s pending trial.                                                                                                                                                                                                                 |
| `maintenance schedule`            | Creates (`--wake`) or removes (`--off`) the Windows scheduled task, which runs at the calendars’ times.                                                                                                                                             |
| `organize plan`, `organize apply` | Preview, then numbering of the zips dropped by hand.                                                                                                                                                                                                |
| `publish plan`, `publish apply`   | Preview of the publication, then publication.                                                                                                                                                                                                       |
| `curseforge link`                 | Links a modpack or a mod to its CurseForge project (number, page address or slug).                                                                                                                                                                  |
| `curseforge targets`              | Where the modpack is published (GitHub or not) and the files attached to its CurseForge export.                                                                                                                                                     |
| `curseforge export`               | Creates the CurseForge export of a version in a file, to check it.                                                                                                                                                                                  |
| `curseforge publish`              | Uploads a version to CurseForge (it goes through moderation).                                                                                                                                                                                       |
| `curseforge versions`             | The versions of the CurseForge project, sent by the app or from the website, and their state (under moderation, approved, rejected…).                                                                                                               |
| `modrinth link`                   | Links a mod to its Modrinth project (address, slug or identifier), or removes this link (`--unlink`).                                                                                                                                               |
| `modrinth publish`                | Uploads a mod’s version to its Modrinth project.                                                                                                                                                                                                    |
| `modrinth versions`               | The versions of a mod’s Modrinth project, matched with the local versions.                                                                                                                                                                          |
| `hangar link`                     | Links a plugin to its Hangar project (address or name), or removes this link (`--unlink`).                                                                                                                                                          |
| `hangar publish`                  | Uploads a plugin’s version to Hangar, for Paper.                                                                                                                                                                                                    |
| `hangar versions`                 | The versions of a plugin’s Hangar project.                                                                                                                                                                                                          |
| `releases delete`                 | Removes from GitHub releases whose zip is no longer in the folder.                                                                                                                                                                                  |
| `curseforge status`               | Whether the CurseForge API key and the author token are there and accepted (without ever showing them).                                                                                                                                             |
| `modrinth status`                 | Whether the Modrinth token is there and accepted, and which account it belongs to (without ever showing it).                                                                                                                                        |
| `hangar status`                   | Whether the Hangar API key is there and accepted, and which account it belongs to (without ever showing it).                                                                                                                                        |
| `journal`                         | The latest operations, from the app as from the commands.                                                                                                                                                                                           |

A modpack is referred to by its folder name, its identifier or its display name, case ignored:
`mpm packs show lma-26.3`. A CurseForge profile, by its name (its folder’s) or the path of its folder. Required
parameters can be given without their name, in order.

**`updates check`** needs the CurseForge API key (see [CurseForge account](settings.md#curseforge-account)). It checks
a modpack’s source profile (`--pack`) or a given profile (`--profile`), in stable versions only, unless with `--beta`.
Files put by hand in `mods` (unknown to CurseForge) are listed but never updated.

Updates are never applied directly to the profile: **`updates apply`** creates a trial copy next to it,
`<profile> (essai)`, with the new files (downloaded from CurseForge and checked). Restart CurseForge to see it and play
on it. An update whose author forbids downloading outside CurseForge is left out: it has to be done in CurseForge (the
app and its automatic runs take it from the CurseForge website, see
[Automatic updates](automatic-updates.md#what-a-run-does)). Then:

- **`updates promote`** copies into the profile the files changed or added by the trial; the profile’s worlds,
  settings and disabled mods remain its own. CurseForge (including in Overwolf) is closed while writing, then reopened
  (refused if Minecraft is running from the profile or its trial). All or nothing: if a file stays locked, the profile
  is put back as it was. The trial goes to the Recycle Bin. All that is left is to create the modpack’s new version
  (`versions create`);
- **`updates discard`** puts the trial in the Recycle Bin without changing anything in the profile.

Before keeping a trial or publishing a version, test the profile (or its trial):

- **`tests check`** reads the mods without launching the game, in a few seconds: a mod present twice, a required
  dependency missing or in a version the mod refuses, a mod made for another version of Minecraft or of the loader, two
  mods declared incompatible, a mod made for another loader (Fabric in a Forge profile…). It also lists the mods that
  only work in the game.
- **`tests server`** starts a real Minecraft server with the profile’s mods, without a window or an account, until it
  is ready, then stops it. A few minutes; the first time for a version of Fabric, Forge or NeoForge, it downloads the
  server (then kept in `%LOCALAPPDATA%\Modding Manager\test-servers`). Mods reserved for the game (Sodium, Iris,
  Oculus…) are left out. In case of a crash, the report gives its cause and the suspected mods; otherwise, `logIssues`
  notes the errors of its log. This local server accepts the
  [Minecraft End User License Agreement](https://aka.ms/MinecraftEULA) for its user.
- **`tests players`** also has real Minecraft clients play on this server (`--players 1` to `4`, 2 by default;
  `--play-seconds` for the playing time; `--background` or `--no-background` to hide the game windows or not, for this
  test only): offline games, without an account, with all the profile’s mods. They are
  scattered in the world, at night, then the test checks that none crashed or was disconnected. `unavailable` says the
  test could not be run here (profile never launched from CurseForge, not enough memory). See
  [Testing a profile](studio.md#testing-a-profile).
- **`tests all`** chains `tests check` and `tests players`, like **Test everything** in the Studio.

To publish on CurseForge, the project must exist (it is created once on the CurseForge website) and the author token
must be saved ([CurseForge account](settings.md#curseforge-account)):

- **`curseforge link`** links the modpack to the project. For a project that already has versions, numbering
  continues after the highest one (after `My Pack_V27.zip`, the next version is v28), and the files attached to the
  export are those of the latest published version (texture packs, shader settings…). `curseforge targets` changes
  them, and `--no-github` publishes the modpack only on CurseForge: its GitHub releases are then never touched again.
- **`curseforge publish`** exports the version in CurseForge’s format (`manifest.json`, `modlist.html`, attached
  files: like CurseForge’s export), shows it under the name `<name>_V<N>.zip` with its notes, and sends it. A mod that
  does not come from CurseForge blocks the upload: moderation would refuse it. The version then goes through
  moderation; `curseforge versions` lists all the project’s versions (also those uploaded from the website) and
  follows their state. A number already on CurseForge is no longer published there. The server pack is still attached
  by hand on the website.

For a **mod**, `content create --source <folder>` creates the mod from the folder of its jars (see
[Mods](studio.md#mods)), `content versions` shows its versions and those to import, `content import` copies them. For
a **resource pack** or a **shader**, `content create --type resourcepack` (or `shader`) starts from its folder or a
zip, `content zip` makes the next version from it and `content minecraft` gives its Minecraft versions (see
[Resource packs and shaders](studio.md#resource-packs-and-shaders)). All are published on GitHub like modpacks
(`publish plan`, `publish apply`). `curseforge link` links them to their CurseForge project, then `content curseforge`
sends a version there. Likewise, `modrinth link` links them to their Modrinth project and `modrinth publish` sends a
version there (token in [Modrinth account](settings.md#modrinth-account)). A **plugin** (`content create --type
plugin`) is published on Modrinth and on Hangar: `hangar link`, then `hangar publish` (key in
[Hangar account](settings.md#hangar-account)).

The **`maintenance`** commands do the [automatic updates](automatic-updates.md): `maintenance run` chains, for each
modpack, `updates check`, `updates apply`, `tests check` and `tests players` on the trial, then leaves the update
ready (`maintenance validate` or `maintenance discard` afterwards), or publishes it if the modpack is set up that way
(`maintenance configure --auto-publish`). A modpack’s calendar is also set with `maintenance configure`
(`--repeat weeks --weekdays 1 --weekdays 4 --time 04:00`, `--skip 2026-12-24`, `--add 2026-12-26T10:00`…) and is read,
for all modpacks, with `maintenance calendar`. `maintenance schedule` only works from the installed app: the scheduled
task launches its executable.

**`publish apply`** requires the fingerprint given by `publish plan`: if the folder or GitHub changes between the two,
the publication is refused and the preview has to be done again. This is what guarantees that what is published is
indeed what was seen in the preview.

## Options

| Option                      | Effect                                                                         |
| --------------------------- | ------------------------------------------------------------------------------ |
| `--json`                    | Result as JSON, for a program. An error gives `{ "ok": false, "error": "…" }`. |
| `--yes`, `-y`               | Does not ask for confirmation (deletions, publication).                        |
| `--dir <folder>`            | Contents folder to use.                                                        |
| `--repo <owner/repository>` | GitHub repository to publish on.                                               |

From the source code, options go after `--`: `npm run mpm -- publish plan --dir "D:\Modding Manager"`.

## Folder, repository and connection

**The contents folder** is, in this order: the one of the `--dir` option, the one of the `MODPACKS_DIR` environment
variable, the one chosen in the app, and finally `C:\Users\<name>\Modding Manager` if it exists (failing that, the
old default folder `C:\Users\<name>\Modpacks`).

**The repository** is the one of the `--repo` option, otherwise the one chosen in the app (**Settings → Usage**).

**The GitHub connection** is the first one found among:

1. the sign-in made in the app;
2. the `GITHUB_TOKEN` environment variable;
3. a `.env` file in the current folder, containing `GITHUB_TOKEN=…` (ignored by git);
4. the GitHub CLI session (`gh auth login`).

## Several operations at the same time

Only one write operation (creating a version, organising, publishing, deleting) runs at a time, whether in the app, in
a terminal or with Claude. Another request meanwhile answers “Please wait: publishing (the command line) is in
progress”; the app’s update also waits.

The app follows the changes made by the commands: the Studio updates by itself.

Each write operation is recorded in a log (`journal.jsonl`, next to the [settings](files.md#on-the-pc)): when, by whom
(the app, the command line or Claude), and with what result. `mpm journal` shows it.

## Differences with the Studio

- The commands publish **whatever the role** chosen in the app: they are author tools.
- Deleted zips and folders go to the Windows Recycle Bin, as from the Studio.
- The order of the zips to organise is chosen in the Studio; `organize` numbers them from the oldest to the newest.
