# Development

This page is for anyone who wants to change the application: prerequisites, commands, code organisation,
documentation, change tracking, publishing a new version, and a detailed technical reference (architecture, facts
observed on CurseForge, known pitfalls).

## Prerequisites

- Windows 10 or 11;
- [Node.js](https://nodejs.org/) 24 (with npm 11) and [Git](https://git-scm.com/);
- preferably CurseForge, to try installations.

```bash
git clone https://github.com/WolfGang-PRoxa/minecraft-modding-manager.git
cd minecraft-modding-manager
npm install
npm run dev
```

npm 11 only runs the install scripts allowed in `allowScripts` (`package.json`): the Electron binary is therefore
downloaded on first launch. If it is missing, `node -e "require('electron')"` downloads it.

> [!WARNING]
> The VS Code integrated terminal sets `ELECTRON_RUN_AS_NODE=1`: Electron then starts as Node and the application
> crashes on launch. Remove this variable before `npm run dev`.

## Commands

| Command                                        | Effect                                                                                                                                                                                                                                                                              |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                  | The application in development, with hot reload of the interface.                                                                                                                                                                                                                   |
| `npm run studio`                               | The same, opened on the Studio (`--studio`).                                                                                                                                                                                                                                        |
| `npm run format`                               | Formats the whole repository with Prettier.                                                                                                                                                                                                                                         |
| `npm run lint`                                 | Code analysis by ESLint.                                                                                                                                                                                                                                                            |
| `npm run check`                                | Everything the CI checks apart from tests: formatting (`prettier --check`), ESLint, types and documentation.                                                                                                                                                                        |
| `npm run typecheck`                            | Type checking: main process, scripts, interface and relay.                                                                                                                                                                                                                          |
| `npm run docs:check`                           | Checks the documentation and the version history (see below).                                                                                                                                                                                                                       |
| `npm test`                                     | The tests (`test/*.test.ts`, with `node:test` and tsx): engine, commands, MCP server, on temporary folders and a fake GitHub.                                                                                                                                                       |
| `npm run test:ui`                              | The interface tests (`test-ui/*.test.ts`), in the real window with Electron and a fake GitHub: adaptive layout from 960 to 2560 px (`npm run test:layout`), “Match Windows” theme, shortcuts, error log. Needs `npx electron-vite build`; on Linux without a screen, `xvfb-run -a`. |
| `npm run build`                                | Types, documentation, tests, then compilation into `out/`.                                                                                                                                                                                                                          |
| `npm run build:win`                            | The Windows installer, in `dist/`: compilation, installer window images, then electron-builder.                                                                                                                                                                                     |
| `npm run changelog`                            | State of the version history (see [Change tracking](#change-tracking)).                                                                                                                                                                                                             |
| `npm run mpm -- <command>`                     | The engine commands (see [Claude Code and commands](commands.md)); without an argument, their list; common options `--json`, `--yes`, `--dir`, `--repo`; `npm run mpm -- mcp` starts the MCP server. `npm run modpacks:organize` and `npm run modpacks:publish` are shortcuts.      |
| `npx tsx scripts/generate-installer-images.ts` | Regenerates the installer window images (`build/installer/`) from the logo `build/icon.png`. `npm run build:win` does it.                                                                                                                                                           |

## Code organisation

An [Electron](https://www.electronjs.org/) application: one main process, a single window, two views (Library and
Studio). The interface uses React 19, Tailwind CSS 4 and zustand, compiled by electron-vite.

| Folder              | Contents                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main`          | Main process (Electron): window, reading releases (`github.ts`), installation (`installer.ts`), application update (`appUpdate.ts`), reports (`report.ts`), connection to Claude Code (`claudeCode.ts`), IPC channels.                                                                                                                                                                                          |
| `src/core`          | The engine, in pure Node (no Electron, checked by a test): settings, GitHub connection, CurseForge, player choices, and the Studio (`studio/`: folder, zip analysis, organising, publishing). Operation lock and journal, shared between processes.                                                                                                                                                             |
| `src/core/commands` | The command registry: a command = a name, a description, parameters (zod) and a function. The command line and the MCP server are derived from it.                                                                                                                                                                                                                                                              |
| `src/cli`           | `mpm`, the command line (`mpm.cmd` in the installed application), and `mpm mcp`.                                                                                                                                                                                                                                                                                                                                |
| `src/mcp`           | The MCP server for Claude Code, and the instructions it gives Claude.                                                                                                                                                                                                                                                                                                                                           |
| `src/preload`       | The bridge between the window and the main process: `window.api` and `window.studio`.                                                                                                                                                                                                                                                                                                                           |
| `src/renderer`      | The interface: `src/` (Library, components, state), `src/studio/` (Studio view), `src/docs/` (built-in help).                                                                                                                                                                                                                                                                                                   |
| `src/shared`        | Shared code: types, configuration (`APP_REPO`…), release format, reading the documentation and the version history, translation (`i18n.ts`).                                                                                                                                                                                                                                                                    |
| `src/locales`       | The interface texts: `en.json` (English, the default language) and `fr.json` (French), with the same keys.                                                                                                                                                                                                                                                                                                      |
| `test`              | The tests, and their tools (`support/`: fake GitHub, fake CurseForge instances).                                                                                                                                                                                                                                                                                                                                |
| `scripts`           | Repository tools: `changelog.ts`, `docs.ts`, `blockmap.ts` (installer blockmap, recomputed by the CI after signing), and the installer image generator (`generate-installer-images.ts`, which reads PNGs with `png.ts`).                                                                                                                                                                                        |
| `docs`              | This documentation, in English; `docs/fr/` holds the French version.                                                                                                                                                                                                                                                                                                                                            |
| `relay`             | The report tracking service, hosted on Netlify (see [relay/README.md](../relay/README.md)).                                                                                                                                                                                                                                                                                                                     |
| `build`             | Logo (`icon.png`, 1024 × 1024 with transparency: the only source of the logo, for the interface, the executable, the shortcuts and the installer; `icon.svg` is the same drawing in vectors, for the site and documents), and the installer NSIS script (`installer.nsh`), which draws its windows in the application's colours. The images of these windows (`build/installer/`) are generated, not versioned. |
| `.github/workflows` | The CI (`ci.yml`: `npm run check` and `npm test` on every push and pull request, on Linux, Node from `.node-version`) and publishing the application on an `app-v*` tag.                                                                                                                                                                                                                                        |

The application repository (`APP_REPO`) and the identifier of the GitHub OAuth application used by “Sign in with
GitHub” (`GITHUB_OAUTH_CLIENT_ID`) are defined in `src/shared/config.ts`.

## Documentation

The documentation is made of Markdown pages, in English in `docs/` and in French in `docs/fr/`, under the same file
names. It reads as is on GitHub, and the application embeds both languages at build time: **Help** button in the
title bar, or `F1`. The help follows the application's language, and changing language keeps the same page open.

- **The summary** (`docs/README.md`, and `docs/fr/README.md`) defines the navigation, on GitHub as in the
  application: one heading (`## …`) per group, then one line `- [Title](page.md): description` per page, in display
  order. A page missing from the summary is not shown. Both summaries list the same pages in the same order.
- **Each page** starts with a unique title (`# …`), followed by an introductory paragraph.
- **Links** between pages are relative (`[text](curseforge.md#the-instances-folder)`) and stay within the same
  language: they work on GitHub and in the application. Anchors follow GitHub's rules: lowercase, punctuation
  removed, spaces replaced by hyphens, accents kept. An anchor cited in the code goes through `docAnchor(en, fr)`.
- **Callouts** use GitHub's syntax: `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`.
- **No HTML**: it is not shown in the application. Paths and names that contain angle brackets
  (`C:\Users\<user>`) go between backticks.
- Tables, lists, code blocks and usual Markdown formatting are supported.

`npm run docs:check` checks both summaries (each page exists and is listed, same pages in both languages), the
titles, the links (file and anchor), the format of the version history and the agreement of its two files.
`npm run build` runs it before each compilation: broken documentation blocks publishing.

A change in the application's behaviour comes with an update of the page that describes it, in both languages.

## Change tracking

The version history is kept in two languages, in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format,
in two files that say the same thing:

- [CHANGELOG.md](../CHANGELOG.md), in English: headings `### Added`, `### Changed`, `### Fixed`, `### Security` and
  `### Removed`, section `## [Unreleased]` at the top;
- [CHANGELOG.fr.md](../CHANGELOG.fr.md), in French: headings `### Ajouts`, `### Améliorations`, `### Corrections`,
  `### Sécurité` and `### Suppressions`, section `## [Non publié]` at the top.

One section per version, from newest to oldest, `## [1.2.0] - 2026-10-03`, split into headings. Each entry is a list
line, written for users. Interface labels are quoted in the file's language.

The “Unreleased” (“Non publié”) section, at the top, receives changes that have not been released yet. **Each commit
that changes what users see (`feat`, `fix`, `perf`) adds its entry to both files, in the same commit.**
`npm run docs:check` checks that they agree: same versions, same dates, same headings and as many entries in each.

Both texts are used in the application:

1. the application shows the history of its language in **Help → What’s new**, with the **Your version** label;
2. when a version is published, the CI builds the GitHub release text from `CHANGELOG.md`, followed by the same
   changes in French taken from `CHANGELOG.fr.md`;
3. the installed application reads this text again, in its language, to present the changes of an update before
   installing it, then highlights them right after.

### The changelog command

```bash
npm run changelog                       # state: “Unreleased” and commits since the last version
npm run changelog -- --brouillon        # adds to both files the commits they do not mention
npm run changelog -- --version 1.2.0    # prepares version 1.2.0 in both files
npm run changelog -- --notes 1.2.0      # shows the GitHub release text of 1.2.0
```

- **Without an option**, the command checks both files, shows the content of “Unreleased”, then lists the commits
  since the last `app-v*` tag. A `feat`, `fix` or `perf` commit is **mentioned** in a file if it changed it, or if
  its hash appears in a comment of the file (`<!-- 8f35361 -->`); it must be mentioned in both, otherwise the command
  says where to add it. Other types (`chore`, `docs`, `refactor`…) are ignored.
- **`--brouillon`** (draft) adds, in each file where it is missing, an entry for each unmentioned commit, under the
  heading that matches its type (`feat` → Added / Ajouts, `fix` → Fixed / Corrections, `perf` → Changed /
  Améliorations), from its message and followed by its hash in a comment. These entries must then be reworded for
  users, in French in `CHANGELOG.fr.md`.
- **`--version`** checks that both files agree, then turns “Unreleased” in each into a version dated today, creates
  a new empty “Unreleased” section, updates the comparison links at the bottom of the file and the version in
  `package.json` and `package-lock.json`. It creates neither commit nor tag.
- **`--notes`** writes the release text: the English headings of the version, the installer instructions, then,
  after a horizontal rule, a `## Français` section with the same changes and instructions in French. The
  application reads the part of its language up to the next rule; versions before 2.8.0 only read what precedes the
  first rule.

To stop a commit that does not concern users from being reported, cite its hash in a comment in both files, for
example `<!-- no visible effect: 1a2b3c4 -->` in the “Unreleased” section.

## Publishing a new version

1. `npm run changelog`: check that all changes are mentioned in both files, and reread the “Unreleased” section.
2. `npm run changelog -- --version 1.2.0`: the section becomes version 1.2.0 in both files, and `package.json` moves
   to 1.2.0.
3. Commit: `git commit -am "chore: version 1.2.0"`.
4. Push the commit and the tag:

   ```bash
   git tag app-v1.2.0
   git push origin main app-v1.2.0
   ```

The [`release-app.yml`](../.github/workflows/release-app.yml) workflow checks that the tag matches `package.json`,
takes the notes from `CHANGELOG.md` and `CHANGELOG.fr.md` (it stops if the version is missing from either), builds the
installer, has it signed by SignPath if signing is configured (not yet the case: manual approval on signpath.io),
recomputes its blockmap (`scripts/blockmap.ts`, with electron-builder's code: signing changes the installer) and
publishes the release with the installer and its `.blockmap`, used for
[differential updates](app-updates.md#differential-download). Installed applications then offer it at the top of
their window, with its changes.

The workflow has two jobs: `build` (read-only access to the repository) builds and has it signed, then `publish`, the
only one allowed to write to the repository, publishes the installer without running the repository's code or its
dependencies. Each external action is pinned to a commit, its version in a comment (`# v5.1.0`): updating it means
replacing the commit and the comment, after reading the action's changes.

> [!CAUTION]
> An `app-v*` tag publishes a version for all users: only push it once the version is ready.

## Testing safely

- **Without GitHub**: a local fake release server and the variable `MM_GITHUB_API=http://localhost:<port>/repos/o/r`
  (with `GITHUB_TOKEN=x` for the Studio and scripts) replace the GitHub API. This variable is ignored by the
  installed application.
- **Page security policy**: `src/renderer/index.html` carries the one of the compiled application (no script written
  in the page, no connection, `https` images). Only the development server relaxes it (`electron.vite.config.ts`): an
  image served by a local fake `http://` server therefore shows with `npm run dev`, not in the compiled application
  (`out/`).
- **Isolated data**: `--user-data-dir=<folder>` gives the application other settings, another connection and another
  cache; `APPDATA=<folder>` does the same for scripts. Also choose a test `Instances` folder so as not to touch the
  real CurseForge.
- **Installer**: build it under another identity (`-c.appId`, `-c.productName`…) so as not to replace the real
  installation, then uninstall it with `/S`. Run again, it shows the **Already installed** window; an older version
  (`-c.extraMetadata.version=…`) gives the update and downgrade windows, and with the test application left open, the
  **Application running** window.
- **Application update**: never click **Update** in a test version connected to the real GitHub, it would run the
  real installer.
- **Language**: the `language` setting (`settings.json`) chooses the interface language: `null` brings back the language
  choice of a new installation, and a `settings.json` without the key is an installation from before 2.8.0, which
  stays in French. `LANG=fr_FR` (or `en_US`) sets the language of `mpm` when no setting exists.

## Conventions

- Interface and messages in English by default, and in French; every text goes through `t()` (`src/shared/i18n.ts`)
  with a key present in `src/locales/en.json` and `src/locales/fr.json` (checked by `test/i18n.test.ts`). The English
  uses British spelling (“organise”, “colour”); the French addresses the user as “tu”.
- Documentation and README in an impersonal tone: in English, neutral sentences (“the player”, “the publisher”); in
  French, infinitives, passive forms, « le joueur », « le publieur » (quoted interface labels stay as they are). The
  README is in English (`README.md`, shown by default), its translations are called `README.<language>.md`
  (`README.fr.md`) and each version carries the language buttons at the top.
- Code identifiers in English; commit messages in French, in the conventional format: `feat: …`, `fix: …`,
  `docs: …`, `chore: …`.
- The [code signing policy](https://github.com/WolfGang-PRoxa/minecraft-modding-manager#code-signing-policy) is
  required by SignPath: keep it up to date in each version of the README.
- Licence: [MIT](../LICENSE).

## Technical reference

Detailed notes for anyone changing the code: the role of each file, release conventions, what was observed on
CurseForge and the pitfalls already met. They are updated with the code they describe.

The project has been called **Modding Manager** since 2.0.0 (Modpack Manager up to 1.9, Modpack Downloader up to
1.0.5).

A Windows application (Electron) that shows the Minecraft modpacks published as releases on
`WolfGang-PRoxa/minecraft-modding-manager` and installs them directly as CurseForge profiles. A single window, two
views: the **Library** (installing modpacks) and the **Studio** (organising one's zips and publishing releases),
reserved for publishers. On first launch, the user chooses the language (English by default, French proposed when
Windows is in French), then the role: **receiver** (default) or **publisher** (GitHub repository + an account
allowed to publish to it). Changing role changes the view, never the window or the process. Interface and messages in
English or French (`src/shared/i18n.ts`, `src/locales/`).

### Detailed architecture

- `src/main/` — Electron main process (a single one, a single window). The business logic is in `src/core/`.
  - `index.ts`: instance lock, `studio-media:` protocol declared before `ready`, IPC of the app then of the studio.
    Launched again while it runs (`second-instance`, possibly with `--studio`) → `app:activated`. The language is set
    by `initLanguage` (`core/settings.ts`) before the window is created; `settings:update` saves a new `language` and
    applies it to the main process at once.
  - `windowState.ts`: window opened according to the `window` setting (`shared/windowPlacement.ts`, like CV Studio and
    ULA: `maximized` by default, or `custom` with `bounds`, dropped if less than 30 % visible): `initialBounds` at
    creation, `applyPlacement` each time a hidden window is shown again (`showWindow` in `index.ts`; a window shown or
    minimised by the user only comes back to the front). Full screen with F11, which restores the previous size; the
    title bar button maximises / restores one level down (`window:*` channels, including `window:displays` and
    `window:bounds` for `components/WindowPlacement.tsx`, the screen map of the settings).
  - `github.ts`: reads the releases of the followed repository (ETag cache on disk, offline mode; watching through the
    `github.com/<account>/<repo>/releases.atom` feed, outside the quota: the API is only read again if the feed
    changes, if a recent release waits for files (`hasIncompleteRelease`), every 30 min, or with `force`; unreadable
    feed = API at most every 5 min; no feed with `MM_GITHUB_API`), `modpack.json` through the public URL (outside the
    API quota), app updates always read in `APP_REPO` (`app-v*` tags): `findAppUpdate` only offers a release whose
    `.exe` installer is online.
  - `installer.ts`: download → SHA-256 check → extraction into a work folder on the same disk as `Instances` → switch
    by renaming. In-place update keeping the player's data (`PLAYER_DATA`) and their fields of
    `minecraftinstance.json` (`PRESERVED_INSTANCE_FIELDS`). `minecraftinstance.json` only enters the instance once the
    folder is in place, then it is rewritten (`placeInstanceFile`): see “Verified CurseForge facts”.
    `InstallResult.curseForgeRunning` makes the window offer “Restart CurseForge” instead of opening it. The player's
    choices then go through `playerChoices.ts`: at installation, the marker records what the version provides
    (`configFiles`: SHA-1 of each file of `config/`; `disabledByDefault`: mods installed disabled, `modKey` keys); at
    update, what differs from it comes from the player. `carryOverConfigs` (only if `keepPlayerConfigs`) keeps their
    modified config files (marker without hashes: file date after `installedAt`); `applyModStates` disables the mods
    requested by the publisher (`disabledMods`) then gives each mod back the state the player had given it.
    `InstallResult.keptConfigs` is announced in the notification.
  - `shortcut.ts`: the app's `.lnk` shortcut (desktop or chosen location). Not packaged: target
    `electron.exe "<project>"` and `.ico` icon generated from `build/icon.png`.
  - `startup.ts`: launch with Windows (`launchAtStartup` setting, on by default): `APP_NAME` value of
    `HKCU\…\CurrentVersion\Run`, `"<exe>" --minimized`, written by `setLoginItemSettings` only if it is missing or
    differs, removed only if it exists (rewriting it would re-enable the app disabled in the Task Manager:
    `StartupApproved`), read back with `reg query`; packaged only. The installer removes it at uninstallation.
    `launchWindow`: `--minimized` (launch with Windows) → window hidden if `launchMode` is `background` (default),
    otherwise minimised; `--background` (restart by the installer of an app that was running in the background) →
    hidden. The window is created and loaded even when hidden, maximised on first display.
  - `tray.ts`: notification area icon, taken from `build/icon.png` (embedded through `files`; not `getFileIcon`: the
    executable's PNG icons give Windows' generic icon) (click: open; right click: Open, Library / Studio for a
    publisher, Quit; menu built at each opening, so it follows the role and the language). `index.ts`: the close button (and any `close` outside
    `before-quit` / `session-end`) hides the window instead of closing it, with a balloon the first time
    (`backgroundHintShown`); only quitting really closes, with confirmation if a Studio task is running.
    `second-instance` shows the window (except with `--minimized` / `--background`). The installer closes the app by
    force after 3 s (taskkill's `WM_CLOSE` only hides it).
  - `backgroundUpdate.ts`: regular checks (examined every 30 s), window open or hidden, and when the PC wakes up
    (`powerMonitor` `resume`): modpacks every `packCheckMinutes` (5 by default), app versions every `appCheckMinutes`
    (10 by default), settings from 1 to 360 min (`shared/autoUpdate.ts`). Each catalogue read goes to the window
    (`catalog:changed`; the renderer no longer reads GitHub by itself). App version installed (`installAppUpdate` of
    `ipc.ts`, restart with `--background`) only if `autoUpdate`, app installed, window hidden and nothing running
    (`nextStep`), examined 1 min after each time the window is closed.
  - `packAutoUpdate.ts`: automatic update of installed modpacks (`autoUpdatePacks` setting, on by default):
    `packsToAutoUpdate` (latest version newer than the installed one **and published after `installedAt`**: a
    deliberate return to a previous version is kept); never if the game runs from the profile, or during an
    installation or an app update; `installModpack(…, { background: true })` does not open CurseForge; `install:auto`
    events (start / end, `announce`) for the window, Windows notification if it is hidden or minimised; failure or
    cancellation: same version retried 1 h later, failure announced once.
  - `appUpdate.ts`: app update. `installAppUpdate` reads the releases itself (nothing comes from the window), downloads
    the installer into `%LOCALAPPDATA%\Modding Manager\mises-a-jour`, compares its SHA-256 with the `digest` published
    by GitHub, runs it detached with `--updated` then quits; the installer restarts the app with `--updated`.
    Differential (`core/differentialDownload.ts`): the installer of the running version stays in this folder
    (`cleanAppUpdateDownloads` deletes the others, and moves there the one 2.3.1 left in `%TEMP%\modding-manager`);
    if its SHA-256 is the one of its release and both releases have an `<installer>.exe.blockmap`
    (`AppUpdateInfo.differential`, since 2.3.2), known blocks are copied and the others downloaded with `Range`; any
    failure, or more than 80 % to download, downloads the whole installer.
    Refused during a modpack installation or a studio operation (`busyWith`); conversely, while it runs
    (`appUpdateTask`), `install:start` and the studio lock (`blockedBy`) refuse to start.
    `noteRunningVersion` (`lastRunVersion` setting) tells at launch whether the app has just been updated, and from
    which version (`LaunchInfo.previousVersion`: the What’s new page marks as “New” what was received since).
    `AppUpdateInfo.releases` carries the text of each `app-v*` release newer than the app, up to the one offered.
    Update at startup (`autoUpdate` setting, on by default): `autoUpdateOnLaunch` → `LaunchInfo.autoUpdate` (never
    right after an update; packaged, or in dev with `MM_GITHUB_API`), the store runs `installAppUpdate` after the first
    reading of the catalogue. Minimised window: the installer receives `--minimized` and restarts the app with
    `--updated --minimized`.
  - `report.ts`: reporting a problem (`report:*` channels). Issue created on `APP_REPO` with the connected GitHub
    account (`resolveCredential`); without an account, or if GitHub refuses, the pre-filled “new issue” page opens in
    the browser. The body (`src/shared/report.ts`) is plain Markdown, readable as is in an email, with headings in
    English whatever the language; the technical information attached contains neither path nor account name. With
    **Attach the end of the log**, the last 50 lines of the error log, folded (`<details>`), shortened to fit in the
    browser link.
  - `logger.ts`: the error log `userData\logs\modding-manager.log` (`src/core/logFile.ts`: line format, masking of
    tokens and of the user folder, rotation 1 MB × 3), started by `initLogger` before anything else (also for the
    scheduled task). It catches uncaught errors and rejections of the main process, `console.warn` / `console.error`,
    the failures of every `ipcMain.handle` (the wrapper logs then rethrows), the window's console errors
    (`watchPageErrors`) and processes that stop. `log:open` opens it (Settings → About, report form). Lines are in
    English. Not to be confused with `journal.jsonl` (Studio operations).
  - `maintenance.ts`: `--maintenance` (scheduled task): `index.ts` does not take the instance lock, keeps the app's
    settings but puts Chromium's data in `userData\maintenance-session`, runs `runScheduledMaintenance` (publisher
    only; `due` runs; Claude for failures if `maintenanceClaude`; notification, a click launches the app with
    `--studio`) then quits. `maintenance:*` channels of the Studio view; `maintenanceTask` makes the app update wait.
    Interface: `studio/MaintenancePanel.tsx` (`UpdatesLine` on the card, trial to approve, `UpdatesDialog`),
    `studio/UpdatesCalendar.tsx` (`PackScheduleEditor`: calendar of one modpack; `UpdatesCalendarDialog`, `calendar`
    dialog: all modpacks, drag and drop `moveRun`, day panel, immediate saving through `configureUpdates` of
    `maintenanceStore.ts`), `MaintenanceSetting` (Settings: wake only, the times come from the calendars).
  - `claudeCode.ts`: connection to Claude Code (`claude:*` channels, Settings → Claude Code and terminal):
    `claude mcp add --scope user modding-manager --env ELECTRON_RUN_AS_NODE=1 -- <executable> <app.asar>/out/main/cli.js mcp`
    (native `claude.exe` from `~/.local/bin`, otherwise `where claude`, `.cmd` through cmd.exe). “Connected” =
    `claude mcp get` cites the cli.js of this installation. `askClaude`: `claude -p` (request through stdin),
    `--strict-mcp-config` with only the MCP server of this installation, `--tools ""`, given `--allowedTools`,
    `--permission-mode dontAsk`.
  - `studioIpc.ts`: `studio:*` channels (calling `StudioService`), images through `studio-media://cover/`, watching
    the contents folder (a change made by `mpm` or Claude refreshes the view). `studioTask` also counts another
    process's operation (shared lock): the app update waits for it.
  - `download.ts`, `ipc.ts`, `authIpc.ts` (`auth:*` channels), `roleIpc.ts` (`role:*` channels). `openFolder.ts`:
    `shell:openPath` and `studio:openPath` only open an existing folder (a file would be run). `index.ts` refuses
    every permission to the page except `clipboard-sanitized-write` (`restrictPermissions`).
  - Mandatory hashes: `installer.ts` refuses a modpack without `archiveSha256` (the one in `modpack.json`, otherwise
    the GitHub `digest` of the zip: `sha256FromDigest`, shared/releases), `appUpdate.ts` an update without `digest`,
    `addonFiles.ts` a CurseForge file without SHA-1 (`skipped`), `serverInstall.ts` a Forge / NeoForge installer that
    does not match its `<url>.sha256`.
- `src/core/` — the engine, pure Node: **never an Electron import** (`architecture` test). Reused by the window, `mpm`
  and the MCP server.
  - `playerChoices.ts` and `instanceAddons.ts` (pure Node, testable with tsx): carrying over the player's choices;
    reading and writing the state of mods in `installedAddons` (CurseForge project per file, `setAddonEnabled`).
  - `curseforge.ts`: detection (`curseforge://` protocol in `HKCR`, then known Overwolf/standalone paths), launch,
    `Instances` folder (setting > CurseForge logs > default), detection of a running Minecraft, restart
    (`restartCurseForge`, `curseforge:restart` channel: its processes closed politely then by force, never Overwolf,
    Minecraft or what runs from the game folder; refused if Minecraft is running). In recent Overwolf, CurseForge has
    no executable of its own: it is the `OverwolfBrowser.exe … --uid=<uid>` page (`matchCurseForgeProcess` reads the
    command line), which loads `Curse.Plugin.dll` (watching and reading profiles); its window belongs to
    `Overwolf.exe`. It is stopped by force, then we check that Overwolf did not restart it.
  - `settings.ts` (pure Node, no cache): `settings.json` of `userData` — `role` (`null` = first launch), `language`
    (`null` = language to choose; missing = installation from before 2.8.0, in French), `repo`, `workspaceDir`
    (contents folder), `lastView` (view reopened at launch), `lastRunVersion`… Also read by scripts
    (`%APPDATA%\Modding Manager\settings.json`). `initLanguage` sets the language of the process: the saved one,
    otherwise the system's (`languageFromTags`: French if the first known language is French, otherwise English).
  - `auth.ts`: GitHub connection shared by the app and the commands. Token encrypted by DPAPI through PowerShell
    (`github-auth.json` next to the settings, readable by scripts). Order: sign-in made in the app >
    `GITHUB_TOKEN` > `.env` (scripts) > `gh auth token`. Checks the right to publish (`permissions.push`) and handles
    sign-in by code (device flow, `GITHUB_OAUTH_CLIENT_ID`).
  - `githubEnv.ts`: API base of a repository; `MM_GITHUB_API` replaces it for all repositories in tests.
  - `modsSignature.ts` (pure Node): mods fingerprint of an instance (name and size of each `.jar` placed in `mods`),
    computed identically for a zip (`analyze.ts`) and for a CurseForge profile (`profiles.ts`, `listProfiles`,
    `curseforge:profiles` channel). Read again each time: ~30 ms for 29 profiles and 2,800 mods.
  - `profiles.ts`: the only reading of profiles (`listProfiles`, `readProfile`: folder name, `guid`, `groupId`,
    version, loader, active mods and their fingerprint, `projectID` → `curseforgeProjectId`, app marker →
    `installedPack`), fields of `minecraftinstance.json` kept in cache as long as date and size do not change (ATM10's
    file weighs 3 MB). `listGroups`: CurseForge folders (`groups.json`, Minecraft only). Read only: the app never
    writes in the profiles or in CurseForge's files.
  - `zip.ts` (yauzl, zip-slip protection, accepts a zip with a root folder), `fsutil.ts`, `powershell.ts`
    (`powershell`: script without a window, data through stdin; `moveToRecycleBin`; `protectSecret` /
    `unprotectSecret`: DPAPI, shared by `auth.ts` and `curseforgeAuth.ts`), `hiddenWindows.ts` (`startWindowHider`: a
    PowerShell process, C# 5, that hides the windows of the processes it is given and of those they launch, on
    `EVENT_OBJECT_SHOW`; `SetWindowPos` with `SWP_NOSENDCHANGING`, so that a busy game does not delay it; stdin closed
    without `stop` = the app is gone, the hidden games are killed).
  - `curseforgeAuth.ts`: CurseForge API key (`apiKey`, `x-api-key` header, checked by `GET /v1/games/432`) and author
    token (`uploadToken`, `X-Api-Token` header, checked by `GET minecraft.curseforge.com/api/game/versions`;
    `/game/version-types` answers 504 to an invalid token). 403 = refused. `curseforge-auth.json` next to the settings,
    encrypted; order: saved > `CURSEFORGE_API_KEY` / `CURSEFORGE_UPLOAD_TOKEN` > `.env`. Saved only by the window
    (Settings → CurseForge account, `cfauth:*` channels), after checking; no command receives or shows them
    (`curseforge status` only says whether they are accepted). `MM_CURSEFORGE_API` replaces both APIs in tests
    (`setCurseForgeApiOverride`, ignored once packaged).
  - `curseforgeApi.ts` (`CurseForgeClient`, publisher's key): `POST /v1/mods` (projects, `latestFilesIndexes`: latest
    file per Minecraft version, loader and release type), `POST /v1/mods/files`, changelog (HTML). Enumerations:
    loader Forge 1, Fabric 4, Quilt 5, NeoForge 6; release 1, beta 2, alpha 3; required dependency 3; categories mod
    6, texture pack 12, shader 6552; hash sha1 1, md5 2.
  - `curseforgeExport.ts`: export in CurseForge format from the zip of a version (`manifest.json`: `minecraft`
    (`modLoaders`: `manifestLoaderId`, without the Minecraft version that CurseForge adds to Fabric),
    `manifestType`, `manifestVersion` 1, `name`, `author: ''`, `files` (`projectID`, `fileID`, `required` = active
    mod), `overrides`, `image`; `modlist.html`; chosen `overrides/`), refused if a mod in `mods` has no CurseForge
    entry. `curseforgeUpload.ts` (`CurseForgeUploader`, author token): `gameVersionIds` (the version whose type has a
    `minecraft-…` slug, plus the loader: `modloader` type), `upload` (multipart `metadata` + `file`),
    `FILE_STATUS_LABELS`.
  - `trialProfile.ts` (`createTrialCopy`: copy next to the original, without logs or marker, new identity, paths
    rewritten, never launched) and `addonFiles.ts` (`replaceAddonFile`: download with `x-api-key`, SHA-1 checked
    before appearing, old file removed, entry rewritten by `installedFileFrom`; a disabled mod stays disabled; a file
    without `downloadUrl` is refused: its author forbids downloading outside CurseForge).
  - `trialUpdates.ts`: `applyToTrial` (copy `<profile> (essai)` + chosen updates; refused if a trial exists; without
    `downloadUrl` → `skipped`) and `promoteTrial` (carries over into the original the entries whose file differs: file
    copied from the trial, active / disabled state of the original kept, entry added with the original's guid; all or
    nothing: copies in `<trial>/.report-en-cours`, then renames retried with old files set aside and `journal.json`
    written before each move, `minecraftinstance.json` last; a failure undoes everything, an interrupted carry-over is
    undone at the next one). Service: `checkUpdates`, `applyUpdatesToTrial`, `promoteTrial` (inside
    `withCurseForgeClosed` of `curseforge.ts`: closed, written, reopened; refused if Minecraft runs from the profile
    or the trial; trial to the Recycle Bin), `discardTrial`. `TRIAL_PROFILE_SUFFIX` (shared/config); `library.ts`
    marks `trialPath` / `trialOf`, and a trial copy is never taken for the source of a modpack.
  - `gameTests/`: testing a profile. `modMetadata.ts` (`readModJar`: `fabric.mod.json` / `quilt.mod.json`,
    `META-INF/mods.toml`, `META-INF/neoforge.mods.toml`; Fabric jar-in-jar (`jars`, `provides`) and Forge
    (`META-INF/jarjar/*.jar` and paths of `META-INF/jarjar/metadata.json`, often `META-INF/jars/`); `FMLModType` of
    the manifest = library; multi-loader jar read according to the profile's exact loader (`LoaderPreference`: Forge
    reads `mods.toml`, NeoForge `neoforge.mods.toml`); `relations`: `required` / `breaks` (Fabric `breaks`, Forge
    `incompatible`) / `conflicts` (`conflicts`, `discouraged`) with their versions; `${file.jarVersion}` read from
    `Implementation-Version`; minimal `parseToml`). `versions.ts` (Fabric predicates; port of Maven 3.8's
    `ComparableVersion` and Maven ranges for Forge and NeoForge; null when in doubt). `staticChecks.ts`
    (`checkProfileFiles`: jars ignored by the loader (other loader, NeoForge-only in Forge, Forge-only in
    NeoForge ≥ 1.20.5) = warning and left out of the other checks; duplicates, missing dependencies,
    `versionFindings` (game, loader, other mods; Forge accepts a neighbouring game version: 1.20 on 1.20.1; a mod
    present in two jars or provided by another, like Indium by Sodium, is not checked); client mods =
    `environment: client`, `clientSideOnly`, or CurseForge file “Client” without “Server”). Checked on the owner's 29
    profiles (2,786 mods, on 2026-10-19): no false positive. `java.ts` (Java of the version:
    `Install/versions/<v>/<v>.json` `javaVersion`, then `Install/java/<component>`, then installed JDKs).
    `serverInstall.ts` (cache per loader in `%LOCALAPPDATA%\Modding Manager\test-servers`: Fabric launcher from
    meta.fabricmc.net, Forge / NeoForge installers `--installServer`, then `@libraries/.../win_args.txt`).
    `serverTest.ts` (copy of mods without the client ones + configuration folders, `eula.txt`, `server.properties` on
    a free port, offline, without whitelist (Minecraft 26 enables it), waiting for “Done (…s)!”, `whileRunning` then
    `stop`; otherwise crash report). `logIssues.ts` (`LogIssueCollector`: `ERROR` / `FATAL` lines, `WARN` lines that
    speak of a failure, following exception, key without numbers; `newIssues` compares two tests).
    `clientLaunch.ts` (`clientArguments`: the game's Java command from `Install/versions/<id>.json` and its
    `inheritsFrom`, launcher rules (`has_custom_resolution`, `is_quick_play_multiplayer`), deduplicated libraries (the
    loader's first), jar of the launched version, offline player (`offlineUuid`), `--quickPlayMultiplayer` otherwise
    `--server`/`--port`; `profileVersionId`: `id` of `baseModLoader.versionJson`). `playerTest.ts` (`runPlayerTest`:
    server, then clients `Testeur1`… in `%LOCALAPPDATA%\Modding Manager\test-clients\<name>` (mods as hard links,
    configurations, lightened `options.txt`, without shaders), connection read in the server log (“joined the game”,
    “lost connection” with or without address), loading failure read in the client's (Forge and Fabric show a window
    and wait); connection failed after “Connecting to 127.0.0.1” (`ReadTimeoutException`…: two heavy clients at once)
    = game restarted once; refusal “Channels [x:y] rejected their server side version” / “mismatched mod list” =
    client finished, and if a jar left out of the server as a client mod declares one of these ids, the whole test is
    run again once with this jar on the server (`keepOnServer` of `serverTest.ts`); `gamemode`,
    `time set midnight`, `spreadplayers`, then end; `unavailable` if the game is not installed or memory is short;
    windows hidden (`startWindowHider`) unless `backgroundTests` is `false` in the `pack.json` of the source modpack
    (`testsInBackground`, trial included) or `background` is given, otherwise, or if hiding is not possible, moved
    behind the user's during loading (`sendWindowsToBack`); `stopProcessTrees` also stops the orphan
    Java processes started during the test, like Crash Assistant's). Tried on 2026-10-19 with 2 players: Fabric 1.21.8
    (86 s), Forge 1.20.1 79 mods (143 s), Fabric 26.3 (65 s). `reports.ts`: latest report per profile and per kind
    (`files`, `server`, `players`), each with `modsSignature`: `reportsBySignature` finds the tests of a version (same
    mods), even ones made on a trial that is gone; `testVerdict` (shared) turns them into the `VersionView.tests`
    summary, recalled by `annotatePlan` when publishing. Service: `checkProfile`, `testServer`, `testPlayers`,
    `testAll` (lock), `lastTests`, `currentTests`; commands `tests check`, `tests server`, `tests players`,
    `tests all`; interface `studio/ProfileTests.tsx` (`TestsPill` on a version's line and in CurseForge publishing).
  - `updates.ts` (`checkUpdates`, read only): for each project in `installedAddons`, the most recent file (highest id)
    for the same Minecraft version and the same loader (`bestFileIndex`; Quilt accepts Fabric; texture pack / shader
    whose installed file does not cite the version: latest file of all versions), then the missing required
    dependencies (4 rounds). Pinned projects (`pinned`), `release` / `beta` channel. `.jar` files unknown to
    `installedAddons` are `untracked`, never touched. Commands `updates check` and `updates changelog`.
  - `lock.ts` (`OperationLock`) and `journal.ts` (`Journal`), created by `operationTools(holder)` (`operations.ts`)
    next to the settings: `operation.lock` (exclusive creation `wx`; operation, `holder`, pid, token; ignored if the
    process is dead or after 24 h) and `journal.jsonl` (one line per write: source, operation, result;
    `journal.old.jsonl` beyond 512 KB). `StudioService.exclusive` takes the lock and logs; small writes (details,
    settings, notes, image) go through `logged` (journal without lock).
- `src/core/studio/` — the Studio. `StudioService` (`service.ts`) is the single entry point of the window and the
  commands; its options inject what depends on the host (`trashItem`, `lock`, `journal`, `blockedBy`, `coverUrl`).
  - `workspace.ts`: reading the folder (one subfolder per content, `pack.json`, `cover.*`), organising
    (`planOrganize`/`applyOrganize`). `pack.json` `type` (`ContentKind` of `shared/content.ts`, missing = modpack): a
    type not supported yet (`supported: false`) is shown with an error, without analysis or publishing;
    `requireModpack` refuses the operations specific to modpacks (source profile, zips, CurseForge, settings,
    updates), `buildLibrary` and maintenance only see modpacks.
  - `mods.ts`: mods (`type: 'mod'`). The folder contains the jars; a version = the jars of the same declared version
    (`analyzeJar`: `readModJar` of gameTests, loaders according to the metadata files present,
    `minecraftVersionsOf` only keeps precise versions, SHA-256 and SHA-1). `pack.json` `source`: folder where the mod's
    project drops its builds (`sourceVersions`: a copy under another name, `lma-latest.jar`, counted once). Service:
    `createModFromSource` (name, id, description and icon of the jar → `cover.*`), `availableModVersions`,
    `importModVersions`, `linkModSource`, `deleteModVersion`, `publishModToCurseForge` (`publishModVersion` of
    `curseforgePublish.ts`: displayed name = jar without `.jar`, `Client` / `Server` versions according to the side
    (mods only: `side: null` for a pack or a shader, CurseForge refuses these tags there), dependencies by slug = mod
    id, `searchBySlug` class 6). `computePlan`: steps `create-content` / `update-content` (`mod-<id>-v<version>`,
    jars + image + `content.json`), removal of `mod-` releases under the same rule as `pack-` (blocked if the mod is
    in error). Interface `studio/ModCard.tsx`.
  - Modrinth (mods only): `core/modrinth.ts` (personal access token encrypted in `modrinth-auth.json`, order saved >
    `MODRINTH_TOKEN` > `.env`, checked by `GET /v2/user`; `ModrinthClient`: `Authorization` header without “Bearer”,
    mandatory `User-Agent`; `MM_MODRINTH_API` in tests) and `studio/modrinthPublish.ts` (`resolveModrinthProject`
    refuses a type other than `mod`, `publishToModrinth`: version `<name> <version>`, dependencies by slug = mod id).
    `pack.json` `modrinth` (`projectId`, `slug`, `url`, `versions`). Service `linkModrinth`, `publishModToModrinth`,
    `modrinthVersions`; `updatePublishTargets({ unlinkModrinth })`. Interface `studio/ModrinthPanel.tsx`, Settings →
    Modrinth account; commands `modrinth *`.
  - `packFiles.ts`: resource packs and shaders (`type: 'resourcepack' | 'shader'`), numbered versions
    (`<Folder>-v<N>.zip`, unnumbered zips organised by `planOrganize` like a modpack's). `readPackZip` (`pack.mcmeta`
    at the root or under a folder; shader: `shaders/` folder), `packFormats` (`min_format`/`max_format`,
    `supported_formats`, `pack_format`) and `RESOURCE_PACK_FORMATS` (formats → Minecraft versions, from
    minecraft.wiki, to be completed with each version). `pack.json` `minecraftVersions` replaces those of the zip
    (mandatory for a shader before CurseForge / Modrinth). Service: `createPackContent` (linked folder → v1 zipped by
    `zipFolder`, or zip copied), `zipContentVersion`, `setMinecraftVersions`. Views and engine speak of
    `contentVersions` / `ContentVersionView` for mods, packs and shaders; `ModCard.tsx` is the card of these three
    types (`KIND_UI`, `NewContentDialog`); commands `content *` (`commands/content.ts`). Fake server
    `test/support/fakeModrinth.ts`. The `lma` slug is taken on Modrinth (someone else's modpack). `pack.json` also
    carries the version settings (`exclude`, `disabledMods`, `keepPlayerConfigs`, written only when they serve;
    `normalizePackSettings`).
  - `analyze.ts`: validating a zip (CurseForge instance, refusal of `manifest.json` exports), SHA-256, mods
    fingerprint, list of mods with their CurseForge project (`CachedAnalysis.mods`, kept in the main process),
    `.studio-cache.json` cache (its `version` number changes when the analysis gains a field: 3 today).
  - `sync.ts`: `computePlan` (folder ↔ `pack-*` releases: create / update / delete) and `applyPlan`. The
    `modpack.json` of each version receives `disabledMods` (files of this version, resolved by `disabledFilesOf` from
    the CurseForge project or the file name) and `keepPlayerConfigs`, missing when they do not serve: existing
    releases are not sent again for nothing (`comparable`: missing = empty = false).
  - `contents.ts`: contents of a zip for the “Contents” window (`ContentsDialog`): files from the instance folder,
    mods named after `installedAddons` of `minecraftinstance.json`, preview of a file (text cut at 256 KB, image as
    `data:`, nothing for a binary). The service only opens zips of the contents folder.
  - `githubApi.ts`: write client (configured repository), streaming uploads.
  - `archive.ts`: zip of an instance (`DEFAULT_EXCLUSIONS` + the modpack's exclusions; `maxSize`: 2 GB only if the
    modpack is published on GitHub, like `githubSizeError` at analysis), excluded files found in a zip
    (`findExcludedInZip`) and rewriting without them (`stripExcludedFromZip`, one entry at a time), `service.ts`:
    orchestration, lock and journal; the zips that will leave at the next publishing are searched for excluded files
    (`findExcluded`, memorised): warning on the line and in the plan (`annotatePlan`). `settings.ts`: contents folder.
  - `library.ts` (`buildLibrary`, pure): the publisher's view (`PublisherLibrary`): CurseForge folders then “No
    folder”, each profile facing the modpack that comes from it (`pack.json` `profile`: guid, otherwise name; failing
    that, guessed: same mods as a version, otherwise same name; never an `installedPack` profile) and its state
    (`unlinked`, `no-version`, `up-to-date`, `older`, `changed`: mods fingerprint compared with the versions).
    Service: `library()`, `linkProfile`, `createPackFromProfile` (modpack + v1, a single lock); `zipInstance` records
    the zipped profile as the source (`zipNextVersion`).
  - `curseforgePublish.ts` (CurseForge): `resolveProject` (number, slug or page; class 4471 = modpack),
    `inspectProject` (highest `_V<N>` of the displayed names, attached files of the latest version, read in its zip on
    the file server: `downloadUrl` is empty for modpacks), `publishVersion` (export from the version's zip, then
    upload), `versionStatuses`. Service: `linkCurseForge` (raises `lastVersion` to the highest `_V`),
    `updatePublishTargets` (attached files, `github`, removing the link; never published anywhere),
    `publishToCurseForge` (lock; refused for a version already sent or older than a sent version),
    `curseForgeStatuses`. `pack.json`: `curseforge` (`projectId`, `url`, `overrides`, `files`: CurseForge file per
    number) and `github: false` (CurseForge only: `computePlan` sets the modpack aside, its releases are never
    removed). Interface: `studio/CurseForgePanel.tsx` (“Published on…” line, settings, pill per version, button on the
    latest version).
- Plugins: `studio/pluginFiles.ts` (`parsePluginYml`: top-level keys and lists only; `analyzePluginJar`:
  `plugin.yml` or `paper-plugin.yml`, platforms paper/spigot/bukkit/purpur (+ folia), `api-version` as the starting
  Minecraft version, refusal of an unfilled `${…}` version). Same circuit as mods (`scanModFolder` /
  `sourceVersions` receive the analyser). No CurseForge (dev.bukkit.org), SpigotMC without an API. Hangar:
  `core/hangar.ts` (encrypted key `hangar-auth.json`, `HANGAR_API_KEY`, `POST /api/v1/authenticate?apiKey=` → JWT,
  header `Authorization: HangarAuth <jwt>`; multipart upload `versionUpload` JSON + `files`, platform `PAPER`, channels
  Release / Snapshot; `MM_HANGAR_API` in tests, `test/support/fakeHangar.ts`). `pack.json` `hangar`. Interface
  `studio/HangarPanel.tsx`, Settings → Hangar account; commands `hangar *`.
- Contents library: `shared/contentReleases.ts` (`contentReleaseFrom`: `mod-`/`rp-`/`shader-` release + `content.json`
  consistent with the tag, each file with SHA-256; `groupContents`; `incompatibility`: Minecraft version, loader,
  Quilt accepts Fabric). `Catalog.contents` (github.ts, content.json read through the public URL and kept in the same
  cache as modpack.json). `core/extras.ts`: `installExtra` (profile with a marker only, file downloaded as `.part` then
  checked, previous version removed, refusal if a file of the same name does not come from the Library),
  `removeExtra`, `carryOverExtras` (called by installer.ts after `applyModStates`: the mods folder is replaced at
  update). `extras` marker. `extras:*` IPC (`main/extrasIpc.ts`: version and file read again from the catalogue,
  profile in the Instances folder). Interface `components/ContentLibrary.tsx`.
- `src/core/maintenance/` — automatic updates (pure Node). `pipeline.ts`: `maintainPack` (saved source profile only,
  not a guessed link; `checkUpdates` with `pinned` → `applyUpdatesToTrial` → `checkProfile` → reference
  (`currentTests` of the source profile, otherwise `testPlayers` on it) → `testPlayers` on the trial (`testServer` if
  `unavailable`) → new errors in the logs (`newIssues`, errors only) and impossible part in `warnings`, which hold back
  `autoPublish` → `ready`, or if `autoPublish`, `createVersion`: `promoteTrial`, `zipInstance`, notes (`notes.ts`),
  `publishPack` (GitHub, this modpack only, without deletion) then `publishToCurseForge`); a failure is a result
  (`failed`), never an exception. `runMaintenance` (`folders`, `due`, otherwise all except `never`), `finishPending` /
  `discardPending` (pending trial), `maintenanceStatus`, `summarize`. A run holds `maintenance.lock`
  (`maintenanceLock`, distinct from `operation.lock` that each step takes). `state.ts`: `maintenance.json` next to the
  settings (`checkedAt` and last run per modpack id; a `skipped` does not replace a pending `ready` / `failed` trial).
  Calendar in `shared/updateSchedule.ts` (shared with the window): `plannedRuns` (rule `repeat` / `every` /
  `weekdays` / `monthDay` / `time` / `start` / `end` minus `skipped`, plus `added`; local time; “every N” counted from
  `start`, otherwise from Monday 2024-01-01), `pendingRun` / `isDue` (last planned run between `checkedAt` and now +
  5 min; never run: the last day only; at most 400 days), `nextRun`, `taskTimes`, `describeUpdates`,
  `normalizeSchedule`, `legacySchedule` (`weekly`, `biweekly`, `monthly` from before 2.7: Monday, every other Monday,
  the 1st, at 04:00); its texts (`formatRunTime`, `monthDayName`, `weekdayNames`) follow the language.
  `runMaintenance` `due` reads the list again after each modpack (run planned during the run: the task, `IgnoreNew`,
  does not start again). `scheduledTask.ts`: Windows task `Modding Manager - mises a jour des modpacks` (root, user
  account, `Interactive`, `Limited`, one daily trigger per time of `taskTimes` (48 at most, none possible),
  `WakeToRun`, `StartWhenAvailable`; PowerShell through stdin in UTF-8, without administrator rights: checked on
  2026-10-11); `foreign` if it launches another installation. `syncMaintenanceTask` registers it again if its times
  differ from the calendars: at each `maintenance:status`, after `maintenance:configure` and `maintenance configure`,
  and at the end of a scheduled run. `claude.ts`: request to Claude for a failure, in the app's language, and
  read-only MCP tools allowed (`ANALYSIS_TOOLS`). `pack.json` `updates` (`PackUpdates`: `frequency` (`scheduled`,
  `manual`: `added` runs only, `never`), `schedule`, `channel`, `pinned`, `autoPublish`), written only if it differs
  from `DEFAULT_PACK_UPDATES` (`manual`); `updatePackUpdates` removes exceptions past for more than 90 days
  (`pruneSchedule`). Commands `maintenance *` (`commands/maintenance.ts`), context `maintenanceLock` and `launcher`
  (mpm of the installed app: `<exe> --maintenance`).
- `src/core/commands/` — command registry (`registry.ts`:
  `command({ name, summary, description, params: zod, kind: read | write | destructive, run, print })`, `COMMANDS` in
  `index.ts`). Name “packs list” = MCP tool `packs_list`. Summaries and descriptions are English literals; their
  French goes under `cmd.<tool>.summary`, `cmd.<tool>.description` and `cmd.<tool>.p.<param>` in `fr.json`.
  `context.ts` (`createCommandRuntime`) builds the service outside the window: publishes directly as publisher,
  Recycle Bin through PowerShell, `holder` “the command line” or “Claude (MCP)”. A modpack is designated by folder,
  id or name (`findPack`). `publish apply` requires the hash of `publish plan`. Every command must appear in
  `docs/commands.md` (test).
- `src/cli/` — `mpm` (`index.ts`): options derived from the zod schema (`args.ts`, through `z.toJSONSchema`:
  `--kebab`, `--no-x`, repeated option for a list, mandatory ones also positionally), confirmation of `destructive`
  commands (except `--yes`), progress on stderr, `--json` on stdout. `mpm organize` / `mpm publish` (aliases
  `ranger` / `publier`): preview, confirmation, operation. Messages in the app's language, otherwise the system's
  (`LANG`). Compiled into `out/main/cli.js` (second entry of `electron.vite.config.ts`); the installed app has
  `mpm.cmd` (`build/mpm.cmd`, `extraFiles`) which runs the executable with `ELECTRON_RUN_AS_NODE=1`. `MM_GITHUB_API`
  ignored when cli.js is in `app.asar`.
- `src/mcp/` — `server.ts`: each command becomes a tool (`registerTool`, zod schema, annotations `readOnlyHint` /
  `destructiveHint`, progress through `notifications/progress`); `instructions.ts`: the method given to Claude (status
  first, plan shown before publishing, deletions confirmed, answer in the app's language). Nothing but the protocol on
  stdout.
- `test/` — `node:test` + tsx: `studio.test.ts` (end to end on a temporary folder), `commands.test.ts` (options,
  scenario through the registry, MCP server driven by the SDK client), `operations.test.ts` (lock, journal,
  architecture), `exclusions.test.ts`, `i18n.test.ts` (same keys and variables in both dictionaries, keys used exist,
  installer texts). `support/fakeGitHub.ts` (in-memory fake GitHub), `support/fixtures.ts`; `helpers/french.ts` runs
  the engine tests in French.
- `src/preload/index.ts` — a single preload: `window.api` (`RendererApi`) and `window.studio` (`StudioApi`,
  `src/shared/studio.ts`).
- `src/renderer/` — React 19 + Tailwind v4 + zustand, a single page (`index.html`). `store.ts`: app state, including
  `view` (`library` / `studio`, which follows the role: `applyRoleResult`). `src/studio/`: Studio view (`StudioView`)
  and its store (`useStudio`, notifications and settings delegated to the app). Shared “Usage” section
  `components/Usage.tsx` (first launch and settings), preceded on first launch by `LanguageSetup`.
  Language: `lib/i18n.ts` re-exports `t` and `language`; `useLanguage` (in `App`) re-renders everything when the
  language changes, and `applyLanguage` follows the `language` setting of the store.
  Appearance (`src/shared/appearance.ts`, `appearance` setting: style, interface size, custom styles): a style =
  background, text, accent and look (corners, heading font, animations, blur); `colorVariables` derives from them in
  OKLab all the `--color-ink-*` / `--color-grass-*` variables (the “Grass” style keeps the exact values of
  `styles.css`). `lib/appearance.ts` sets them on the root (`data-tone` light / dark, `data-motion`) or on a preview.
  **Match Windows** (`theme: 'system'`, default of a new installation): `activeTheme(appearance, systemDark)` takes
  `lightTheme` or `darkTheme`; the window follows `prefers-color-scheme` (`useSystemDark`), the main process
  `nativeTheme` for the window background.
  Veils and rules use `tint` (`bg-tint/[0.06]`, not `white/`): the text colour, which darkens a light style. No
  hard-coded colour in the renderer: a theme variable or `color-mix`. Size = page zoom (`applyInterfaceScale`,
  minimum window size multiplied accordingly), `Ctrl` + `+` / `-` / `0`. `components/Appearance.tsx`: settings section
  and style editor.
  `components/UpdateBar.tsx`: app update offer, under the title bar and outside `<main>`, hence visible in every view
  (“Later” folds it into a reminder in `TitleBar`). The catalogue is read again by `backgroundUpdate.ts`
  (`catalog:changed` event); `DetailsPanel` is positioned in the content area (`absolute`), not on the window, to open
  under this bar.
  Versions present in CurseForge: `store.present` (library, recomputed when the catalogue, the installations or the
  profiles change) and `PackCard` (studio, on the zips of the folder) call `findPresentVersions`. `PackBadges` shows
  “Version on CurseForge: vN”, `CurseForgeNote` the studio's sentence.
  `components/ReportDialog.tsx`: “Report a problem” form (button in `TitleBar` and in Settings → About), mounted again
  at each opening.
  `studio/Profiles.tsx`: profile tree (`ProfilesSidebar`, folded folders kept in `localStorage`), `ProfileDetail`
  (state and action: create the modpack, create the next version, link, confirm a guessed link) and
  `UnlinkedPackDetail`; `useStudio.selection` (`all` / `profile` / `pack`), `useStudio.library` read again with the
  preview. `StudioView`: two columns, each with its own scrolling. `studio/publications.ts`: background publications
  (GitHub, CurseForge, Modrinth, Hangar) and deletions confirmed in `DeleteDialog` (`runDeletion`,
  `kind: 'delete'`; `isGitHubPublication` keeps them out of GitHub tracking): the window closes on clicking
  “Publish” or on the confirmation, `PublicationsTray` (above the notifications, in every view) follows the upload,
  `PublishFollowDialog` shows its detail for GitHub; the result arrives as a notification (failure: `sticky`).
  Closing the window during a studio operation asks for confirmation (`windowStudioTask`, `index.ts`).
  `studio/ProfileUpdates.tsx`: updates of the profile's mods (search, choice; an update that cannot be downloaded
  cannot be ticked) and current trial (restart CurseForge, keep, discard); channels `studio:checkUpdates`,
  `studio:applyUpdates` (+ `studio:update-progress`), `studio:promoteTrial`, `studio:discardTrial`.
  `FromProfileDialog` (PackDialogs); `ImportDialog` accepts an already chosen profile.
  `studio/PackSettingsDialog.tsx`: a modpack's “Version settings” (tabs Excluded files: tree of the most recent zip
  to tick; Disabled mods; Players' configurations), and `StripDialog` (“Remove from zip”). The **Settings** button and
  the `SettingsSummary` pills of `PackCard` open it. `studio/fileTree.ts`: tree of a zip, shared with
  `ContentsDialog` (“Excluded” and “Disabled for players” labels). `components/Toggle.tsx`: shared switch.
  `src/docs/`: the built-in help (Help button of `TitleBar`, `F1`). `content.ts` embeds `docs/*.md`, `docs/fr/*.md`,
  `CHANGELOG.md` and `CHANGELOG.fr.md` at build time (`import.meta.glob` / `?raw`, outside the renderer root);
  `docsContent()` gives those of the current language, whose summary (`README.md`) sets the pages, their groups and
  their order; a page's slug is its file name, the same in both languages. `DocsCenter` covers the content area
  (`z-[45]`, under dialog windows, above `DetailsPanel`): navigation, search (`search.ts`, one index per language,
  accents ignored), “On this page”, back (`Alt + ←`). `DocMarkdown`: anchors like GitHub (`headingSlug`), links
  between pages, `> [!NOTE]` callouts, French non-breaking spaces. `ChangelogPage`: history of the language
  (“Unreleased” only in dev), available update at the top (release notes in the app's language), “Your version”,
  “New”. Store `useDocs` / `showDocs`; `docAnchor(en, fr)` gives the anchor of the current language. The help's `F1`
  and `Esc` ignore a window opened on top: every dialog window carries `aria-modal="true"` (`Modal`,
  `SettingsDialog`).
- `src/shared/` — config (`APP_REPO`…), types, repositories (`repo.ts`), release parsing.
  `i18n.ts`: `t(key, vars, lang)` (plural with `.one` / `.other`, fallback to English), `language()`, `locale()`
  (`en-GB` or `fr-FR` for dates and numbers), `setLanguage()`, `formatList()`, `translateFromEnglish()`; a text
  computed when a module loads must be lazy (getter or function), otherwise it stays in the first language.
  `content.ts`: content types (modpack, mod, resource pack, shader, plugin) and, for each, tag prefix (`pack-`,
  `mod-`, `rp-`, `shader-`, `plugin-`), manifest (`modpack.json` or `content.json`) and numbering (`vN` or number
  declared by the file). Never `pack-` or `modpack.json` outside a modpack: installed apps (≤ 1.9.3) take any release
  carrying either for a modpack. `computePlan` only handles `pack-`.
- `build/icon.png` — the logo (RGBA PNG 1024 × 1024), the only source: `Logo` (renderer) imports it, electron-builder
  takes from it the icon of the executable and the installer, `shortcut.ts` the shortcut's in development, `tray.ts`
  the notification area's, `scripts/generate-installer-images.ts` the images of the installer windows (PNG reading:
  `scripts/png.ts`, without dependency, 8-bit RGB or RGBA). Changing the logo = replacing this file.
  `presence.ts`: `findPresentVersions` — a profile installed by the app is recognised by its marker, the others by
  their mods fingerprint (on a tie between versions of the same modpack, the most recent).
  `report.ts`: report types, validation and issue body (`reportBody`).
  `exclusions.ts`: files excluded from versions (paths from the instance root, a folder excludes its contents,
  wildcards `*`, `?` and `**/`, case ignored); `DEFAULT_EXCLUSIONS`, data specific to the publisher's game.
  `studio.ts`: Studio types, and `matchesDisabledMod` (same rule for the Studio and the window).
  `docs.ts`: summary, titles and anchors computed like GitHub, links (`resolveRepoPath`, paths from the root).
  `changelog.ts`: reading and checking the history (Keep a Changelog, languages `CHANGELOG_EN` and `CHANGELOG_FR`,
  agreement of both files through `compareChangelogs`), notes of a version, reading the notes of a GitHub release
  (`parseReleaseNotes(body, language)`: the `## English` or `## Français` part, otherwise from the start, up to the
  next `---`; `RELEASE_NOTES_HEADINGS`).
- `src/locales/` — `en.json` and `fr.json`: the dictionaries, keys sorted, the same in both files.
- `README.md` (English, shown by default on GitHub) and its translations `README.<language>.md` (`README.fr.md`),
  each with the language buttons at the top: a change is carried over to all of them. Links and anchors checked by
  `docs:check` (HTML is allowed there).
- `docs/` and `docs/fr/` — the documentation (Markdown read on GitHub and in the app), in English and in French, same
  file names. **Impersonal tone**, like the READMEs; only the interface's labels and messages are quoted as they are.
  A page = a `# Title` then an introductory paragraph; relative links `page.md#anchor`; no HTML (not shown: angle
  brackets between backticks); line break with `\` at the end of the line. Every page must appear in the summary of
  its language (`README.md`), and both summaries list the same pages.
- `CHANGELOG.md` and `CHANGELOG.fr.md` — the app's version history, in English and in French, saying the same thing:
  `## [Unreleased]` / `## [Non publié]` at the top, then `## [x.y.z] - YYYY-MM-DD`, `###` headings, comparison links
  at the end of the file. A comment `<!-- 1a2b3c4 -->` cites a commit. Every `feat`, `fix` or `perf` commit adds its
  entry to both.
- `scripts/changelog.ts` and `scripts/docs.ts` — history tracking and documentation checking.
- `relay/` — Netlify service independent of the application (no dependency, functions in `netlify/functions`, shared
  code in `src/`, erasable TypeScript syntax: it also runs as is with `node`); its pages and emails stay in French.
  `/github` receives the repository's webhook: email to the owner for each issue, then, when a fix session pushes a
  `…/issue-<N>` branch, approval email (summary = message of the last commit). `/action` is the page of the emails'
  buttons (links signed by `LINK_SECRET`, GET = confirmation, POST = action): start a session (`ROUTINE_FIRE_URL`,
  the issue text goes with the request), put the proposal on the main branch at the commit summarised in the email,
  or send it back for fixing. `/etat`: status page for the owner (signed link). The merge (`src/merge.mts`) is written
  by the relay itself, as a commit that takes the identity of the previous commit of the main branch: **neither pull
  request nor merge by GitHub**, whose commits (including the test commit of each open pull request) carry the
  account's address, hence the owner's personal address as long as it is not hidden in their GitHub settings.
  Each email carries the original message of the issue and an assessment of its risk, made by a Claude Code session
  on the owner's subscription (not the API, paid separately): separate routine (`routine-evaluation.md`,
  `EVAL_ROUTINE_FIRE_URL` / `EVAL_ROUTINE_TOKEN`), which pushes an empty commit on `evaluation/issue-<N>` whose message
  carries the assessment in JSON (`src/risk.mts`); this push sends the issue's email (`issueOfBranch` ignores these
  branches). `EVAL_DAILY_MAX` (3) issues assessed directly per 24 h, the others through the email's button (`evaluer`
  action); `relance.mts` (scheduled) sends the email without assessment after 20 min (`evaluation-en-cours` label). A
  proposal that touches a sensitive file (`src/sensitive.mts`: CI, build, scripts, dependencies, relay, Claude's
  instructions) cannot be approved from the email (`mergeBlocker` in `action.mts`, checked again on GitHub at the
  click). See `relay/README.md` for the variables and deployment.
- `.github/workflows/ci.yml` — on every push (all branches) and pull request, on Ubuntu with the Node of
  `.node-version`: `npm ci`, `npm run check` (Prettier, ESLint, types, documentation) then `npm test`. A test that
  depends on Windows (DPAPI through `powershell.exe`, paths) is skipped outside Windows (`skip`) or compares with
  `path.sep`. A second job, `ui`, builds the interface and runs `npm run test:ui` under `xvfb-run`.
- `.github/workflows/release-app.yml` — two jobs: `build` (`contents: read`, `actions: read` for SignPath) then
  `publish` (the only one with `contents: write`, does not run the repository's code); actions pinned by commit,
  version in a comment. Build of the installer and release on an `app-vX.Y.Z` tag (installer + `.blockmap`, recomputed
  after signing by `scripts/blockmap.ts` with electron-builder's code), whose text comes from `CHANGELOG.md`, followed
  by the French of `CHANGELOG.fr.md` (`changelog.ts --notes`, the CI stops if the version is missing from either).
  Signing by SignPath Foundation (free, open source, MIT licence) if the `SIGNPATH_API_TOKEN` secret exists
  (application refused on 2026-10-20 for lack of public visibility of the project, to be renewed later; unsigned
  installer until then): upload of the installer (artifact), manual approval on signpath.io, check with
  `Get-AuthenticodeSignature`, then publishing. Variables `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG`,
  `SIGNPATH_SIGNING_POLICY_SLUG`; artifact configuration in `.github/signpath/`. Only the installer is signed
  (publisher shown: SignPath Foundation). The “Code signing policy” section of the README is required by SignPath:
  keep it up to date.
- `build/installer.nsh` — “assisted” installer (`oneClick: false`: the “one-click” one shows the SpiderBanner, which
  cannot be styled) that behaves like a one-click installer: for the current user only (`customInstallMode`), without
  a finish page, the app opened at the end by `customInstall` (with `--updated` after an update requested by the app).
  Each window is redrawn in the app's colours: Modern UI decoration hidden, `STATIC` texts placed by hand, buttons =
  clickable nsDialogs texts (hover detected by a timer), flat progress bar, dark title bar (DWM), everything scaled to
  the DPI. Texts in English or French according to the Windows language (`installerLanguages`, `LangString` 1033 /
  1036, used as `$(mm…)`). Logo: `build/installer/logo-<n>.bmp`, generated by `scripts/generate-installer-images.ts`.
  Windows: progress “Installing”, “Updating” (blue, `Version a → b`, window title “Updating …”), “Reinstalling”,
  “Going back to an earlier version” (orange); “already installed” and “application running” pages; uninstaller:
  confirmation (Enter does not uninstall) then progress that closes by itself (its own `UninstPage instfiles`).
  `customInit` checks at launch whether the app is already installed and intact (`DisplayVersion` in the registry +
  executable present): same version → page Open / Reinstall / Cancel; newer installed version → page Open vX /
  Install vY / Cancel; older → update without a question. No page with `/S` or `--updated`, which `appUpdate.ts`
  passes to the installer during an update requested by the app. `mmPackageDir` keeps a new installation in
  `Programs\<package name>` (in assisted mode, electron-builder would take the product name).
  App running: `customCheckAppRunning` replaces electron-builder's “… is in use” box and its PowerShell calls.
  `mmAppProcesses` finds the processes started from `$INSTDIR` (Toolhelp + `QueryFullProcessImageNameW`); normal
  closing (`taskkill` without `/F`), forced after 3 s, after agreement on the “application running” page (installer)
  or the confirmation (uninstaller). With `--updated`, the app has 3 s to close by itself.
  The installer does not create a desktop shortcut (the app offers it on first launch, `shortcutPrompted` setting);
  uninstalling removes the desktop one, except during an update (`isUpdated`: the old uninstaller always receives
  `--updated` during a reinstallation). `customInstall` asks Explorer for its icons again (`SHChangeNotify`): the old
  uninstaller did it while the executable was missing, and electron-builder only does it again when it creates the
  desktop shortcut itself. `shortcut.ts` also does it after creating a shortcut.

### Publishing conventions

- Configurable modpack repository (`settings.repo`, default `APP_REPO`); app updates (`app-v*`) always come from
  `APP_REPO`. The studio refuses to publish if the role is not `publisher` (except scripts, which publish directly).
  After publishing, the library is reloaded to show the new versions at once.
- The studio's working folder is the reference: a `pack-*` release without a local zip is deleted (with its tag). The
  studio's deletions (`deleteVersion`, `deletePack`, `deleteReleases` in `service.ts`) follow the same rule: GitHub
  checked first, then zip or folder to the Recycle Bin (`trashItem`, window only), then only the `delete` steps of the
  matching plan are applied (`applyPlan`). Only exception: a modpack or a version in error is never touched on GitHub.
- Organised zip: `<Folder>-v<N>.zip` (N an integer). `pack.json` keeps the `id` (fixed), the name, the description,
  the notes per version and `lastVersion`: a number is never reused; `profile` (`guid`, `name`): the source
  CurseForge profile, written only if it is known. It also keeps the version settings: exclusions apply to zips
  created afterwards from CurseForge (or cleaned with “Remove from zip”), never to an already published zip; disabled
  mods and `keepPlayerConfigs` go through the `modpack.json` of all versions.
- Modpack release: tag `pack-<id>-v<N>`, title `<name> v<N>`, files `<id>-<N>.zip` (contents of the instance folder,
  `minecraftinstance.json` at the root), `modpack.json` (`ModpackManifest` schema, `author` = owner of the repository,
  with `coverSha256`, `modsSignature`, and if needed `disabledMods` and `keepPlayerConfigs`), optional
  `cover.(png|jpg|jpeg|webp)`. Always `make_latest: false` (the “latest” stays the app's installer). A field added to
  `MANIFEST_FIELDS` makes the next publishing send the `modpack.json` of existing releases again (without the zip):
  that is how they received `modsSignature`. An optional field must only be written if it serves, otherwise all the
  releases are sent again.
- The published zip is the publisher's: a mod disabled for players stays active in it (the player receives it
  disabled through their installer). The mods fingerprint of the zip therefore stays the one of the publisher's
  profile, which is recognised.
- App release: tag `app-v<version>` = version in `package.json`, with the `.exe` installer. Prepare the version with
  `npm run changelog -- --version <version>`; the release text (English notes, `---`, instructions, `---`, then
  `## Français` with the same in French) is read again by installed apps to present the update.
- Each installed instance contains `.modding-manager.json` (id, version, `managedEntries`, and since 1.0.5
  `configFiles` and `disabledByDefault`, which `listInstalled` does not pass to the window): it is the source of truth
  for knowing what is installed, and the only one that allows an in-place update. A profile without a marker that is
  recognised by its mods (publisher's original profile, zip imported by hand) is only reported: the app never writes
  in it, “Install” creates a separate profile.

### Verified CurseForge facts

- CurseForge writes the path of the `Instances` folder in its logs
  (`%LOCALAPPDATA%\Overwolf\Log\Apps\CurseForge\CurseClient\*.json`, “Setting file watcher on instance directory”).
- CurseForge only reads all its profiles again when it starts (observed on the Overwolf version): while open, it does
  not see an instance moved in one block into `Instances`, and an update by swapping folders makes it disappear
  (“404” in its interface); restarting it fixes both. Despite its file watcher, it is unknown which events it reacts
  to: the installer places `minecraftinstance.json` last then rewrites it (no proven effect), and the window offers to
  restart it.
- Under Overwolf, the CurseForge application runs in
  `%LOCALAPPDATA%\Overwolf\ProcessCache\<version>\<uid>\CurseForge.exe` (according to process listings published
  online, not yet observed on a PC).
- Launching CurseForge while it already runs simply brings its window to the front.
- CurseForge's Overwolf UID: `cchhcaiapeikjbdbpfplgmpobbcdkdaphclbmkbj`.
- Profile folders (Overwolf version, observed): `%LOCALAPPDATA%\Overwolf\Curse\GameInstances\groups.json`, array
  `{ id, gameId: 432, name, createdAt, updatedAt }`, a single level; a profile is placed in it by the `groupId` of its
  `minecraftinstance.json` (missing: no folder). `MinecraftGameInstance.json`, next to it (26 MB), is CurseForge's
  index: never write in it. Each profile has a stable `guid`; `projectID` ≠ 0 = installation of a CurseForge modpack.
  Standalone application: location of `groups.json` assumed (`%APPDATA%\CurseForge\GameInstances`).
- `installedAddons` entry (observed): `addonID`, `name`, `categoryClassID` (6 mod, 12 texture pack, 6552 shader;
  `categorySection.path`: folder, e.g. `shaderpacks`), `modFolderPath`, `fileNameOnDisk`, `filePaths`, `isEnabled`,
  `installedFile` (almost the API's `File`: `id`, `fileName`, `fileDate`, `fileLength`, `releaseType`,
  `downloadUrl`, `dependencies`, `packageFingerprint`; but `gameVersion` instead of `gameVersions` and `hashes`
  `{ type, value }` instead of `{ algo, value }`), and `latestFile` (latest file known to CurseForge, same format).
  Writing an entry oneself (phase 4, applying an update) must follow this format: to be checked on a copy.
- Identity of a profile (observed): its `guid` is in `minecraftinstance.json`, in the `gameInstanceID` of each entry
  of `installedAddons`, and in the hidden file `.curseclient` (the guid alone, 36 characters); each entry also has its
  `instanceID`. The zips published up to 1.3.0 contain the publisher's `.curseclient`. `instanceIdentity.ts`
  (`applyInstanceGuid`, `writeCurseClientFile`: a hidden file cannot be opened with `w` on Windows, rewritten with
  `r+`) is used by the installer and the trial copy; `.curseclient` is in `DEFAULT_EXCLUSIONS`. An open CurseForge
  does not see a created or copied profile (neither its index `MinecraftGameInstance.json` nor the profile's file
  change).
- Entries written by the application (test of 2026-10-11 on a copy of `Test-mod-LMA`, Fabric API replaced by an
  earlier version): after a restart, CurseForge shows the profile, the written version, and offers the update; it
  rewrites `minecraftinstance.json` keeping our values (`installedFile`, `isFuzzyMatch: false`) and keeps the copy
  apart from the original in its index.
- The owner's publications on CurseForge (observed on 2026-10-11, account `WolfGang_PRoxa`, id 112688113,
  9 modpacks): file `<profile name>.zip` (CurseForge export), displayed name `<name>_V<N>.zip` (V0, V1…), notes, a
  hand-made server pack attached to almost every version (`<name> (Server Pack)_V<N>.zip`, `parentProjectFileId`).
  The attached export contains few files (texture packs, shader settings `.txt`, `profileImage/`), never `config`.
  Read API: empty `downloadUrl` for these files; the file server serves them at
  `https://edge.forgecdn.net/files/<id / 1000>/<id % 1000>/<name>`.
- Server test (observed on 2026-10-11): Fabric 26.3, 3 mods, 14 s including download; Forge 1.20.1, 55 mods, 79 s of
  which 19 s installing Forge. Forge starts even with two mods with the same identifier (it keeps one): a duplicate is
  a warning, not an error. CurseForge keeps Mojang's Java in `Install/java/` (gamma 17, delta 21, epsilon 25…).
- Disabled mod (observed on the owner's PC profiles): file `x.jar.disabled` in `mods`; in `installedAddons`, the mod's
  entry has `isEnabled: false`, and its `fileNameOnDisk` and `filePaths` get `.disabled`; `installedFile.fileName` and
  `installedFile.fileNameOnDisk` keep the original name. A mod's CurseForge project is `addonID`. A profile can
  contain a `.jar.disabled` whose entry still says `isEnabled: true` (seen on one profile): `readModStates` trusts the
  file name.

### Known pitfalls

- **Identity change in 2.0.0** (before: “Modpack Manager” from 1.9.0 to 1.9.x, and “Modpack Downloader” up to 1.8,
  under the displayed name “Modpack Manager”): `appId` and `APP_USER_MODEL_ID` `com.wolfgangproxa.moddingmanager`
  (before `…modpackmanager`, then `…modpackdownloader`), package and installation folder
  `Programs\minecraft-modding-manager`, executable `Modding Manager.exe`, `userData` `%APPDATA%\Modding Manager`
  (set in `index.ts`), local data `%LOCALAPPDATA%\Modding Manager` (tests), marker `.modding-manager.json`, temporary
  folders `modding-manager` (`APP_TEMP_DIR`), scheduled task `Modding Manager - mises a jour des modpacks`, MCP server
  `modding-manager`, repository `minecraft-modding-manager` (GitHub redirects the old addresses, which apps from
  before 2.0.0 read). The previous identities are described in `src/shared/previousIdentity.ts`
  (`PREVIOUS_IDENTITIES`, most recent first, and `PREVIOUS_PRODUCT`: what they shared) and carried over once: the
  installer finds the old app (`mmFindPrevious`: “Installed apps” entry of the same publisher whose name starts with
  `MM_PREVIOUS_PRODUCT_NAME`, other key), closes it and uninstalls it in place with `--updated`
  (`mmUninstallPrevious`) before placing its files; at launch, `migrateDataDir` and `migrateLocalDataDir` (core) move
  the data folders (also for the commands), `readInstanceMarker` renames a profile's marker when reading it,
  `currentRepoName` replaces the old repository name in the settings, and `migratePreviousInstallation` (main, once:
  `previous-identity-2.done`, not `previous-identity.done` which came from 1.9.0 with the data folder) redirects
  shortcuts (the desktop one takes the new name), pins, scheduled task (replaced by the one with the new name) and the
  Claude Code connection (`reconnectPrevious`: the old MCP server is removed). Moves and renames only from the
  installed app (`enablePreviousIdentityMigration(app.isPackaged)`, or `app.asar` for the commands): in development,
  the installed app, maybe still an old one, uses the same files, and the old name is only read. An identity is
  removed from the list when nobody has it any more. Never test these migrations with the real names: build under a
  test identity with `PREVIOUS_IDENTITIES`, `PREVIOUS_PRODUCT` and `APP_NAME` changed for the build (otherwise the
  real data folder and the real shortcuts would be moved). The seed of the test worlds stays `modpack-manager`, so
  that tests stay comparable.
- A notification from unpackaged Electron (`--maintenance` run started from the repository) creates in the Start menu
  `Electron.lnk` pointing to `node_modules\electron\dist\electron.exe`, with the app's Windows identifier (observed on
  2026-10-11): Windows then took Electron's icon for the installed app in the taskbar. Hence `WINDOWS_APP_ID`
  (`shortcut.ts`): `APP_USER_MODEL_ID` once packaged, followed by `.dev` in development. After such a test, move
  `Electron.lnk` to the Recycle Bin.
- Content security policy (CSP): the one in `src/renderer/index.html` is the compiled app's (`script-src 'self'`,
  `connect-src 'self'`, images `https:`, `data:`, `studio-media:`); the `devContentSecurityPolicy` plugin
  (`electron.vite.config.ts`) relaxes it for the development server only. In `out/`, an image from a fake `http://`
  server is therefore not shown.
- The VS Code extension sets `ELECTRON_RUN_AS_NODE=1`: Electron then starts as Node and crashes (`app` undefined).
  Remove this variable to launch the app from a tool.
- npm 11 only runs the install scripts listed in `allowScripts` (package.json). Electron downloads its binary on first
  launch.
- TypeScript is pinned to 6.x (7 is the native compiler, not validated here yet). archiver 8 is ESM (named exports
  `ZipArchive`). lucide-react v1 no longer has brand icons. Tailwind v4: `px-0!`, `bg-linear-to-r`.
- Testing without CurseForge: `test/support/fakeCurseForge.ts` (key `cle-de-test`, token `jeton-de-test`) and
  `setCurseForgeApiOverride` / `MM_CURSEFORGE_API`.
- Testing without GitHub: `test/support/fakeGitHub.ts` (in-memory releases: anonymous reading, writing with a token,
  `upload_url` and asset download by redirection to itself) and `MM_GITHUB_API=http://127.0.0.1:<port>/repos/o/r`
  (`setGitHubApiOverride` in a test; `GITHUB_TOKEN=x` for the studio and the commands). The override is ignored in the
  packaged app and by the cli.js of `app.asar`.
- Electron binary missing (install script blocked by npm 11): `node -e "require('electron')"` downloads it.
- Driving the app in tests: Playwright `_electron` (installed outside the repository). `--user-data-dir=<folder>`
  isolates its data (settings, token, cache) and its instance lock; `APPDATA=<folder>` isolates what the scripts read.
  Use a test `Instances` folder so as not to touch the real CurseForge.
- In Git Bash, `python3` is the Microsoft Store shortcut: use `python`.
- Lucide v1: no GitHub icon (brands removed); `Avatar` loads `https://github.com/<account>.png`.
- Testing a shortcut without touching the real desktop:
  `app.evaluate(({ app }, d) => app.setPath('desktop', d), folder)` through Playwright.
- `Cover`: the replacement visual must not combine `relative` and the positioning passed in `className`
  (`absolute inset-0`), otherwise it does not fill its frame. An image far from 16:9 (ratio outside 1.6–2) is reduced
  (`object-contain`) on a blurred background taken from itself, aligned right in the hero (`align="right"`).
- Testing the installer without touching the real installation: build it under another identity
  (`npx electron-builder --win --publish never -c.appId=com.wolfgangproxa.mmtest -c.productName="MM Test"`
  `-c.extraMetadata.name=mm-test -c.extraMetadata.productName="MM Test" -c.nsis.shortcutName="MM Test"`
  `-c.directories.output=<folder>`, plus `-c.extraMetadata.version=1.0.1` for another version): another installation
  folder (`Programs\mm-test`), other registry keys. The `userData` comes from `APP_NAME`, not from the product name:
  so as not to touch the real `%APPDATA%\Modding Manager`, change `APP_NAME` for the build (“MM Test”, which also
  names the startup value of the Run key, and `-c.executableName` so as not to target the real shortcuts), then delete
  its folder. Then uninstall with `"Uninstall <executable>.exe" /currentuser /S`. From PowerShell, put each `-c.…`
  argument entirely in quotes (`"-c.productName=MM Test"`), otherwise it is cut at the first dot. The pages' buttons
  (nsDialogs texts) are clicked by sending `WM_COMMAND` (`STN_CLICKED`, identifier of the text) to their dialog;
  screenshots are taken with `PrintWindow`. The uninstaller copies itself to `%TEMP%` and restarts from there: follow
  its windows by their title. The installer's language follows Windows': to see the other one, change the display
  language of Windows.
- NSIS (assisted installer): a `Quit` run from an nsDialogs click (`NSD_OnClick`) has no effect; the click posts
  “Next” (`MM_NEXT`) and the page's leave function acts. electron-builder's “who to install for” page
  (`PAGE_INSTALL_MODE`, never shown) consumes the `MUI_PAGE_CUSTOMFUNCTION_*` defined before it (hence the
  uninstaller's own `UninstPage instfiles`) and recomputes `$INSTDIR` on entry (hence `mmPackageDir` redone by the
  next page). `SetCtlColors` only accepts hard-coded colours; the space before a `:` is written `${U+00A0}`
  (non-breaking), otherwise the `:` can wrap alone. PowerShell takes the typographic apostrophe `’` for a string
  delimiter.
- From Git Bash, a `/S` argument is converted into a path: run the silent installer from PowerShell.
- Window minimised at launch: launched by Explorer (startup entry, the installer's `ExecShellAsUser`,
  `Start-Process`), a window's first display follows the way it was launched (`STARTUPINFO`: normal) and ignores
  `minimize()`; hence the second `minimize()`. Playwright does not show it (it launches without `STARTUPINFO`): check
  with `Start-Process` and `IsIconic`.
- `app.getLoginItemSettings` (Electron 44) does not list a Run value written under a chosen name (`name`): empty
  `launchItems`, false `openAtLogin`. Hence reading with `reg query`.
- Fake installer to try the update: a 32-bit executable without a manifest whose name contains “Setup” is taken for an
  installer to elevate (Windows installer detection): `spawn … EACCES`. Give it an `asInvoker` manifest (the real NSIS
  installer has one). An app executable launched from a tool inherits `ELECTRON_RUN_AS_NODE` (no window): remove the
  variable.
- The installer is compiled with `-INPUTCHARSET UTF8`: the accented messages of `installer.nsh` are written in UTF-8.
  NSIS warnings make the build fail (unused variable or label…). Every text is a `LangString` in English (1033) and
  French (1036), checked by `test/i18n.test.ts`.
- Building the installer outside Windows: wine may crash (“free(): invalid pointer”); electron-builder only needs it
  to extract the uninstaller. A fake `wine` in front of the `PATH` that calls `UninstallerReader.exec` of
  `app-builder-lib/out/targets/nsis/nsisUtil` is enough, with `-c.win.signAndEditExecutable=false`.
- GitHub CLI keeps its token in the Windows keyring: an empty `GH_CONFIG_DIR` is not enough to simulate “no account”.
  To test without an account, remove `GitHub CLI` from the process's `PATH` (and `GITHUB_TOKEN`, `GH_TOKEN`).
- Netlify, free plan: an environment variable created with a chosen scope is refused without an error (the list
  stays empty). Marked “secret” from the interface, it works. Redeploy for it to be taken into account.
- Testing the relay offline: load its functions with `node` (`globalThis.Netlify = { env: { get } }`), and point
  `GITHUB_API_URL`, `RESEND_API_URL` and `ROUTINE_FIRE_URL` to a local fake server that models commits, trees and
  branches. Before a real test, `RemoteTrigger run` on the routine checks that its configuration is accepted (without
  a request, the session does nothing).
- Fix routine: its `environment_id` must be a real environment identifier (`env_…`), not `default`, otherwise it
  refuses to start (`session_config_rejected`).
- GitHub quota without a connection: 60 reads per hour per IP address, and 304 responses (ETag) count too. Automatic
  checks (up to every minute) go through the `releases.atom` feed (github.ts): never read the API directly there. The
  cloud container and the PC's VM do not reach github.com (proxy): feed not tried from a session.
- Release assets expose `digest` (`sha256:…`) even when read anonymously, and `state` (`uploaded` once the upload is
  finished).
- `child_process.spawn` reports some errors through the `error` event (missing file, access denied) and throws the
  others at once (invalid executable: `spawn UNKNOWN`): handle both.
- Testing the CurseForge restart outside Windows: `process.platform` forced to `win32` before importing
  `curseforge.ts` (with tsx), and fake `powershell.exe`, `taskkill` and `reg` at the front of the `PATH`;
  `LOCALAPPDATA` points to a folder where `Programs\CurseForge Windows\CurseForge.exe` is a script.
- react-markdown (micromark) encodes non-ASCII characters of links: `#d%C3%A9j%C3%A0`. `splitHref` decodes path and
  anchor. In a Playwright test, `innerText` applies `text-transform` (pills and titles in capitals).
- Testing the help or what's new: fake server with `app-v*` releases newer than `package.json`, whose text follows the
  CI format, and an older `lastRunVersion` in `settings.json` to simulate an update.
- Testing the app update end to end: two installers under the test identity (an old version, a recent one), the
  recent one served by the fake server as the `.exe` asset of an `app-v<version>` release. Since the packaged app
  ignores `MM_GITHUB_API`, build the old one with `setGitHubApiOverride(process.env.MM_GITHUB_API)` for the build (to
  be removed at once, never committed). Never click “Update” in a test app connected to the real GitHub: it would run
  the real installer, which replaces the real installation.
- Tests: `npm test` (`test/*.test.ts`, run by `npm run build`, hence by the CI). The engine (`src/core`) is tested on
  temporary folders (`test/support/fixtures.ts`: fake CurseForge instances); a test that reads the settings calls
  `useSettingsFile` on a temporary file. `installer.ts` (Electron) is tested in the app, with Playwright. The MCP
  server is tested through the SDK client (`StdioClientTransport`, `node --import tsx`).
- Testing `mpm.cmd` and the MCP server of the compiled app without installing it:
  `npx electron-builder --win --dir -c.directories.output=<folder>` then `<folder>\win-unpacked\mpm.cmd status`. Do
  not test “Connect” from the development app: it would write a development path into the user's Claude Code
  configuration (`claude mcp add --scope project` in a temporary folder to try, then delete the folder).
- Testing the version settings end to end: compiled app (`out/`), `--user-data-dir`, publisher settings with a test
  `instancesDir` (the publisher's source profile is also there), fake GitHub in write mode, `GITHUB_TOKEN=x`,
  isolated `APPDATA`; Studio (create, set up, publish) then Library (install, simulate the player's choices in the
  profile, update). Wait for an element of the dialog window, not for a text of the page: a profile's name also
  appears on the modpack's card.
- archiver: `append(stream)` immediately plugs the source into a PassThrough. To copy a zip entry by entry, add one
  entry at a time (wait for the `entry` event), otherwise all the streams of the source zip open together.
