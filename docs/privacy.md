# Privacy and security

Modding Manager collects no data and sends nothing to its authors on its own. This page details what goes over the
network, what stays on the PC, and how the app protects what it installs.

## What is sent, and to whom

The app contacts GitHub: `api.github.com`, `github.com` and its file servers. In publisher mode, it also contacts
CurseForge, Modrinth and Hangar, with the keys and tokens the publisher entrusted to it, and, for tests, the servers of
Minecraft and of its loaders. It contains neither usage statistics nor advertising.

| When                                                                          | What is requested from GitHub                                                                                                                                                |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| At launch, then at each check (every 5 and 10 minutes by default, adjustable) | The release feed of the followed repository and of the app’s, then, if it changed (or every 30 minutes), the list of their releases, without any information about the user. |
| When installing a modpack                                                     | The zip and the image of the chosen version.                                                                                                                                 |
| To show an account or a repository                                            | The profile picture (avatar) of the GitHub account concerned.                                                                                                                |
| When updating the app                                                         | The installer of the new version.                                                                                                                                            |
| In publisher mode                                                             | With the publisher’s token: checking their rights on the repository, then publishing their releases.                                                                         |
| When sending a report                                                         | The text typed, and the technical information if attached.                                                                                                                   |

| When                                                           | What is requested from CurseForge (publishers), with the publisher’s key or token                 |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| When saving the key or the token                               | A request that checks that CurseForge accepts it.                                                 |
| When looking for mod updates                                   | The files available for the profile’s mods, and their release notes.                              |
| When applying updates                                          | The files of the chosen mods (`edge.forgecdn.net`).                                               |
| When linking a modpack to its project, or opening its versions | The project and its versions, and the files attached to its latest version.                       |
| When publishing a version on CurseForge                        | The version’s export (list of mods, attached files), its notes and its type; for a mod, its jars. |

| When                                                       | What is requested from Modrinth (`api.modrinth.com`, publishers), with the publisher’s token |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| When saving the token                                      | The token’s account, to check that Modrinth accepts it.                                      |
| When linking a mod to its project, or showing its versions | The project and its versions, and the projects of its dependencies.                          |
| When publishing a version of a mod on Modrinth             | Its jars, its notes, its number and its type.                                                |

| When                                                          | What is requested from Hangar (`hangar.papermc.io`, publishers), with the publisher’s key |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| When saving the key, and before each exchange                 | The key, exchanged for a session token.                                                   |
| When linking a plugin to its project, or showing its versions | The project and its versions.                                                             |
| When publishing a version of a plugin                         | Its jar, its notes, its version and its Minecraft versions.                               |

| When                                          | What is requested elsewhere (publishers)                                                                                                                                                                                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| At the first test of a profile on a server    | The server of its loader: `meta.fabricmc.net` (Fabric), `maven.minecraftforge.net` (Forge) or `maven.neoforged.net` (NeoForge), then the Minecraft server and its libraries (`piston-data.mojang.com`, `libraries.minecraft.net`, and `maven.fabricmc.net` for Fabric). |
| During a test (server or game with players)   | The server and the test games only connect to each other, on the PC, without an account. As during an ordinary game, Minecraft and some mods may contact their own services (update checks, for example).                                                               |
| With **Hand failures over to Claude Code** on | The summary of a failed run of the automatic updates (modpack name, updates tried, test message) is sent to Claude Code, installed on the PC, which passes it on to Anthropic with the publisher’s Claude account. Off by default.                                      |

The **Buy me a coffee** button sends nothing: it opens the developer’s Buy Me a Coffee page in the browser. To know
whether it may offer to hide it, the app asks GitHub which account is connected, as it already does to show it; the
owner’s choice is kept in `%APPDATA%\WolfGang-PRoxa\soutien.json`, shared with the developer’s other apps.

Like any website, these services see the PC’s IP address during these exchanges. No other information is passed on to
any other system.

## What stays on the PC

