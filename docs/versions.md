# Preparing a version

Each version of a modpack is a zip kept in its folder: `Hardcore_Endgame-v3.zip` is v3. This page explains how to get
this zip, number it, and add its notes and its image before [publishing](publishing.md) it.

## What a zip must contain

A modpack zip contains **the CurseForge instance folder**: the `minecraftinstance.json` file must be at the root of
the zip, or in a folder at the root. This is what lets it be installed for players as a CurseForge profile, with its
mods, its configurations and its scripts.

The Studio analyses each zip as soon as it sees it. A zip is **rejected**, and therefore neither organised nor
published, in these cases:

| Message                                                                             | Cause                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| “Zip larger than 2 GB: GitHub refuses files of this size.”                          | GitHub limits each file of a release to 2 GB. Only for a modpack published on GitHub.                                                                      |
| “Zip unreadable or incomplete (copy still in progress?).”                           | The zip is still being copied, or is damaged. Just wait for the copy to finish.                                                                            |
| “Corrupted zip: its contents can’t be read.”                                        | The zip is damaged: it needs to be created again.                                                                                                          |
| “This is a CurseForge export (manifest.json)…”                                      | A CurseForge export (`manifest.json` and `overrides`) does not contain the mods themselves. Zip the instance folder, or use **Create vN from CurseForge**. |
| “minecraftinstance.json not found: this zip doesn’t contain a CurseForge instance.” | The zip does not contain an instance folder.                                                                                                               |
| “minecraftinstance.json can’t be read in this zip.”                                 | The instance file is damaged.                                                                                                                              |

An accepted zip can carry **warnings**, shown below its line:

- **worlds included** (`saves` folder): they will be installed for players. This is intended for an adventure map,
  rarely otherwise;
- **useless folders** (`logs`, `crash-reports`, `screenshots`, `backups`): they make the zip heavier without giving
  players anything;
