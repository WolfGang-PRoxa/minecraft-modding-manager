# Files and folders

Where Modding Manager keeps what it installs and what it remembers, and how the releases it reads are made.

## On the PC

| Location                                            | Content                                                                                                                                                                                                                                                     |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `%LOCALAPPDATA%\Programs\minecraft-modding-manager` | The app itself, replaced at each update, with `mpm.cmd` (the [commands](commands.md) in a terminal).                                                                                                                                                        |
| `%APPDATA%\Modding Manager\settings.json`           | The settings (see below).                                                                                                                                                                                                                                   |
| `%APPDATA%\Modding Manager\github-auth.json`        | The GitHub sign-in made in the app: the account name and the token, encrypted by Windows.                                                                                                                                                                   |
| `%APPDATA%\Modding Manager\curseforge-auth.json`    | Publishers: the CurseForge API key and the author token, encrypted by Windows (see [CurseForge account](settings.md#curseforge-account)).                                                                                                                   |
| `%APPDATA%\Modding Manager\journal.jsonl`           | The log of the Studio’s write operations, from the app as from the commands (see [Claude Code and commands](commands.md#several-operations-at-the-same-time)).                                                                                              |
| `%APPDATA%\Modding Manager\logs`                    | The error log, `modding-manager.log` (then `.1.log` and `.2.log`, 1 MB each): date, level and version on each line, unexpected errors of the app and of its window, failed actions. No token, no personal folder name. **Settings → About → Open the log**. |
| `%APPDATA%\Modding Manager\operation.lock`          | Present during a write operation: says which one, and who is doing it.                                                                                                                                                                                      |
| `%APPDATA%\Modding Manager\maintenance.json`        | Publishers: the last run of the [automatic updates](automatic-updates.md) of each modpack (result, updates tried, pending trial).                                                                                                                           |
| `%APPDATA%\Modding Manager\maintenance.lock`        | Present during a run of the automatic updates.                                                                                                                                                                                                              |
| `%APPDATA%\Modding Manager\cache`                   | The last list read on GitHub (shown offline) and the modpack descriptions already downloaded.                                                                                                                                                               |
| `%TEMP%\modding-manager`                            | The modpack zips being downloaded. Emptied automatically.                                                                                                                                                                                                   |
| `%LOCALAPPDATA%\Modding Manager\mises-a-jour`       | The installer of the app’s installed version, kept so that the next update only downloads what changed (see [Differential download](app-updates.md#differential-download)), and the one of an update in progress. The others are deleted at launch.         |
| `%LOCALAPPDATA%\Modding Manager\test-servers`       | Publishers: the Minecraft servers of the [tests](studio.md#testing-a-profile), one per loader and per version, downloaded once.                                                                                                                             |
| `%LOCALAPPDATA%\Modding Manager\test-clients`       | Publishers: the game folders of the test game’s players, emptied at each test.                                                                                                                                                                              |
| `%LOCALAPPDATA%\Modding Manager\test-reports`       | Publishers: the last result of each test, per profile.                                                                                                                                                                                                      |
| CurseForge’s `Instances` folder                     | The installed modpacks: one folder per profile.                                                                                                                                                                                                             |
| `.modding-manager`, next to the `Instances` folder  | The work folder of an installation in progress, deleted at the end (only kept if an update fails, so as to lose nothing).                                                                                                                                   |
| Contents folder (publishers)                        | The publisher’s modpacks, arranged for the Studio: see [The Studio](studio.md#choosing-the-contents-folder).                                                                                                                                                |

`%APPDATA%\Modding Manager` also contains the internal files of the app’s window (cache of the built-in browser…). This
whole folder is kept during an update or an uninstallation.

Up to 1.9, these names were those of the app’s former name, **Modpack Manager** (`%APPDATA%\Modpack Manager`,
`Programs\minecraft-modpack-manager`, `Modpack Manager.exe`, `.modpack-manager.json`), and up to 1.8 those of **Modpack
Downloader** (`%APPDATA%\Modpack Downloader`, `Programs\minecraft-modpack-downloader`, `Modpack Downloader.exe`,
`.modpack-downloader.json`). The update to 2.0.0 takes them over once: see [Moving to 2.0.0](app-updates.md#moving-to-200).

## The settings.json file

The app’s settings, shared with the [commands](commands.md). It is better to change them from the settings; to change
them by hand, close the app first.

| Field                        | Content                                                                                                                                                              |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `role`                       | `receiver`, `publisher`, or `null` before the first launch.                                                                                                          |
| `language`                   | The interface language: `en` or `fr`. `null` on a new installation until it is chosen; absent before 2.8.0 (the app then stays in French).                           |
| `repo`                       | The followed modpacks repository: `{ "owner": "…", "name": "…" }`.                                                                                                   |
| `instancesDir`               | The `Instances` folder chosen by hand, or `null` for automatic detection.                                                                                            |
| `openCurseForgeAfterInstall` | Open CurseForge after an installation (`true` by default).                                                                                                           |
| `shortcutPrompted`           | The shortcut offer received an answer.                                                                                                                               |
| `workspaceDir`               | The Studio’s contents folder.                                                                                                                                        |
| `lastView`                   | The last view shown (`library` or `studio`), reopened at launch.                                                                                                     |
| `lastRunVersion`             | The app’s version at the last launch: used to announce an update.                                                                                                    |
| `maintenanceClaude`          | Hand automatic updates that fail over to Claude Code (`false` by default).                                                                                           |
| `autoUpdate`                 | Install a new version of the app by itself, at launch and in the background (`true` by default).                                                                     |
| `launchAtStartup`            | Launch the app when Windows starts (`true` by default): `Modding Manager` value of the `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` key, with `--minimized`. |
| `launchMode`                 | Launched with Windows: `background` (default, in the background, notification area icon only) or `window` (window minimised in the taskbar).                         |
| `window`                     | Size and position of the window on opening: `mode` `maximized` (default) or `custom`, and `bounds` (`x`, `y`, `width`, `height`, in Windows pixels).                 |
| `backgroundHintShown`        | The “stays open in the background” balloon was shown the first time the window was closed.                                                                           |

## In an installed profile

The app adds two files to each profile it installs:

- **`.modding-manager.json`**, the marker: the modpack’s identifier, its version, its tag, the installation date and
  the list of elements provided by the modpack (`managedEntries`), used to know what to replace during an update. It
  also records what the version installed, to then recognise what the player changed: the fingerprint of each file of
  the `config` folder (`configFiles`) and the mods installed disabled (`disabledByDefault`). Mods, resource packs and
  shaders added from the Library are recorded there (`extras`: type, identifier, version, file and fingerprint), to be
  kept across updates. It is the only proof that a profile was installed by the app: without it, the profile is no
  longer updated in place, only recognised by its mods, and nothing can be added to it from the Library;
- **`.modpack-cover.png`** (or `.jpg`, `.webp`): the modpack’s image, used as the profile’s image in CurseForge.

The profile’s `minecraftinstance.json` file is the publisher’s, with the paths adapted to the player’s PC. During an
update, its player-specific settings are kept: profile identifier, installation date, last played date, number of
plays, allocated memory, Java arguments and profile image.

## Format of a modpack release

Each version of a modpack is a release of the followed repository:

- **tag**: `pack-<id>-v<version>`, for example `pack-hardcore-endgame-v3`;
- **title**: `<name> v<version>`;
- **text**: the version notes, in Markdown;
- **files**: the instance’s zip (`<id>-<version>.zip`), `modpack.json`, and an optional `cover.png`, `cover.jpg` or
  `cover.webp` image.

The `modpack.json` file describes the version:

| Field                                       | Content                                                                                                                                               |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schema`                                    | Format version: `1`.                                                                                                                                  |
| `id`                                        | The modpack’s identifier (lowercase letters, digits, hyphens).                                                                                        |
| `name`, `description`                       | Name and description shown.                                                                                                                           |
| `version`                                   | Version number.                                                                                                                                       |
| `minecraftVersion`, `modLoader`, `modCount` | Minecraft version, mod loader (`forge-47.2.0`, `neoforge-…`, `fabric-…`) and number of mods.                                                          |
| `archive`, `archiveSize`, `archiveSha256`   | Name, size and SHA-256 fingerprint of the zip, checked after each download.                                                                           |
| `cover`, `coverSha256`                      | Name and fingerprint of the image, or `null`.                                                                                                         |
| `modsSignature`                             | Mods fingerprint (see below).                                                                                                                         |
| `disabledMods`                              | The files of the `mods` folder installed disabled (see [Version settings](version-settings.md#disabling-mods-for-players)). Absent if there are none. |
| `keepPlayerConfigs`                         | `true` if an update keeps the configurations modified by the player. Absent otherwise.                                                                |
| `author`                                    | Owner of the repository.                                                                                                                              |
| `createdAt`                                 | Date of the version’s first publication.                                                                                                              |

A release without `modpack.json` is still accepted if its tag follows the convention and it contains a zip: its name
and version are then taken from the tag and the title. A draft release is never shown; a pre-release is marked
**Beta**.

## Format of a mod, resource pack or shader release

The mods, resource packs and shaders published by the Studio are releases of the same repository:

- **tag**: `mod-<id>-v<version>` (version declared by the jar: `mod-lma-v1.2.0-26.3`), `rp-<id>-v<N>` or
  `shader-<id>-v<N>`;
- **title**: `<name> <version>` for a mod, `<name> v<N>` for a pack;
- **files**: the version’s jars or zip, the optional image, and `content.json`.

The `content.json` file describes the version: `schema` (`1`), `type` (`mod`, `resourcepack` or `shader`), `id`,
`name`, `description`, `version`, `minecraftVersions`, `loaders` (`fabric`, `forge`, `iris`…), `files` (for each file:
name, size, SHA-256 and SHA-1 fingerprints, loaders and Minecraft versions), `cover` and `coverSha256`, `author` and
`createdAt`. The Library ignores a release without a readable `content.json` or whose tag does not match it, and
checks the fingerprint of each downloaded file. Older versions of the app, which only know modpacks, do not show them:
they have neither the `pack-` prefix nor `modpack.json`.

The `app-v<version>` releases of the app’s repository contain the installer of each version of the app, its blockmap
(`<installer>.exe.blockmap`, since 2.3.2: the list of its blocks, which lets only the changed ones be downloaded) and
its notes, taken from the [version history](../CHANGELOG.md), in English then in French.

## The mods fingerprint

To recognise a version in a profile it did not install, the app computes the fingerprint of its mods: the list of the
name (in lowercase) and size of each `.jar` file put directly in the `mods` folder, sorted, then summed up by SHA-256.
Disabled mods (`.jar.disabled`) and subfolders do not count. A profile without mods has no fingerprint.

Two profiles that have the same fingerprint have exactly the same mods. The computation only reads the list of files:
it takes a few tens of milliseconds, even for thousands of mods.

## Launch options

| Option                     | Effect                                                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--studio`                 | Opens the app on the Studio (publishers). Launched this way while it is already running, it switches to the Studio.                                                             |
| `--updated`                | Passed by the installer after an update: the app announces its new version.                                                                                                     |
| `--minimized`              | Launch with Windows: the app starts in the background or minimised, depending on `launchMode`. The installer also passes it to the app it restarts if its window was minimised. |
| `--background`             | Passed by the installer to the app it restarts if it was running in the background: it stays there.                                                                             |
| `--maintenance`            | Passed by the scheduled task: the app does, without a window, the [automatic updates](automatic-updates.md) whose turn has come, then closes.                                   |
| `--user-data-dir=<folder>` | Uses another data folder than `%APPDATA%\Modding Manager` (tests).                                                                                                              |

The installer accepts `/S` (silent installation: no question and no window) and `--updated` (update started by the
app: the **Update** window is shown, then the app is restarted with `--updated`).