- **The settings** and the **cached list**, in `%APPDATA%\Modding Manager` (see [Files and folders](files.md)), and
  for a publisher the servers, games and results of the tests, in `%LOCALAPPDATA%\Modding Manager`.
- **The GitHub connection**: the token is encrypted by Windows (DPAPI), with a key tied to the Windows session. Another
  Windows account, or a copy of the file on another PC, cannot read it. **Sign out** deletes it.
- **The CurseForge API key, the author token, the Modrinth token and the Hangar key** (publishers): encrypted the same
  way. **Remove** deletes them.
- **What the app reads to work**, without ever sending it: the location of CurseForge (in the Windows registry), the
  folder of its profiles (in its logs), the list of profiles and their mods, and the list of running programs (to know
  whether CurseForge or Minecraft are running).
- **What it changes on the PC, only on request**: a shortcut (desktop or chosen location), the scheduled task of
  automatic updates (publishers), the connection of Claude Code to the app.

## Download integrity

- **Modpacks**: the SHA-256 fingerprint of each downloaded zip is compared with the one published in its
  `modpack.json` (failing that, with the one GitHub computes for the zip), and its size with the announced one. A
  damaged or modified file is refused before any installation, and a modpack without a known fingerprint is not
  installed.
- **App updates**: the SHA-256 fingerprint of the downloaded installer is compared with the one GitHub computes for
  the published file; without it, the update is not downloaded. The address and the version come from the releases
  read by the app itself.
- **Mods updated by the Studio** (publishers): the SHA-1 fingerprint published by CurseForge is checked before the file
  reaches the profile; a file without a fingerprint is left to update in CurseForge.
- **Test servers** (publishers): the Forge and NeoForge installers are compared with the SHA-256 fingerprint published
  next to them. Fabric publishes none for its server launcher: only HTTPS protects it.
- **Extraction**: a zip that would contain a path going outside the profile’s folder is refused.
- **Updating a modpack**: the old version is set aside before being replaced; in case of failure, nothing is deleted.

## Installer signature

The installer is not signed for now: Windows shows “Windows protected your PC” (see [Installation](installation.md)).
Its integrity is still checked: an update downloaded by the app is compared with the SHA-256 fingerprint GitHub
computes for the published file. An installer downloaded by hand should only be taken from the
[official releases page](https://github.com/WolfGang-PRoxa/minecraft-modding-manager/releases).

Free signing by [SignPath Foundation](https://signpath.org), reserved for open source projects, requires a project
already known to the public: it will be requested again later. Once in place, the file’s properties will show the
publisher **SignPath Foundation**, and only the installers built by GitHub Actions from the public repository will be
signed, after a manual approval by the maintainer. The full signing policy is in the
[repository’s README](https://github.com/WolfGang-PRoxa/minecraft-modding-manager#code-signing-policy).

## App protection

- The app’s window is isolated from the system: it only accesses the PC’s files through the functions provided by the
  app, and only shows its own content. It runs no script written in the page and opens no connection: everything goes
  through the app.
- Camera, microphone, location and other permissions are refused to the window; only writing to the clipboard
  (**Copy** button of the GitHub sign-in code) is allowed.
- The **Open** buttons only open folders in File Explorer, never a file or a program.
- Links open in the browser, and only if they use `https`.
- The Studio only opens the zips of the contents folder.
- Only one modpack installation, and one Studio operation, happen at a time; the app’s update waits for them to
  finish.

## Reports

A report becomes a **public** issue of the app’s repository. It contains the text typed and, if attached, the
technical information shown in the form before sending: versions of the app and of Windows, role, followed
repository, state of CurseForge, installed modpacks and the app’s language. It contains neither folder paths nor
account names. See [Reporting a problem](reporting.md).

The maintainer is notified by a service of their own, which passes the issue’s text (title, description, latest
comments, name of its author’s GitHub account) to a Claude Code session of their Anthropic account, to assess its risk
before any automatic fix. Like the issue itself, this text is public, and so is the assessment (on a branch of the
repository, until the issue is settled).