- **no mods** in the `mods` folder;
- **excluded files** in the modpack’s settings, for a zip to organise or a version not published yet: **Remove from
  the zip** takes them out (see
  [A zip that contains excluded files](version-settings.md#a-zip-that-contains-excluded-files)).

## Creating the version from CurseForge

This is the simplest and safest way: **Create vN from CurseForge**, on the modpack’s card (or, in the
[details of a profile](studio.md#curseforge-profiles), **Create vN from this profile**, which chooses this profile
directly):

1. The window lists the profiles of the `Instances` folder, the most recently played first, with their Minecraft
   version, their mod loader and their number of mods.
2. Choose the profile to publish.
3. Tick **Include worlds (saves)** only if players must receive the worlds.
4. Click **Create `<Folder>-vN.zip`**. A bar follows the compression; **Cancel** interrupts it without leaving
   anything behind.

The zip is created directly in the modpack’s folder, already numbered: no need to organise it. The profile becomes
the modpack’s source: the Studio will flag when it has changed since this version. The data specific to the
publisher’s game is left out:

- worlds (`saves`), unless the box was ticked;
- `screenshots`, `logs`, `crash-reports`, `backups`, `local`, `downloads`, `.mixin.out`;
- JourneyMap (`journeymap/data`) and Xaero’s (`xaero`, `xaerowaypoints`, `xaeroworldmap`) map data;
- the Distant Horizons cache of visited servers (`Distant_Horizons_server_data`, often several GB);
- Essential’s data (`essential`: account, friends), Simple Voice Chat’s recordings and microphone settings
  (`voicechat_recordings`, `config/voicechat/voicechat-client.properties`) and JEI’s per-world data
  (`config/jei/world`);
- `usercache.json`, `usernamecache.json`, `command_history.txt`;
- Modding Manager’s own files (`.modding-manager.json`, profile image);
- the files excluded in the [modpack’s settings](version-settings.md#excluding-files) (game options, shaders…): the
  window reminds you of them below the list of profiles, with a link to **Version settings**.

For a modpack published on GitHub, a zip larger than 2 GB is rejected: heavy files then have to be removed from the
profile (shaders, resource packs…). A modpack published only on CurseForge does not have this limit.

## Dropping a zip

The zip can also be prepared by hand, then dropped into the modpack’s folder:

- with File Explorer (**Open folder** on the modpack’s card);
- or by dragging it onto the modpack’s card in the Studio: it is copied there.

The zip appears at the top of the card with the **To organise** status, and the number it will receive (“will become
v3”). The **Contents** button already lets you check its content.

> [!WARNING]
> Wait for the copy of a large zip to finish before organising it: an incomplete zip is rejected (“Zip unreadable or
> incomplete”). The Studio analyses it again by itself once the copy is finished.

## Organising the zips

**Organise the zips** gives a version number to each dropped zip. The window first shows what is going to change:

- each new zip receives the next number, from the oldest to the newest (according to the file’s date):
  `my-latest-update.zip → Hardcore_Endgame-v3.zip`;
- the **↑** and **↓** arrows change the order of the new zips;
- a zip already numbered but that does not bear the folder’s name is renamed “by folder name”;
- a warning flags a zip older than the latest version: it will still receive the next number;
- rejected zips are listed with the reason for the rejection.

**Rename N files** applies the organisation. The new versions appear with the **To publish** status.

The numbering rules:

- Numbers are consecutive integers: v1, v2, v3…
- **A number is never reused**, even if its version is deleted: after deleting v3, the next zip becomes v4.
  Otherwise, a player who has the old v3 would think they are up to date. The Studio remembers the highest number
  given (in `pack.json`) and takes into account those already published on GitHub.
- A zip already named `Hardcore_Endgame-v7.zip` is taken as is as v7.
- Two zips cannot bear the same number: the modpack is then in error (“Several zips for v3…: keep only one.”) until
  one of them is removed.

## Version notes

The notes tell players what changes in a version. They are written from the version’s line, with **Add notes** (or
**Notes** if they already exist):

- the **Write** tab takes the text, in Markdown: `## Title`, `- list`, `**bold**`, `[link](https://…)`;
- the **Preview** tab shows the result, as players will see it;
- **Save** stores them in `pack.json`. They go to GitHub at the next publication.

An example:

```markdown
## What’s new

- Added Create and its add-ons
- New end-game quest

## Fixes

- The Nether dungeon no longer crashes the server
```

Players read these notes in the Library’s **What’s new in vN** box and in the modpack’s details panel. On GitHub,
the release text shows the notes, followed by the Minecraft version, the mod loader and the number of mods. Images
inserted in the notes are not shown in the app.

## Name, description and image

**Info and image** (or a click on the card’s image) opens the modpack’s page:

- **Cover image**: **Choose an image…** (PNG, JPG or WebP), or **Remove**. The recommended format is 16:9, for
  example 1920 × 1080. An image of another format (square, portrait…) is shown in full, scaled down on a blurred
  background taken from itself. It is saved as `cover.png` (or `.jpg`, `.webp`) in the modpack’s folder, and also
  becomes the image of the players’ CurseForge profile.
- **Display name**: the name players see.
- **Short description**: one or two sentences, shown below the name.

The modpack’s **identifier** is recalled at the bottom: it never changes (see
[The pack.json file](studio.md#the-packjson-file)). A change of name, description or image is sent to GitHub at the
next publication, for all the modpack’s versions.

## Viewing a zip’s content

The **Contents** button, on a version as on a zip to organise, opens the zip without going through File Explorer.
The subtitle gives the space it will take once installed.

- **Mods**: each mod under the name CurseForge gives it, with its author, its file, its size and a link to its
  CurseForge page. A mod **added by hand** (unknown to CurseForge), a mod **disabled** in CurseForge and a mod
  **disabled for players** by the [modpack’s settings](version-settings.md) are flagged.
- **Files**: the instance’s tree, folder by folder, with a breadcrumb to go back up. A click on a file shows its
  content: a configuration file or a script (only its start if it is long), or an image (textures, icons). Binary
  files (mods, worlds, sounds) are not shown. A file or folder excluded in the settings is marked **Excluded**.

The search field filters the mods, or looks for a file in the whole zip.

Checking the content before publishing is the best way to spot a world included by mistake, a forgotten mod or a
personal file.
