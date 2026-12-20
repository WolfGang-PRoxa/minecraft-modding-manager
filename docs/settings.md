# Settings

The settings open with the gear button, on the right of the title bar. `Esc`, the cross or a click next to the window
closes them. Each setting is saved as soon as it is changed.

The **Content folder**, **CurseForge account**, **Modrinth account**, **Hangar account**, **Automatic updates** and
**Claude Code and terminal** sections only appear in publisher mode.

The sections are arranged in columns that follow the width of the window, with no fixed steps: one or two in a small
window, up to four on a large screen. They follow each other from top to bottom, column after column, in this order:
the app (usage, language, appearance, startup and updates, window on opening, shortcut, about), CurseForge
(installation, instances folder), then the Studio (content folder, automatic updates, Claude Code, CurseForge, Modrinth
and Hangar accounts). The columns are balanced to end at the same height. Only the content scrolls: the **Settings**
title and its close button stay visible. `Ctrl` + `,` opens or closes the settings from anywhere in the app.

## Usage

The role and the followed repository. Two tabs, **Receiver** and **Publisher**, show the current role.

**As a receiver**, the **Modpacks from** line shows the repository whose modpacks the Library shows. **Change** lets
you follow another one (see [Following another publisher’s modpacks](library.md#following-another-publishers-modpacks)).

**As a publisher**, the section shows:

- **GitHub repository of the modpacks**, with **Change** to choose another one (the connected account must be able to
  publish on it);
- **GitHub account**: the account used to publish, and where the connection comes from (see
  [Connecting the GitHub account](publisher.md#connecting-the-github-account));
- **Go to the Studio**.

To **become a publisher**, click the **Publisher** tab: the form asks for the repository and the GitHub account (see
[Becoming a publisher](publisher.md)). To **go back to receiver**, click the **Receiver** tab: the Studio tab
disappears, the Library is shown. The content folder, the GitHub connection and the releases are not touched: becoming
a publisher again finds them again.

## Language

**Interface language**: English or French. The change applies straight away, to the window, the notification area
menu and the command line (`mpm`), as well as to this help and to Claude’s replies. Dates follow the language (British
format in English: day/month/year).

The language is chosen at the first launch of a new installation (see
[Installation and first launch](installation.md#first-launch)). Published content (names, descriptions and notes of
modpacks) is never translated.

## Appearance

The app’s colour style and the size of its interface. Everything applies straight away, to the whole window.

**Style**: each thumbnail shows a style with its own colours; a click applies it. Six styles are provided: **Grass**
(the original style), **Ocean**, **Amethyst**, **Nether**, **High contrast** and **Snow**, a light style.

**Match Windows**, the first thumbnail (and the choice of a new installation), follows the light or dark mode of
Windows: two menus choose the style used in light mode (**Snow** at first) and the one used in dark mode (**Grass** at
first), custom styles included. The app switches by itself as soon as Windows changes mode. With **Match Windows**,
customising a style replaces the style of the mode shown at that moment.

A **custom style** is created with **New style** (from the current style) or **Customise** under a provided style. Its
window sets, with a preview next to it:

- its **name**;
- three **colours**: the **background**, the **text** and the **accent** (main buttons, links, switches). The other
  shades of the interface are derived from them. A colour is chosen in the Windows palette or typed in hexadecimal
  (`#3a8a22`). A warning flags a text too close to the background;
- the **look**: the **corners** (square, slight, rounded, very rounded), the **heading font** (Space Grotesk, Inter or
  Segoe UI), the **animations** and the **blur effects** (blurred background behind windows, glows).

**Save** adds it to the thumbnails and applies it. A selected custom style can be **edited**, **duplicated** or
**deleted** (a second click confirms the deletion); deleted, it gives way to the **Grass** style. Custom styles stay on
this PC, in the app’s settings (24 at most).

**Interface size**: from 80% to 150%. All elements, texts included, grow or shrink together. `Ctrl` + `+` and `Ctrl` +
`-` go to the next or previous step from any view, `Ctrl` + `0` goes back to 100%. The window’s minimum size grows with
the interface, without exceeding the screen.

## Content folder

Reserved for publishers: the folder where the Studio keeps the contents (modpacks, mods, resource packs, shaders,
plugins), one subfolder per content. **Change…** chooses another one, **Open** shows it in File Explorer. See
[The Studio](studio.md#choosing-the-contents-folder).

## CurseForge

The state of CurseForge: installed (Overwolf version or standalone app), or not found with a **Download** button.

- **Restart CurseForge** closes then reopens CurseForge, so that it shows a modpack installed while it was open (see
  [When CurseForge was already open](curseforge.md#when-curseforge-was-already-open)).
- **Open CurseForge after an installation** (on by default) launches CurseForge at the end of each installation. If it
  was already open, the app offers to restart it instead.

## Instances folder

CurseForge’s `Instances` folder, where modpacks are installed, and how it was found: **Chosen manually**, **Detected
automatically from CurseForge** or **CurseForge’s default location**.

- **Change…** chooses another folder;
- **Open** shows it in File Explorer;
- **Automatic detection** (after a manual choice) goes back to detection.

Only change it if the install folder was changed in CurseForge’s Minecraft settings and the app does not find the
profiles. See [The instances folder](curseforge.md#the-instances-folder).

## Startup and updates

- **Launch with Windows** (on by default): when the PC starts, the app launches by itself. For this it registers in
  Windows’ startup apps, where it can also be turned off (Task Manager, **Startup apps** tab). Turned off, the app
  removes its registration.
  - **Open the window at startup** (off by default): the window opens minimised in the taskbar, and maximised with a
    click on its icon. Turned off, the app starts in the background: only its icon appears in the notification area,
    at the bottom right of the screen, and a click on it opens the window straight away.

Closing the window does not quit the app: it carries on in the background, its icon in the notification area, and
reopens at once (click on the icon, Start menu, shortcut, taskbar pin). The first time, a balloon reminds you of it.
To really quit it: right-click its icon, then **Quit Modding Manager**. A publisher also finds **Open the Library** and
**Open the Studio** there. If a publication is in progress, quitting first asks for confirmation.

- **Update modpacks automatically** (on by default): a new version of a modpack installed by the app installs itself,
  window open or closed, except during a game launched with this modpack. Turned off, the update is still offered by
  the **Update** button. See [Automatic modpack update](library.md#automatic-update).
  - **Check published modpacks**: interval between two checks, from every minute to every 6 hours (every 5 minutes by
    default). It applies even when automatic update is off: new versions appear in the Library.
- **Update the application automatically** (on by default): when a new version is out, the app installs it by itself
  at launch, or while it is running in the background (window open, it waits for it to close), then restarts. Turned
  off, the update is still offered at the top of the window and installs in one click. See
  [App updates](app-updates.md#automatic-update).
  - **Check for new versions of the application**: interval between two checks, from every minute to every 6 hours
    (every 10 minutes by default). Waking the PC also triggers a check.

## Window on opening

Where and at what size the window opens: at launch, and each time it is reopened while it was running in the
background (click on the notification area icon, Start menu, shortcut). A window already shown or only minimised in
the taskbar simply comes back to the front, without moving.

- **Large window** (default): maximised on the primary screen.
- **Chosen size and position**: a map of the screens shows the future window in green. Dragging it chooses its
  position, pulling its edges or corners chooses its size; with the keyboard, the arrows move it (`Shift`: in steps of
  50 pixels) and `Alt` + arrows resize it. **Width**, **Height**, **Position X** and **Position Y** can also be typed,
  in Windows pixels (scaling included). **Use the current window** saves the size and position it has right now. If
  this place is no longer visible enough (screen unplugged), the window opens maximised.

## Shortcut

Shows whether Modding Manager has a shortcut on the desktop.

- **Add to desktop** (or **Recreate on the desktop**) creates the shortcut on the desktop, or replaces it. Recreating
  it also fixes an icon that stayed blank.
- **Other location…** creates a shortcut at the chosen place.

## CurseForge account

Reserved for publishers: what is needed to work with CurseForge.

- **CurseForge API key**: used to look for updates of mods, texture packs and shaders. It is created on
  [console.curseforge.com](https://console.curseforge.com/) (**Profile API key**).
- **Author token**: used to upload modpacks to the publisher’s CurseForge projects. It is created on
  [authors.curseforge.com](https://authors.curseforge.com/account/api-tokens) (**API Tokens**).

Paste the key or the token in its field, then click **Check and save**: CurseForge must accept it, otherwise nothing is
saved. The state shows whether it is saved and accepted. **Remove** deletes it from the app. Both are encrypted by
Windows for the current account (like the GitHub connection); neither the app, nor the terminal, nor Claude show them.

## Modrinth account

Reserved for publishers: the **personal access token** that uploads [mods](studio.md#mods) to their Modrinth project.
It is created on [modrinth.com/settings/pats](https://modrinth.com/settings/pats), with the **Read user data**, **Read
projects**, **Read versions** and **Create versions** rights.

Paste it, then click **Check and save**: Modrinth must accept it, otherwise nothing is saved. The state shows the
token’s Modrinth account. **Remove** deletes it. It is encrypted by Windows like the GitHub connection; neither the
app, nor the terminal, nor Claude show it.

## Hangar account

Reserved for publishers: the **API key** that uploads [plugins](studio.md#plugins) to Hangar (hangar.papermc.io). It is
created in the Hangar account settings (**API Keys**), with the `create_version` right. Like the Modrinth token:
**Check and save** has Hangar accept it (the state shows the account), **Remove** deletes it, and it is encrypted by
Windows without ever being shown.

## Automatic updates

Reserved for publishers. **Enable** creates the Windows scheduled task that does, at the times of the modpacks’
calendars, the runs whose turn has come; the section says at what times it runs. Times are set in each modpack’s
calendar, and the task follows them by itself. **Wake the PC from sleep** wakes it for this. **Save** changes the
wake-up, **Remove the task** deletes it. **Hand failures over to Claude Code** has Claude Code analyse an update that
fails the tests. See [Automatic updates](automatic-updates.md).

## Claude Code and terminal

Reserved for publishers. Shows whether [Claude Code](https://claude.com/claude-code) is installed on this PC and
whether it is connected to the modpacks. **Connect** (or **Reconnect**) registers the app in Claude Code: it can then
create, set up and publish modpacks at the publisher’s request. The section also reminds you that the same operations
exist in a terminal (`mpm.cmd`). See [Claude Code and commands](commands.md).

## About

The number of the installed version and its release date.

- **Check for updates** asks GitHub straight away. An available update is offered at the top of the window;
  otherwise, a notification confirms that the app is up to date.
- **What’s new** opens the app’s version history.
- **Documentation** opens this help.
- **Report a problem** opens the report form (see [Reporting a problem](reporting.md)).
- **Open the log** opens the error log (`logs\modding-manager.log`, see [Files and folders](files.md#on-the-pc)) in
  Notepad.
- **GitHub repository** opens the project’s page in the browser.

## Support

Shown only to the owner of the WolfGang-PRoxa apps, when the GitHub account connected in the app is theirs (GitHub
confirms it). **Hide the “Buy me a coffee” button** removes the button from the title bar, in this app and in every
WolfGang-PRoxa app on this PC that has this button. For everyone else, the button always stays.

## The window

- The window opens maximised, with the taskbar still visible, or at the place chosen in
  [Window on opening](#window-on-opening). Its minimum size is 960 × 640 pixels, more if the interface is enlarged (see
  [Appearance](#appearance)).
- The title bar can be dragged to move the window; a double-click maximises it or brings it back to its size.
- The buttons on the right **minimise**, **maximise** (or **restore down**) and **close** the window. In full screen,
  the middle button exits it.
- `F11` switches to full screen, and exits it back to the previous size.
- Closing the window hides it: the app carries on in the background (see
  [Startup and updates](#startup-and-updates)). Quitting it during a publication (or another Studio operation) first
  asks for confirmation: **Continue** lets it finish, **Close anyway** interrupts it, and what was not finished will be
  picked up at the next publication (see [One operation at a time](publishing.md#one-operation-at-a-time)).

## Keyboard shortcuts

| Key                         | Action                                                             |
| --------------------------- | ------------------------------------------------------------------ |
| `F1`                        | Open or close the help                                             |
| `Ctrl` + `,`                | Open or close the settings                                         |
| `Ctrl` + `W`                | Close the window (the app carries on in the background)            |
| `F11`                       | Switch to full screen, or exit it                                  |
| `Esc`                       | Close the dialog window, the details panel or the help             |
| `Ctrl` + `+` / `Ctrl` + `-` | Enlarge or shrink the interface (see [Appearance](#appearance))    |
| `Ctrl` + `0`                | Go back to the normal interface size                               |
| `Enter`                     | Confirm the current form (repository, GitHub token, modpack name…) |
| `Ctrl` + `K`                | In the help, search all the pages                                  |
| `Alt` + `←`                 | In the help, go back to the previous page                          |
