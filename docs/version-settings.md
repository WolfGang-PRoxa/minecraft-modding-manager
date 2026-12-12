# Version settings

For each modpack, the version settings decide what players receive: the files of the publisher’s instance that are
never published, the mods installed disabled, and what happens to their configurations at each update.

## Opening the settings

The **Settings** button, on the modpack’s card, opens the **Version settings** window. It has three tabs:

- **Excluded files**: what is never published;
- **Disabled mods**: the mods players receive disabled;
- **Player configurations**: keeping or not the configurations they modified.

The files and mods shown are those of the modpack’s most recent zip (the last zip to organise, otherwise the latest
version). **Save** stores the settings in `pack.json` (see [The pack.json file](studio.md#the-packjson-file)).

Once saved, the settings in use are shown on the modpack’s card as badges (“2 exclusions”, “1 mod disabled for
players”, “Players’ configurations kept”): a click opens the matching tab.

## Excluding files

Some files of the publisher’s CurseForge profile have nothing to do on players’ PCs: their game options
(`options.txt`, with their key bindings and render distance), their shader packs, a mod only they use, a personal
configuration file…

The **Excluded files** tab shows the zip’s content, folder by folder: untick what must not be published. An unticked
folder is excluded with all its content; a half-ticked box flags a folder of which only part is excluded. A click on a
folder’s name opens it, the breadcrumb lets you go back up.

On the right, the **Excluded** list shows each excluded path, with the number of files concerned in the zip shown.
The cross publishes it again. The **Path to exclude** field also accepts a path typed by hand, from the root of the
instance:

| Path                   | What is excluded                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `shaderpacks`          | The `shaderpacks` folder and all its content.                                                                                         |
| `options.txt`          | The `options.txt` file at the root of the instance.                                                                                   |
| `config/minimap.toml`  | A single configuration file.                                                                                                          |
| `config/*-client.toml` | The files of the `config` folder whose name ends with `-client.toml` (`*` stands for any characters of a name, `?` for a single one). |
| `**/*.log`             | All `.log` files, in any folder (`**/` stands for any folders).                                                                       |

Case does not matter: `Shaderpacks` and `shaderpacks` refer to the same folder.

Exclusions apply **to the next versions**: a version created with **Create vN from CurseForge** leaves out the
excluded files, in addition to the data specific to the publisher’s game (worlds, screenshots, logs, maps…, see
[Creating the version from CurseForge](versions.md#creating-the-version-from-curseforge)). A version already published
does not change.

### A zip that contains excluded files

A zip prepared by hand, or a version created before an exclusion was added, can contain excluded files. As long as it
is due to go at the next publication (zip to organise, or version not published yet), its line says so:

> Contains 2 files excluded in the settings (shaderpacks, options.txt): they will be published with this version.
> Remove from the zip

**Remove from the zip** opens a confirmation that lists the paths concerned; **Remove N files** rewrites the zip
without them, with a progress bar. The rest of the zip does not change, and the original zip is only replaced once the
new one is complete: **Cancel** leaves nothing damaged. The publication preview also reminds you, version by version,
of the excluded files that would go with it.

In a zip’s **Contents** window, excluded files and folders are marked **Excluded**.

## Disabling mods for players

A disabled mod is **installed but does not load**: it is an optional mod, which each player enables if they want. For
example a minimap, a display mod or an optimisation mod that does not suit every PC.

In the **Disabled mods** tab, each mod of the zip has a switch: off, the mod is disabled for players and is marked
**Disabled for players**. The search field filters the list by name, author or file.

- A mod is recognised by its **CurseForge project**: it stays disabled in the next versions, even when its file
  changes with its update. A mod added by hand, unknown to CurseForge, is recognised by its file name.
- A mod already disabled in the publisher’s profile (**Disabled in your profile**) is also disabled for players: to
  offer it enabled, enable it in CurseForge, then create a new version.
- Disabled mods that the zip shown no longer contains are listed below the list, with a cross to remove them from the
  settings.

On the player’s PC, the mod is installed the way CurseForge does it for a disabled mod: its file is called
`<mod>.jar.disabled`, and CurseForge shows it disabled in the profile. The player enables it with a click. **Their
choice is kept** from one update to the next, both ways: a mod they enabled stays enabled, a mod they disabled stays
disabled. A mod whose state they did not change follows the new version.

## Keeping players’ configurations

Without this option, an update replaces the player’s `config` folder entirely with the new version’s: the publisher’s
settings arrive everywhere, but a setting the player had changed (their minimap, their interface…) is lost.

With the **Keep configurations changed by players** option, an update looks at each file of the player’s `config`
folder:

| File                                                              | After the update                                                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Modified by the player                                            | It is **kept** as is, even if the new version provides another one.                              |
| Provided by the modpack, never touched by the player              | It follows the new version (or disappears if the new version no longer provides it).             |
| New in the new version                                            | It is added.                                                                                     |
| Created on the player’s PC (by them, or by a mod at first launch) | It is kept, unless the new version provides a file with the same name: it is then the modpack’s. |

The app knows a file was modified by comparing it with the one the installed version provided: it records the
fingerprint of each configuration file at installation. For a profile installed before the app did so, the first
update relies on the files’ dates: a file modified after the installation is kept.

> [!NOTE]
> A setting changed by the publisher in a file a player modified therefore does not reach this player. For an
> important change to reach everyone, put it in a new file, or ask the players concerned to delete their file before
> the update.

With or without this option, the game options (`options.txt`…), worlds, maps and the state of mods are always kept
(see [Updating a modpack](library.md#updating-a-modpack)).

## When the settings reach players

| Setting                       | What changes on GitHub                                                                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Excluded files                | Nothing straight away: they apply to the next versions created from CurseForge, or to the zips cleaned with **Remove from the zip**.                                      |
| Disabled mods, configurations | At the next publication, the `modpack.json` of **all the versions** of the modpack is sent again (the zip is not sent again). The preview details it, version by version. |

Disabled mods and kept configurations require a recent version of Modding Manager for players; the app offers to
update itself. An older version installs all mods enabled and replaces the `config` folder, as before.
