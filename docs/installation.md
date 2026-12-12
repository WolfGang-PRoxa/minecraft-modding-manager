# Installation and first launch

This page explains how to install Modding Manager, what happens at first launch, and how to uninstall the app
cleanly.

## Installing the app

1. Install [CurseForge](https://www.curseforge.com/download/app) if it is not already installed: modpacks are
   launched from CurseForge.
2. Download **Modding-Manager-Setup-x.y.z.exe** from the
   [latest release](https://github.com/WolfGang-PRoxa/minecraft-modding-manager/releases/latest).
3. Run the downloaded file. A small window in the app’s colours shows the progress: installation takes a few
   seconds, without any question, then the app opens.

The app is installed for the current Windows account only, **without administrator rights**, in
`%LOCALAPPDATA%\Programs\minecraft-modding-manager` (that is `C:\Users\<name>\AppData\Local\Programs\…`). A
**Modding Manager** shortcut is added to the Start menu. The installer speaks English, or French on a Windows set to
French.

> [!NOTE]
> Windows shows “Windows protected your PC”: click **More info**, then **Run anyway**. This SmartScreen warning
> appears because the installer is not signed for now (see
> [Privacy and security](privacy.md#installer-signature)); only download it from the
> [official releases page](https://github.com/WolfGang-PRoxa/minecraft-modding-manager/releases).

## First launch

On a new installation, the app first asks for its language: **Choose your language** offers English and French, with
the Windows language selected (marked **System language**). **Continue** confirms. The language can be changed at
any time in [Settings → Language](settings.md#language). An app updated from a version older than 2.8.0 stays in
French, without asking.

The **Welcome to Modding Manager** screen then asks how the app will be used:

- **Receiver** (the default choice): to install published modpacks and play. **Continue** shows the Library, with
  the modpacks of the `WolfGang-PRoxa/minecraft-modding-manager` repository.
- **Publisher**: to create modpacks and publish them on your own GitHub repository. After entering this repository
  and connecting the GitHub account, **Become a publisher** shows the Studio. Everything is explained in
  [Becoming a publisher](publisher.md).

Nothing is final: the role and the followed repository can be changed at any time in
[Settings → Usage](settings.md#usage).

> [!TIP]
> A player whose modpacks are published on another repository chooses **Receiver**, then enters this repository in
> [Settings → Usage → Modpacks from](library.md#following-another-publishers-modpacks).

## The desktop shortcut

The installer does not put a shortcut on the desktop: the app offers one in the Library, with the
**Add a shortcut?** banner:

- **Add to desktop** creates the shortcut on the desktop;
- **Elsewhere…** lets you choose the location (a folder, a USB stick…);
- **No thanks** closes the banner for good.

The shortcut can be created or recreated later in [Settings → Shortcut](settings.md#shortcut). Recreating the
shortcut also fixes an icon that stayed blank.

## Launching the app

Modding Manager is launched from the Start menu or from its shortcut. The window opens maximised, with the taskbar
still visible; `F11` switches to full screen.

The app also launches when Windows starts, in the background: only its icon appears in the notification area, at the
bottom right of the screen, and a click on it opens the window maximised. Closing the window likewise leaves it
running in the background; to quit it, right-click this icon, then **Quit Modding Manager**. Launching with Windows
can be turned off, or set to open minimised in the taskbar instead, in
[Settings → Startup and updates](settings.md#startup-and-updates).

The app only opens once: launching it again while it is already running simply brings its window to the front. A
publisher gets back the last view used (Library or Studio).

## Running the installer again

An installer run again while the app is already installed detects it and adapts:

| App already installed | What the installer does                                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The same version      | The **Already installed** window offers to open it. **Open the app** (or `Enter`) opens it, **Reinstall** reinstalls it, **Cancel** (or `Esc`) does nothing.                         |
| A newer version       | The **Newer version installed** window warns before going back. **Open …** opens the installed version, **Install …** goes back to the installer’s version, **Cancel** does nothing. |
| An older version      | It updates it, without any question.                                                                                                                                                 |

If the app is open, the **App is open** window warns that it will be closed to continue. **Close and continue** (or
`Enter`) closes it, like a click on its window’s close button, then carries on; **Cancel** does nothing. The app is
reopened at the end. If a modpack is being installed or published, it is better to wait for it to finish before
continuing.

The header of the progress window says what is happening: **Installation**, **Reinstall**, **Update** (in blue, with
the old and new version, for example `1.0.3 → 1.0.4`) or **Back to an earlier version** (in orange). An update also
has its own window title, “Updating Modding Manager”.

A damaged installation (app files deleted by hand) is simply reinstalled. In silent mode (`/S`), the installer asks
no question and shows no window: it closes the app if it is open, and does not reopen it.

Settings, the GitHub connection and installed modpacks are never touched by a reinstall.

## Uninstalling

In **Windows Settings → Apps → Installed apps**, look for **Modding Manager**, then choose **Uninstall**. A window
asks for confirmation: you have to click **Uninstall** (the `Enter` key is not enough, to avoid a slip); it closes by
itself once the app is removed. If the app is open, the confirmation says so: it is closed before being removed. The
desktop shortcut and launching at Windows startup are removed with the app (a shortcut created elsewhere has to be
deleted by hand).

Uninstalling leaves in place:

- **installed modpacks**: they are CurseForge profiles like any other, still playable;
- **settings and the GitHub connection**, in `%APPDATA%\Modding Manager`: delete this folder to leave nothing behind
  (and to erase the saved GitHub token);
- for a publisher, **the contents folder** and the releases published on GitHub.

The details of each file are in [Files and folders](files.md).
