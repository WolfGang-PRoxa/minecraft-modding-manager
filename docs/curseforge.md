# CurseForge

Modding Manager installs modpacks as CurseForge profiles: a game is launched from CurseForge, in the Minecraft tab.
This page explains how the app finds CurseForge and its profiles folder, and what it does when CurseForge is already
open.

## Detecting CurseForge

Both versions of CurseForge are supported: the **Overwolf** app and the **standalone** app. The app finds them
through the `curseforge://` link that CurseForge registers in Windows, then, failing that, at their usual install
locations.

The title bar shows the state of CurseForge:

- **CurseForge** (with a pulsing dot): CurseForge is installed; a click opens it, or brings its window to the front if
  it is already running;
- **CurseForge not found**: a click opens the settings.

Without CurseForge, the Library also shows the **CurseForge is not installed** banner, with a **Download CurseForge**
button. Once CurseForge is installed, the app detects it as soon as you come back to its window.

## The instances folder

CurseForge keeps each profile in a subfolder of its `Instances` folder. The app installs modpacks there, and looks
there for the profiles that already contain a version of a modpack. It determines this folder in this order:

1. **Chosen manually**, in [Settings → Instances folder](settings.md#instances-folder);
2. **Detected automatically from CurseForge**: CurseForge writes the folder it uses in its logs, and the app reads it
   every time. If this folder is moved in CurseForge’s settings, the app follows;
3. **CurseForge’s default location**: `C:\Users\<name>\curseforge\minecraft\Instances`.

The settings show the folder used and where it comes from. **Change…** chooses another one, **Open** shows it in File
Explorer, and **Automatic detection** (visible after a manual choice) goes back to detection.

> [!TIP]
> This folder only needs changing if the app does not find the profiles, for example after moving the install folder
> in CurseForge’s Minecraft settings without restarting CurseForge since. A folder that does not exist yet is created
> at the first installation.

## Opening CurseForge after an installation

The **Open CurseForge after an installation** setting (on by default, in [Settings → CurseForge](settings.md#curseforge))
launches CurseForge at the end of each installation or update, to play straight away.

If it is turned off, the end-of-installation notification offers an **Open CurseForge** button. On the card of a
modpack that is already up to date, the **Open CurseForge** button does the same.

## When CurseForge was already open

CurseForge watches its `Instances` folder, but only reads all its profiles again when it starts. Open during an
installation, it may not show the new modpack; open during an update, it may show “404” instead of the profile.

The app does its best for it to notice without restarting (the file describing the profile is written last, then
rewritten). If CurseForge was open, the end-of-installation notification stays on screen and offers **Restart
CurseForge** instead of simply bringing it to the front.

**Restart CurseForge**:

1. closes CurseForge, like a click on its window’s close button;
2. if it stays in the Windows notification area, forces it to close after a few seconds;
3. reopens it: it then reads all its profiles again, including the new one.

Restarting touches neither Overwolf itself, nor Minecraft, nor any other app. The same button is in
[Settings → CurseForge](settings.md#curseforge), to use at any time.

## During a game

To never spoil a game in progress:

- updating a modpack is refused while Minecraft is running with this profile (“Minecraft is running with this
  modpack. Close the game, then try again.”);
- restarting CurseForge is refused while Minecraft is running from one of its profiles (“Minecraft was started from
  CurseForge: close the game, then restart CurseForge.”).

Just close the game, then try again. The other messages are explained in
[Troubleshooting](troubleshooting.md#curseforge).
