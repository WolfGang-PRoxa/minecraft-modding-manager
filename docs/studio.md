# The Studio

The Studio is the publisher’s view. It shows the CurseForge profiles, arranged as in CurseForge, each facing the
modpack that comes from it: the one that changed since its latest version stands out at a glance. This is where the
versions of the modpacks are created; the Studio numbers them and brings the GitHub releases in line with the folder,
in a few clicks. It is reserved for the publisher role (see [Becoming a publisher](publisher.md)) and opens with the
**Studio** tab of the title bar.

## The principle: the folder is the reference

The contents folder, on the publisher’s PC, is the reference. GitHub is its mirror: at each publication, the Studio
compares the two and offers exactly the changes that bring GitHub in line with the folder.

| On the PC                                       | On GitHub, at publication                               |
| ----------------------------------------------- | ------------------------------------------------------- |
| New organised zip (`My_Pack-v3.zip`)            | New release `pack-<id>-v3` (zip, `modpack.json`, image) |
| Zip, image, name, description or notes modified | Release updated                                         |
| Zip deleted                                     | Release **deleted**, with its tag                       |
| Modpack folder deleted                          | All its releases **deleted**                            |

Two exceptions protect what is published:

- a modpack **in error** (unreadable `pack.json` file, two zips for the same number…) is never touched on GitHub
  until the error is fixed;
- the releases of the app itself (`app-v…`) are never touched.

## Choosing the contents folder

At the first opening, the **Welcome to the Studio** screen offers:

- **Use `C:\Users\<name>\Modding Manager`**: the default folder, created if it does not exist (up to 2.2.0, it was
  `C:\Users\<name>\Modpacks`; a folder already chosen stays in place);
- **Choose another folder…**: any folder, on any drive.

