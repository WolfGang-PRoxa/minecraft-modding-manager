# Overview

Modding Manager (Modpack Manager up to 1.9) is a Windows application that installs Minecraft modpacks into CurseForge
in one click, and keeps them up to date. The modpacks are published on GitHub by their authors, who use the same
application, with the Studio, to prepare and publish each new version.

## What the app is for

**For players**, it replaces doing things by hand (downloading a zip, importing it into CurseForge, starting again at
each update hoping not to lose one's worlds):

- it lists the published modpacks, with their description, their release notes and the history of their versions;
- it installs a modpack directly as a CurseForge profile, after checking the integrity of the download;
- it updates it in place when a new version comes out, keeping the worlds, options, screenshots, resource packs, the
  mods enabled or disabled by the player and the profile settings (and the modified configurations, if the publisher
  chose so);
- it shows which version of each modpack is already in CurseForge, even when installed another way.

**For modpack authors**, the Studio organises the zips of each update, numbers them, and brings the GitHub releases in
line with the folder in a few clicks: new version, notes, image, deletion. Its settings decide what players receive:
files never published, mods delivered disabled, kept configurations.

## Two roles

On first launch, the application asks for its language (English by default, French proposed when Windows is in
French), then how it will be used. Both choices can be changed at any time in
[Settings → Language](settings.md#language) and [Settings → Usage](settings.md#usage), without reinstalling or
restarting.

| Role                      | For whom        | What is shown                                                              |
| ------------------------- | --------------- | -------------------------------------------------------------------------- |
| **Receiver** (by default) | Players         | The **Library**: the published modpacks, to install and update.            |
| **Publisher**             | Modpack authors | The Library and the **Studio**, with tabs to switch from one to the other. |

A publisher is still a player: they also install modpacks from the Library.

## How it works

Each version of a modpack is a GitHub **release**: a zip of the CurseForge instance folder, a `modpack.json` file that
describes it, and possibly an image.

```
Publisher ── Studio ───── publishes ──▶ GitHub (public repository)
                                        one release per version:
                                        zip · modpack.json · image
                                                  │
                                                  │ read by
                                                  ▼
Player ───── Library ──── installs ───▶ CurseForge (Instances folder)
```

1. The publisher puts the zips of their modpack in a folder; the Studio creates one release per version.
2. The players' application reads the releases of the followed repository, and shows the modpacks in the Library.
3. **Install** downloads the zip, checks its hash, then places the modpack in CurseForge's `Instances` folder, like a
   profile created by CurseForge itself.
4. The player launches the modpack from CurseForge, Minecraft tab.

Updates of the application itself always come from its own repository
([WolfGang-PRoxa/minecraft-modding-manager](https://github.com/WolfGang-PRoxa/minecraft-modding-manager)), whatever
the followed modpack repository. See [App updates](app-updates.md).

## Requirements

- **Windows 10 or 11**, 64-bit.
- **[CurseForge](https://www.curseforge.com/download/app)**, to play the modpacks: the Overwolf version and the
  standalone application both work. See [CurseForge](curseforge.md).
- **An internet connection**, to list and download the modpacks. Without a connection, the application shows the last
  known list.
- **Disk space**: during an installation, the downloaded zip and its extracted contents take up space together, until
  the zip is deleted.
- **To publish**: a GitHub account and a public repository. See [Becoming a publisher](publisher.md).

No account is needed to play.

## The window at a glance

The title bar, at the top, stays visible in every view:

- on the left, the application's name, and for a publisher the **Library** and **Studio** tabs;
- on the right, the **Update** reminder (when an application update was put off until later), **Buy me a coffee**
  (the developer's Buy Me a Coffee page, to support them), the state of CurseForge (a click opens it), then the
  **Refresh**, **Help**, **Report a problem** and **Settings** buttons, and finally the window buttons (minimise,
  maximise, close).

Just below it, the application update bar appears when a new version is available. The rest of the window shows the
current view: the Library, or the Studio for a publisher.

## Going further

- [Installation and first launch](installation.md)
- [The Library](library.md): installing a first modpack.
- [The Studio](studio.md): publishing one's modpacks.
- [Troubleshooting](troubleshooting.md): when something does not go as planned.