The folder can then be changed in [Settings → Content folder](settings.md#content-folder). If it can no longer be
found (drive unplugged, folder moved), the Studio shows **Content folder not found** and asks where it is.

This folder contains **one subfolder per content** (modpack, mod, resource pack, shader or plugin):

```
Modding Manager/
  Hardcore_Endgame/
    Hardcore_Endgame-v1.zip     ← organised versions (numbered)
    Hardcore_Endgame-v2.zip
    my-latest-update.zip        ← dropped zip, not organised yet
    cover.png                   ← modpack image (optional, 16:9)
    pack.json                   ← managed by the Studio: name, description, notes, settings
  My_Mod/                       ← another content (mod, resource pack…)
  .studio-cache.json            ← zip analyses, kept in cache
```

A zip put directly at the root belongs to no modpack: the Studio flags it (**Zips outside any modpack**) and ignores
it. Folders whose name starts with a dot are ignored.

## The Studio screen

On the left, the tree of [CurseForge profiles](#curseforge-profiles), headed by **All my content**. On the right,
what is selected there: all the contents (modpacks, mods, resource packs, shaders and plugins), or a profile and its
modpack. The contents of the same section can be gathered there into [groups](#organising-into-groups).

At the top of the right part, **My content** and the path of the folder (a click opens it in File Explorer), then the
buttons:

- **Guide** opens this help page;
- **New modpack** creates the folder of a new modpack;
- **New content** creates a [mod](#mods), a [resource pack or a shader](#resource-packs-and-shaders), or a
  [plugin](#plugins);
- **Organise the zips** numbers the dropped zips (the number of zips to organise is shown);
- **Publish to GitHub** shows the changes to publish, then applies them (their number is shown).

Below, boxes sum up the situation:

| Box                                         | Meaning                                                                                                     |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Everything is online.**                   | GitHub matches the folder exactly. **Check** reads GitHub again.                                            |
| **N changes to publish**                    | New versions, updates and deletions waiting. **View and publish** opens the preview.                        |
| **N zips to organise**                      | Dropped zips are waiting for their version number.                                                          |
| **GitHub is not connected.**                | No GitHub connection: **Connect GitHub** opens the settings.                                                |
| **GitHub cannot be reached.**               | No internet connection, or GitHub refused the request. **Try again** reads GitHub again.                    |
| **The repository … is private**             | Players see nothing: the repository must be made public on GitHub.                                          |
| **This GitHub account cannot publish to …** | The connected account does not have write access to the repository.                                         |
| **Zips outside any modpack**                | Zips are at the root of the folder: they need to be moved into their modpack’s folder.                      |
| **“…” will be removed from GitHub.**        | This modpack’s folder no longer exists: its releases will be deleted. **Remove now** does it straight away. |

The Studio watches the folder: a zip copied, renamed or deleted in File Explorer appears within a second. The first
time it sees a zip, it analyses it (content, fingerprint): an **Analysing …** badge appears at the bottom left during
the computation, which is then kept in cache. The **Refresh** button of the title bar reads the folder and GitHub
again.

## A modpack’s card

Each modpack has its card:

- its **image** (a click opens **Info and image**), its **name**, its **identifier** (in small print) and its
  description;
- a line that gives **the version present in CurseForge** (see below);
- where it is published (GitHub, [CurseForge](publishing.md#publishing-on-curseforge), or both), and the pace of its
  [automatic updates](automatic-updates.md), with the update ready to approve if there is one;
- the badges of the [version settings](version-settings.md) in use (excluded files, disabled mods, kept
  configurations): a click opens the setting;
- the **Info and image**, **Settings**, **Create vN from CurseForge** and **Open folder** buttons, and the bin
  (**Delete the modpack**);
- in red, the **errors** that prevent its publication;
- then one line per zip: zips **to organise** first, **versions** from the newest to the oldest, and the versions
  still on GitHub whose zip has disappeared.

A version line gives the zip’s name, its size, the Minecraft version, the mod loader, the number of mods and the
file’s date, as well as the analysis warnings (worlds included, useless files, files excluded in the settings…).
Below, its badges (status on GitHub, on CurseForge, tests); on the right, the **Contents**, **Notes** (or **Add
notes**) buttons and the bin.

Files can be **dragged and dropped** onto a card: zips are copied into the modpack’s folder, an image replaces its
cover image, and other files are ignored.

## Statuses

| Status                    | Meaning                                                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Online**                | Published on GitHub, identical to the folder.                                                                                     |
| **To publish**            | Not on GitHub yet: it will be created at the next publication.                                                                    |
| **Modified**              | On GitHub, but something changed (zip, image, name, description, notes or version settings). Hovering over the status shows what. |
| **Not publishable**       | The zip is rejected, or the modpack is in error.                                                                                  |
| **GitHub not checked**    | GitHub could not be read yet.                                                                                                     |
| **Will be removed**       | Its release is on GitHub but its zip is no longer in the folder: it will be deleted.                                              |
| **To organise**           | Dropped zip, not numbered yet. The line gives the number it will receive.                                                         |
| **Rejected**              | Unusable zip (see [What a zip must contain](versions.md#what-a-zip-must-contain)).                                                |
| **Version on CurseForge** | This version is the one of one of the PC’s CurseForge profiles.                                                                   |

## CurseForge profiles

The left column shows the folders in which profiles are arranged in CurseForge, then the profiles that are in no
folder. A click on a folder collapses it; **Search for a profile…** filters by profile or modpack name; the circular
arrow reads the profiles again (after a change in CurseForge).

Each profile gives its Minecraft version, its mod loader and, if it has one, the modpack that comes from it. A badge
sums up its state:

| Badge  | Meaning                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------- |
| Green  | **Up to date**: the profile has exactly the mods of the modpack’s latest version.                                   |
| Blue   | **Changed**: its mods are those of no version. It was modified since the latest one: enough to create the next one. |
| Orange | It has the mods of a version **older** than the latest.                                                             |
| Grey   | Its modpack has **no version** yet.                                                                                 |

`CF` marks a profile installed from a modpack published on CurseForge; an arrow, a profile installed by the app from
GitHub (a player’s copy, never the source of a modpack).

A click on a profile shows its details, the action that fits its state, then its modpack’s card:

- **Create a modpack from this profile**: asks for its name (the profile’s, by default), creates the modpack and
  zips its v1 straight away; the profile becomes its source;
- **Create vN from this profile**: the next version, with this profile already chosen (see
  [Creating the version from CurseForge](versions.md#creating-the-version-from-curseforge));
- **Link**: choose the modpack that comes from this profile, if it already exists;
- **Confirm**: the Studio guessed this link (same mods as a version, or same name); confirming it keeps it, even if
  the profile changes or is renamed;
- **Unlink** removes the link; **On CurseForge** opens the page of the modpack of a profile installed from
  CurseForge; **Open folder** opens the profile’s folder.

Creating a version from a profile links it to the modpack: the profile of the latest version is always the
reference. Modpacks whose profile is not (or no longer) in CurseForge are listed at the bottom, under **Modpacks
without a profile**.

> [!NOTE]
> The app never modifies CurseForge profiles or folders: it only reads them.

### Updating mods

A profile’s details have a **Mod updates** part. It needs the CurseForge API key (see
[CurseForge account](settings.md#curseforge-account)).

1. **Look for updates** asks CurseForge: for each mod, texture pack and shader installed from CurseForge, the newest
   version for the same Minecraft version and the same loader. An update that requires a mod missing from the
   profile adds it (**added**, with the mod that requires it). **Betas included** also accepts beta versions. Mods
   put by hand in `mods` are flagged but never updated.
2. Untick what should not be updated. A file its author reserves for download from CurseForge is taken from the
   CurseForge website, in a hidden window, then checked. An update **to do in CurseForge** (unknown project page)
   cannot be ticked.
3. **Create the trial** creates a copy next to the profile, `<profile> (essai)`, with the ticked updates. The
   original profile is not touched.
4. **Restart CurseForge**: the trial appears there (in the same folder as the profile). A game on it lets you check
   that everything works.
5. **Keep the trial** copies the updated mods, texture packs and shaders into the profile; the profile’s worlds,
   settings and disabled mods remain its own. Close Minecraft first: CurseForge (including in Overwolf) is closed
   while writing, then reopened. It is all or nothing: if a file is still used by another program, the profile is put
   back as it was and the operation can be run again. The trial goes to the Recycle Bin. All that is left is to create
   the new version of the modpack. **Discard** puts the trial in the Recycle Bin without changing anything in the
   profile.

Only one trial copy at a time per profile: it has to be kept or discarded before creating another one. In the left
column, a flask marks the profile that has a trial in progress, and the trial itself.

### Testing a profile

A profile’s details have a **Tests** part, to run before keeping a trial or publishing a version. For a trial, it
tests the trial itself. **Test everything** runs the three tests below in a row; each one can also be run alone.

- **Files** reads the mods without launching the game, in a few seconds, and checks what the loader will check at
  startup: a mod present twice, a missing required dependency, a dependency in a version the mod refuses (“requires
  Fabric API 0.130 or later”), a mod made for another version of Minecraft or of the loader, two mods declared
  incompatible, a mod made for another loader (a Fabric mod in a Forge profile, which the game ignores). It also lists
  the mods that only work in the game. When in doubt (unreadable version), it flags nothing.
- **Server only** starts a real Minecraft server with the profile’s mods and configurations, without a window or an
  account, until it is ready, then stops it. It finds most incompatibilities between mods. Allow one to two minutes;
  the first time for a version of Fabric, Forge or NeoForge, the server is downloaded (then kept in
  `%LOCALAPPDATA%\Modding Manager\test-servers`). Mods reserved for the game (Sodium, Iris, Oculus…) are left out. If
  it crashes, **End of the server log** shows the crash report, with the suspected mods. Even when it starts, the
  errors in its log (recipe or script in error, mod that fails to load…) are noted: a modpack often writes many of
  them without consequence, they are mostly useful to compare two tests.
- **Game with players** starts the server, then 1 to 4 real Minecraft clients (number to choose next to it), which
  join it with all the profile’s mods, including the game’s. Once connected, the players are scattered far from each
  other, at night, to load new terrain and make monsters spawn; after a minute and a half, the test checks that no
  game crashed and that nobody was disconnected (different mods between the game and the server, for example). Allow
  two to five minutes. A player whose connection fails (server still busy with another) is relaunched once. If the
  server refuses the players because it lacks a mod left out as “reserved for the game” (file marked “Client” on
  CurseForge although the server needs it), the game is played again once with this mod on the server, and the result
  says so.

> [!NOTE]
> The test players (**Testeur1**, **Testeur2**…) have no account: they are games launched offline, which only connect
> to the test server, on the same PC. A single Minecraft account is therefore enough: the one CurseForge installed the
> game with. The profile must have been launched once from CurseForge (for the game to be installed). By default
> they play **in the background**: their windows are hidden as soon as they appear (one may be glimpsed at launch), and
> the games close by themselves. Turn off **In the background**, next to the number of players, to watch them: their
> windows then open behind the others. The choice is kept for each modpack; for a profile without a modpack, it only
> applies while the profile is shown. Playing in the background uses as much of the PC as in a window. Each player uses up to 8 GB of memory: if there
> is not enough, the game is played with fewer players. Shaders are not loaded, to stay light.

The Java used is the one CurseForge installed for this Minecraft version, or failing that a Java installed on the
PC. The test server accepts the [Minecraft End User License Agreement](https://aka.ms/MinecraftEULA) for its user.
The result of each test stays on screen. **Stop the test** interrupts it.

Results apply to the mods tested: a version that has the same mods as a tested profile is marked on its line
**Tested**, **Partly tested** (server only), **Tests failing**, or, for the latest version, **Not tested**. Publishing
reminds you of it for any version that did not pass the game with players.

### On the modpack’s card

The Studio also recognises, among the profiles, those that contain a version of the modpacks: it compares their mods
(name and size of each `.jar` of the `mods` folder) with those of each zip. The card says so:

> Your CurseForge contains **v3** (profile “Hardcore Endgame”), online on GitHub.

What is already published can thus be seen at a glance. If a profile bears the modpack’s name but no version of the
folder has its mods, the Studio flags it: the profile was probably modified since the latest version, and **Create vN
from CurseForge** will publish it.

> [!NOTE]
> Only mods count: after a configuration change alone, the profile is still recognised as the same version. To
> publish this change, a new version still has to be created.

## Creating a modpack

**New modpack** asks for the modpack’s display name (“Hardcore Endgame”) and creates its folder (`Hardcore_Endgame`:
spaces replaced with underscores, forbidden characters removed) with its `pack.json` file. A subfolder created by hand
in File Explorer is also recognised as a new modpack.

All that is left is to put a first version in it: see [Preparing a version](versions.md).

## Mods

The Studio also publishes the publisher’s mods, next to their modpacks. A mod has its own folder in the modpacks
folder, which contains its `.jar` files; it appears in the left column under **Mods**, and its card stands out with
the word **Mod**.

**New content**, then **Mod**, asks for the folder where the mod’s project drops its jars (`releases`,
`build/libs`…). The Studio reads the most recent jar there (`fabric.mod.json`, `quilt.mod.json` or `mods.toml`): the
mod takes its name, its identifier, its description and its icon, and its most recent version is copied. The
project’s folder stays **linked** to the mod: it is never modified, and its new versions are spotted by themselves
(“2 versions to import”). **Import versions** copies them into the Studio, one or more at a time. A copy of the
latest jar under another name (`lma-latest.jar`) is only counted once. The link is changed or removed from the card;
without a link, jars are dropped by hand into the mod’s folder.

A mod **version** is the one its jar declares (`1.2.0-26.3`), not a number given by the Studio. Several jars of the
same version (one per loader or per Minecraft version) form a single version. Each line gives its files, the
Minecraft version, the loader and the side where the mod works (client, server or both).

A mod ported to many Minecraft versions often gives each jar its own version, with build metadata after a `+`
(`1.0.0+26.3-fabric`, `1.0.0+1.21.5-forge`): each jar then becomes a separate Modrinth version, with the only
Minecraft version it targets, and launchers install the right one. The Studio arranges these versions on **a single
line**, the one of version `1.0.0`, with the jars of a `1.0.0` version without `+` if there are any. The line lists
all the jars (the bin of a jar, on hover, deletes its version), and its badges count the versions already online
(“Published on CurseForge (35/38)”) as long as they are not all online. **Notes** writes the same notes there for all
its versions. A version of the same group is never “older” than another: they can be published in any order. A
NeoForge jar for Minecraft 1.20.4 or older often only has a `mods.toml`, like a Forge jar: its dependency on NeoForge
makes it recognised as NeoForge.

At publication, each version becomes a `mod-<id>-v<version>` release with its jars, the mod’s image and a
`content.json` file that describes it. The rules are those of modpacks: the folder is the reference, a version
deleted from the folder is removed from GitHub. Players’ apps do not show these releases among the modpacks.

For CurseForge, the mod is linked to its project with **Also publish on CurseForge** (`curseforge.com/minecraft/mc-mods/…`
address or number). Files already uploaded from the website are recognised by their name. **Publish on CurseForge**,
on the most recent version (for a group: **Publish the other 3 on CurseForge**, which sends its versions not online
yet one after the other, from the oldest to the newest), sends each jar under its name (without `.jar`), with its
Minecraft version, its loader, `Client` and `Server` according to the mod’s side, its notes, and its required
dependencies that are also CurseForge projects (Fabric API, Fabric Language Kotlin…). A dependency that cannot be
found is flagged, to add it from the website. The API key and the author token are needed
([CurseForge account](settings.md#curseforge-account)).

For **Modrinth**, the project is also created once on the website, then **Also publish on Modrinth** links it
(`modrinth.com/mod/…` address, slug or identifier; a project of another type, such as a modpack, is refused).
**Publish on Modrinth**, on the most recent version (or on the versions of a group that are not there yet, as for
CurseForge), sends its jars under the name `<name> <version>`, with the declared version as number, its Minecraft
versions, its loaders, its notes and its required dependencies that are also Modrinth projects. The version is
visible straight away if the project is approved. The Modrinth token is needed
([Modrinth account](settings.md#modrinth-account)). Modpacks are not published on Modrinth yet.

## Resource packs and shaders

The publisher’s resource packs and shaders are published too, each in its folder, and appear in the left column
under **Resource packs** and **Shaders**. Their versions are numbered by the Studio, like those of a modpack:
`My_Pack-v3.zip`.

**New content**, then **Resource pack** or **Shader**, starts:

- **from the folder of the pack being made** (for example in a profile’s `resourcepacks` folder), which stays
  linked: it must contain `pack.mcmeta` (resource pack) or a `shaders/` folder (shader). Its v1 is zipped from it,
  and **Create vN from the folder**, on its card, zips the next one. The folder is never modified;
- **or from a zip**, copied as v1. The next zips are dropped into its folder, then **Organise the zips** numbers
  them.

The name comes from the folder or the zip; for a resource pack, the description and the image come from
`pack.mcmeta` and `pack.png`.

**Minecraft versions**: a resource pack declares them in `pack.mcmeta` (`pack_format`, `supported_formats`, or
`min_format` and `max_format`), translated from the formats table (from Minecraft 1.13 to 26.3). A shader does not
declare them: they have to be given with **Change**, on the “Minecraft” line of its card, before sending it to
CurseForge or Modrinth, which require them. For a resource pack, they can also be replaced there.

At publication, each version becomes an `rp-<id>-v<N>` (resource pack) or `shader-<id>-v<N>` (shader) release, with
its zip, the image and `content.json`. On CurseForge, it is shown under the name `<name> v<N>`, for its Minecraft
versions (without `Client` or `Server`, which CurseForge refuses on these projects); on Modrinth, under the same
name, with the `minecraft` loader (resource pack) or `iris` and `optifine` (shader).

## Plugins

The publisher’s server plugins (Paper, Spigot, Bukkit…) are published like their mods, and appear in the left
column under **Plugins**. **New content**, then **Plugin**, asks for the folder where the plugin’s project drops its
jars (`target`, `build/libs`…), which stays linked: the Studio reads `plugin.yml` (or `paper-plugin.yml`) of the most
recent jar there for the name, the version and the description, and its new versions are imported like those of a
mod. A jar whose version was not filled in at build time (`${project.version}`) is left out.

A plugin only declares its `api-version`, the oldest Minecraft version it targets. The versions where it works are
given with **Change**, on the “Minecraft” line of its card: Modrinth and Hangar require them. The plugin targets
Paper, Spigot, Bukkit and Purpur (with `paper-plugin.yml`: Paper and Purpur only), and Folia if it declares it
(`folia-supported: true`).

At publication, each version becomes a `plugin-<id>-v<version>` release on GitHub. It is also published:

- on **Modrinth** (project of the plugin type), like a mod;
- on **Hangar** (hangar.papermc.io), Paper’s plugin site: **Also publish on Hangar** links it to its project
  (`hangar.papermc.io/<author>/<project>` address or name), then **Publish on Hangar**, on the most recent version,
  sends the jar for Paper, with its Minecraft versions and its notes, in the **Release** or **Snapshot** channel. The
  Hangar API key is needed ([Hangar account](settings.md#hangar-account)).

CurseForge (dev.bukkit.org) and SpigotMC are not supported: SpigotMC has no upload API, the jar is uploaded there by
hand. Plugins do not appear in the players’ Library: they go on a server, not in a CurseForge profile.

## Organising into groups

In the left column, the contents of the same section (**Mods**, **Resource packs**, **Shaders**, **Plugins**,
**Modpacks without a profile**) can be gathered into **groups**: collapsible subfolders, placed at the top of their
section and followed by the contents that have no group. For example, the resource packs of the same project,
published as several modules, fit under a single group.

The group is set with **Info and image**, on the content’s card, **Group** field: the groups already used in the
section are offered there, and an empty field removes the content from its group. A click on a group collapses or
expands it, and the Studio remembers it; a group that contains the selected content stays open.

A group only serves to arrange the Studio: folders do not move on the disk, and nothing changes in publications or
for players. From the terminal or Claude Code: `packs group` ([commands](commands.md)).

## The pack.json file

Each modpack folder contains a `pack.json` file, managed by the Studio:

| Field                | Content                                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                 | The modpack’s **identifier**: lowercase letters, digits and hyphens (64 characters at most). It is derived from the name at creation, and appears in the GitHub tags (`pack-<id>-v3`) as in the players’ profiles. **It never changes**: modifying it after a publication would make a new modpack appear for players.                                               |
| `type`               | What the folder contains: absent for a modpack, `mod` for a [mod](#mods), `resourcepack` or `shader` for a [resource pack or a shader](#resource-packs-and-shaders), `plugin` for a [plugin](#plugins).                                                                                                                                                              |
| `group`              | The [group](#organising-into-groups) it is arranged in, in the Studio’s left column (64 characters at most). Absent if it has none.                                                                                                                                                                                                                                  |
| `source`             | Mod or plugin: the folder where its project drops its jars; resource pack or shader: the folder of the pack being made. Absent if it is not linked.                                                                                                                                                                                                                  |
| `minecraftVersions`  | Resource pack, shader or plugin: the targeted Minecraft versions, instead of those of its file. Absent otherwise.                                                                                                                                                                                                                                                    |
| `modrinth`, `hangar` | Its Modrinth project (mod, resource pack, shader, plugin) or Hangar project (plugin), and the versions sent by the app. Absent if there are none.                                                                                                                                                                                                                    |
| `name`               | The name shown to players.                                                                                                                                                                                                                                                                                                                                           |
| `description`        | The short description.                                                                                                                                                                                                                                                                                                                                               |
| `lastVersion`        | The highest version number ever given: a number is never reused.                                                                                                                                                                                                                                                                                                     |
| `notes`              | The notes of each version, in Markdown, by number (by declared version for a mod).                                                                                                                                                                                                                                                                                   |
| `exclude`            | The [excluded files](version-settings.md#excluding-files): paths from the root of the instance. Absent if there are none.                                                                                                                                                                                                                                            |
| `disabledMods`       | The [mods disabled for players](version-settings.md#disabling-mods-for-players): for each one, its CurseForge project (`addonId`, or `null`), its file (`file`) and its name (`name`). Absent if there are none.                                                                                                                                                     |
| `keepPlayerConfigs`  | `true` to [keep the configurations modified by players](version-settings.md#keeping-players-configurations). Absent otherwise.                                                                                                                                                                                                                                       |
| `profile`            | The CurseForge profile its versions come from: `guid` and name. Absent if it is not known.                                                                                                                                                                                                                                                                           |
| `github`             | `false` if the modpack is only published on CurseForge. Absent otherwise.                                                                                                                                                                                                                                                                                            |
| `curseforge`         | Its [CurseForge project](publishing.md#publishing-on-curseforge): number, page, files attached to the export, and the CurseForge file of each published version. Absent if it has none.                                                                                                                                                                              |
| `updates`            | Its [automatic updates](automatic-updates.md#setting-up-a-modpack): `frequency` (`scheduled`, `manual`, `never`), `schedule` (calendar: `repeat`, `every`, `weekdays`, `monthDay`, `time`, `start`, `end`, `skipped`, `added`), `channel` (`release` or `beta`), `pinned` (frozen mods) and `autoPublish`. Absent as long as they stay on demand, with nothing else. |
| `backgroundTests`    | `false` if the [test games](#testing-a-profile) of the modpack are not played in the background. Absent otherwise.                                                                                                                                                                                                                                                   |

The file can be modified by hand, with care: an unreadable file, or an identifier that is invalid or already used by
another folder, blocks the modpack’s publication, with a message that says what to fix.
