# Développement

Cette page s’adresse à qui veut modifier l’application : prérequis, commandes, organisation du code, documentation,
suivi des changements, publication d’une nouvelle version, et une référence technique détaillée (architecture, faits
constatés sur CurseForge, pièges connus).

## Prérequis

- Windows 10 ou 11 ;
- [Node.js](https://nodejs.org/) 24 (avec npm 11) et [Git](https://git-scm.com/) ;
- de préférence CurseForge, pour essayer les installations.

```bash
git clone https://github.com/WolfGang-PRoxa/minecraft-modding-manager.git
cd minecraft-modding-manager
npm install
npm run dev
```

npm 11 n’exécute que les scripts d’installation autorisés dans `allowScripts` (`package.json`) : le binaire
d’Electron est donc téléchargé au premier lancement. S’il manque, `node -e "require('electron')"` le télécharge.

> [!WARNING]
> Le terminal intégré de VS Code définit `ELECTRON_RUN_AS_NODE=1` : Electron démarre alors comme Node et l’application
> plante au lancement. Retirer cette variable avant `npm run dev`.

## Commandes

| Commande                                       | Effet                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                  | L’application en développement, avec rechargement à chaud de l’interface.                                                                                                                                                                                                                                   |
| `npm run studio`                               | La même chose, ouverte sur le Studio (`--studio`).                                                                                                                                                                                                                                                          |
| `npm run format`                               | Formate tout le dépôt avec Prettier.                                                                                                                                                                                                                                                                        |
| `npm run lint`                                 | Analyse du code par ESLint.                                                                                                                                                                                                                                                                                 |
| `npm run check`                                | Tout ce que vérifie la CI hors tests : formatage (`prettier --check`), ESLint, types et documentation.                                                                                                                                                                                                      |
| `npm run typecheck`                            | Vérification des types : processus principal, scripts, interface et relais.                                                                                                                                                                                                                                 |
| `npm run docs:check`                           | Vérification de la documentation et de l’historique des versions (voir plus bas).                                                                                                                                                                                                                           |
| `npm test`                                     | Les tests (`test/*.test.ts`, avec `node:test` et tsx) : moteur, commandes, serveur MCP, sur des dossiers temporaires et un faux GitHub.                                                                                                                                                                     |
| `npm run test:ui`                              | Les tests de l’interface (`test-ui/*.test.ts`), dans la vraie fenêtre avec Electron et un faux GitHub : mise en page adaptative de 960 à 2560 px (`npm run test:layout`), thème « Selon Windows », raccourcis, journal d’erreurs. Il faut `npx electron-vite build` ; sous Linux sans écran, `xvfb-run -a`. |
| `npm run build`                                | Types, documentation, tests, puis compilation dans `out/`.                                                                                                                                                                                                                                                  |
| `npm run build:win`                            | L’installeur Windows, dans `dist/` : compilation, images des fenêtres de l’installeur, puis electron-builder.                                                                                                                                                                                               |
| `npm run changelog`                            | État de l’historique des versions (voir [Suivi des changements](#suivi-des-changements)).                                                                                                                                                                                                                   |
| `npm run mpm -- <commande>`                    | Les commandes du moteur (voir [Claude Code et commandes](commands.md)) ; sans argument, leur liste ; options communes `--json`, `--yes`, `--dir`, `--repo` ; `npm run mpm -- mcp` démarre le serveur MCP. `npm run modpacks:organize` et `npm run modpacks:publish` en sont des raccourcis.                 |
| `npx tsx scripts/generate-installer-images.ts` | Régénère les images des fenêtres de l’installeur (`build/installer/`), à partir du logo `build/icon.png`. `npm run build:win` le fait.                                                                                                                                                                      |

## Organisation du code

Une application [Electron](https://www.electronjs.org/) : un processus principal, une seule fenêtre, deux vues
(Bibliothèque et Studio). L’interface est en React 19, Tailwind CSS 4 et zustand, compilée par electron-vite.

| Dossier             | Contenu                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main`          | Processus principal (Electron) : fenêtre, lecture des releases (`github.ts`), installation (`installer.ts`), mise à jour de l’application (`appUpdate.ts`), signalements (`report.ts`), connexion à Claude Code (`claudeCode.ts`), canaux IPC.                                                                                                                                                                   |
| `src/core`          | Le moteur, en Node pur (sans Electron, vérifié par un test) : réglages, connexion GitHub, CurseForge, choix du joueur, et le Studio (`studio/` : dossier, analyse des zips, rangement, publication). Verrou et journal des opérations, partagés entre processus.                                                                                                                                                 |
| `src/core/commands` | Le registre des commandes : une commande = un nom, une description, des paramètres (zod) et une fonction. La ligne de commande et le serveur MCP en sont tirés.                                                                                                                                                                                                                                                  |
| `src/cli`           | `mpm`, la ligne de commande (`mpm.cmd` dans l’application installée), et `mpm mcp`.                                                                                                                                                                                                                                                                                                                              |
| `src/mcp`           | Le serveur MCP pour Claude Code, et les instructions qu’il donne à Claude.                                                                                                                                                                                                                                                                                                                                       |
| `src/preload`       | Le pont entre la fenêtre et le processus principal : `window.api` et `window.studio`.                                                                                                                                                                                                                                                                                                                            |
| `src/renderer`      | L’interface : `src/` (Bibliothèque, composants, état), `src/studio/` (vue Studio), `src/docs/` (aide intégrée).                                                                                                                                                                                                                                                                                                  |
| `src/shared`        | Code commun : types, configuration (`APP_REPO`…), format des releases, lecture de la documentation et de l’historique des versions, traduction (`i18n.ts`).                                                                                                                                                                                                                                                      |
| `src/locales`       | Les textes de l’interface : `en.json` (anglais, langue par défaut) et `fr.json` (français), avec les mêmes clés.                                                                                                                                                                                                                                                                                                 |
| `test`              | Les tests, et leurs outils (`support/` : faux GitHub, fausses instances CurseForge).                                                                                                                                                                                                                                                                                                                             |
| `scripts`           | Outils du dépôt : `changelog.ts`, `docs.ts`, `blockmap.ts` (blockmap de l’installeur, recalculé par la CI après la signature), et le générateur des images de l’installeur (`generate-installer-images.ts`, qui lit les PNG avec `png.ts`).                                                                                                                                                                      |
| `docs`              | La documentation en anglais ; `docs/fr/` en contient la version française (cette page).                                                                                                                                                                                                                                                                                                                          |
| `relay`             | Le service de suivi des signalements, hébergé sur Netlify (voir [relay/README.md](../../relay/README.md)).                                                                                                                                                                                                                                                                                                       |
| `build`             | Logo (`icon.png`, 1024 × 1024 avec transparence : la seule source du logo, pour l’interface, l’exécutable, les raccourcis et l’installeur ; `icon.svg` est le même dessin en vecteurs, pour le site et les documents), et script NSIS de l’installeur (`installer.nsh`), qui dessine ses fenêtres aux couleurs de l’application. Les images de ces fenêtres (`build/installer/`) sont générées, pas versionnées. |
| `.github/workflows` | La CI (`ci.yml` : `npm run check` et `npm test` à chaque push et pull request, sous Linux, Node de `.node-version`) et la publication de l’application sur un tag `app-v*`.                                                                                                                                                                                                                                      |

Le dépôt de l’application (`APP_REPO`) et l’identifiant de l’application OAuth GitHub utilisé par « Se connecter avec
GitHub » (`GITHUB_OAUTH_CLIENT_ID`) sont définis dans `src/shared/config.ts`.

## Documentation

La documentation est faite de pages Markdown, en anglais dans `docs/` et en français dans `docs/fr/`, sous les mêmes
noms de fichiers. Elle se lit telle quelle sur GitHub, et l’application intègre les deux langues à la compilation :
bouton **Aide** de la barre de titre, ou `F1`. L’aide suit la langue de l’application, et changer de langue garde la
même page ouverte.

- **Le sommaire** (`docs/fr/README.md`, et `docs/README.md`) définit la navigation, sur GitHub comme dans
  l’application : une rubrique (`## …`) par groupe, puis une ligne `- [Titre](page.md) : description` par page, dans
  l’ordre d’affichage. Une page absente du sommaire n’est pas affichée. Les deux sommaires listent les mêmes pages,
  dans le même ordre.
- **Chaque page** commence par un titre unique (`# …`), suivi d’un paragraphe d’introduction.
- **Les liens** entre pages sont relatifs (`[texte](curseforge.md#le-dossier-des-instances)`) et restent dans la
  même langue : ils fonctionnent sur GitHub et dans l’application. Les ancres suivent les règles de GitHub :
  minuscules, ponctuation retirée, espaces remplacées par des tirets, accents conservés. Une ancre citée dans le code
  passe par `docAnchor(en, fr)`.
- **Les encadrés** utilisent la syntaxe de GitHub : `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`,
  `> [!CAUTION]`.
- **Pas de HTML** : il n’est pas affiché dans l’application. Les chemins et noms qui contiennent des chevrons
  (`C:\Users\<utilisateur>`) vont entre accents graves.
- Les tableaux, listes, blocs de code et la mise en forme courante de Markdown sont pris en charge.

`npm run docs:check` contrôle les deux sommaires (chaque page existe et y figure, mêmes pages dans les deux
langues), les titres, les liens (fichier et
ancre), le format de l’historique des versions et la concordance de ses deux fichiers. `npm run build` le lance avant chaque compilation : une documentation cassée
bloque la publication.

Une modification de comportement de l’application s’accompagne de la mise à jour de la page qui le décrit, dans les
deux langues.

## Suivi des changements

L’historique des versions est tenu en deux langues, au format [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
dans deux fichiers qui disent la même chose :

- [CHANGELOG.fr.md](../../CHANGELOG.fr.md), en français : rubriques `### Ajouts`, `### Améliorations`,
  `### Corrections`, `### Sécurité` et `### Suppressions`, section `## [Non publié]` en tête ;
- [CHANGELOG.md](../../CHANGELOG.md), en anglais : rubriques `### Added`, `### Changed`, `### Fixed`, `### Security` et
  `### Removed`, section `## [Unreleased]` en tête.

Une section par version, de la plus récente à la plus ancienne, `## [1.2.0] - 2026-10-03`, découpée en rubriques.
Chaque entrée est une ligne de liste, écrite pour les utilisateurs. Les libellés de l’interface sont cités dans la
langue du fichier.

La section « Non publié » (« Unreleased »), en tête, reçoit les changements qui ne sont pas encore sortis. **Chaque
commit qui change ce que voient les utilisateurs (`feat`, `fix`, `perf`) ajoute son entrée dans les deux fichiers,
dans le même commit.** `npm run docs:check` vérifie qu’ils concordent : mêmes versions, mêmes dates, mêmes
rubriques et autant d’entrées dans chacune.

Les deux textes servent dans l’application :

1. l’application affiche l’historique de sa langue dans **Aide → Nouveautés**, avec la mention **Ta version** ;
2. à la publication d’une version, la CI tire de `CHANGELOG.md` le texte de la release GitHub, suivi des mêmes
   nouveautés en français tirées de `CHANGELOG.fr.md` ;
3. l’application installée relit ce texte, dans sa langue, pour présenter les nouveautés d’une mise à jour avant de
   l’installer, puis les met en avant juste après.

### La commande changelog

```bash
npm run changelog                       # état : « Non publié » et commits depuis la dernière version
npm run changelog -- --brouillon        # ajoute aux deux fichiers les commits qui n’y sont pas
npm run changelog -- --version 1.2.0    # prépare la version 1.2.0 dans les deux fichiers
npm run changelog -- --notes 1.2.0      # affiche le texte de la release GitHub de la 1.2.0
```

- **Sans option**, la commande vérifie les deux fichiers, affiche le contenu de « Non publié », puis liste les
  commits depuis le dernier tag `app-v*`. Un commit `feat`, `fix` ou `perf` est **mentionné** dans un fichier s’il
  l’a modifié, ou si son empreinte figure dans un commentaire du fichier (`<!-- 8f35361 -->`) ; il doit l’être dans
  les deux, sinon la commande dit dans lequel le reporter. Les autres types (`chore`, `docs`, `refactor`…) sont
  ignorés.
- **`--brouillon`** ajoute, dans chaque fichier où il manque, une entrée pour chaque commit non mentionné, dans la
  rubrique qui correspond à son type (`feat` → Ajouts / Added, `fix` → Corrections / Fixed, `perf` → Améliorations /
  Changed), à partir de son message et suivie de son empreinte en commentaire. Ces entrées sont ensuite à reformuler
  pour les utilisateurs, en anglais dans `CHANGELOG.md`.
- **`--version`** vérifie que les deux fichiers concordent, puis transforme dans chacun « Non publié » en version
  datée du jour, recrée une section « Non publié » vide, met à jour les liens de comparaison en bas du fichier et la
  version de `package.json` et `package-lock.json`. Elle ne crée ni commit ni tag.
- **`--notes`** écrit le texte de la release : les rubriques anglaises de la version, le mode d’emploi de
  l’installeur, puis, après un trait horizontal, une section `## Français` avec les mêmes nouveautés et le mode
  d’emploi en français. L’application lit la partie de sa langue jusqu’au trait suivant ; les versions d’avant la
  2.8.0 ne lisent que ce qui précède le premier trait.

Pour qu’un commit qui ne concerne pas les utilisateurs ne soit plus signalé, citer son empreinte dans un commentaire
des deux fichiers, par exemple `<!-- sans effet visible : 1a2b3c4 -->` dans la section « Non publié ».

## Publier une nouvelle version

1. `npm run changelog` : vérifier que tous les changements sont mentionnés dans les deux fichiers, et relire la
   section « Non publié ».
2. `npm run changelog -- --version 1.2.0` : la section devient la version 1.2.0 dans les deux fichiers, et
   `package.json` passe en 1.2.0.
3. Committer : `git commit -am "chore: version 1.2.0"`.
4. Pousser le commit et le tag :

   ```bash
   git tag app-v1.2.0
   git push origin main app-v1.2.0
   ```

Le workflow [`release-app.yml`](../../.github/workflows/release-app.yml) vérifie que le tag correspond à `package.json`,
tire les notes de `CHANGELOG.md` et `CHANGELOG.fr.md` (il s’arrête si la version manque dans l’un d’eux), construit l’installeur, le fait signer
par SignPath si la signature est configurée (pas encore le cas : approbation manuelle sur signpath.io), recalcule son
blockmap (`scripts/blockmap.ts`, avec le code d’electron-builder : la signature modifie l’installeur) et publie la
release avec l’installeur et son `.blockmap`, qui sert aux
[mises à jour différentielles](app-updates.md#téléchargement-différentiel). Les applications installées la proposent
alors en haut de leur fenêtre, avec ses nouveautés.

Le workflow tient en deux jobs : `build` (lecture seule du dépôt) construit et fait signer, puis `publish`, seul à
pouvoir écrire sur le dépôt, publie l’installeur sans exécuter ni le code du dépôt ni ses dépendances. Chaque action
externe est figée sur un commit, sa version en commentaire (`# v5.1.0`) : la mettre à jour, c’est remplacer le commit
et le commentaire, après lecture des changements de l’action.

> [!CAUTION]
> Un tag `app-v*` publie une version pour tous les utilisateurs : ne le pousser qu’une fois la version prête.

## Tester sans risque

- **Sans GitHub** : un faux serveur de releases local et la variable `MM_GITHUB_API=http://localhost:<port>/repos/o/r`
  (avec `GITHUB_TOKEN=x` pour le Studio et les scripts) remplacent l’API de GitHub. Cette variable est ignorée par
  l’application installée.
- **Politique de sécurité de la page** : `src/renderer/index.html` porte celle de l’application compilée (aucun script
  écrit dans la page, aucune connexion, images en `https`). Le serveur de développement l’assouplit lui seul
  (`electron.vite.config.ts`) : une image servie par un faux serveur local `http://` s’affiche donc avec `npm run dev`,
  pas dans l’application compilée (`out/`).
- **Données isolées** : `--user-data-dir=<dossier>` donne à l’application d’autres réglages, une autre connexion et
  un autre cache ; `APPDATA=<dossier>` fait de même pour les scripts. Choisir aussi un dossier `Instances` de
  test pour ne pas toucher au vrai CurseForge.
- **Installeur** : le compiler sous une autre identité (`-c.appId`, `-c.productName`…) pour ne pas remplacer
  l’installation réelle, puis le désinstaller avec `/S`. Relancé, il montre la fenêtre **Déjà installé** ; une
  version plus ancienne (`-c.extraMetadata.version=…`) donne les fenêtres de mise à jour et de retour en arrière, et
  l’application de test laissée ouverte, la fenêtre **Application ouverte**.
- **Mise à jour de l’application** : ne jamais cliquer sur **Mettre à jour** dans une version de test branchée sur le
  vrai GitHub, elle lancerait le vrai installeur.
- **Langue** : le réglage `language` (`settings.json`) choisit la langue de l’interface : `null` ramène le choix de
  la langue d’une nouvelle installation, et un `settings.json` sans cette clé vient d’une installation d’avant la
  2.8.0, qui reste en français. `LANG=fr_FR` (ou `en_US`) fixe la langue de `mpm` quand aucun réglage n’existe.

## Conventions

- Interface et messages en anglais par défaut, et en français ; tout texte passe par `t()` (`src/shared/i18n.ts`)
  avec une clé présente dans `src/locales/en.json` et `src/locales/fr.json` (vérifié par `test/i18n.test.ts`).
  L’anglais suit l’orthographe britannique (« organise », « colour ») ; le français tutoie l’utilisateur.
- Documentation et README sur un ton impersonnel : en français, infinitifs, tournures passives, « le joueur », « le
  publieur » ; en anglais, phrases neutres (« the player », « the publisher ») (les libellés de l’interface cités
  restent tels quels). Le README est en anglais (`README.md`, affiché par défaut),
  ses traductions s’appellent `README.<langue>.md` (`README.fr.md`) et chaque version porte en tête les boutons
  des langues.
- Identifiants du code en anglais ; messages de commit en français, au format conventionnel : `feat: …`, `fix: …`, `docs: …`, `chore: …`.
- La [politique de signature du code](https://github.com/WolfGang-PRoxa/minecraft-modding-manager/blob/main/README.fr.md#politique-de-signature-du-code)
  est exigée par SignPath : la garder à jour dans chaque version du README.
- Licence : [MIT](../../LICENSE).

## Référence technique

Notes détaillées pour qui modifie le code : le rôle de chaque fichier, les conventions des releases, ce qui a été
constaté sur CurseForge et les pièges déjà rencontrés. Elles se mettent à jour avec le code qu’elles décrivent.

Le projet s'appelle **Modding Manager** depuis la 2.0.0 (Modpack Manager jusqu'à la 1.9, Modpack Downloader jusqu'à
la 1.0.5).

Application Windows (Electron) qui affiche les modpacks Minecraft publiés en releases sur
`WolfGang-PRoxa/minecraft-modding-manager` et les installe directement comme profils CurseForge.
Une seule fenêtre, deux vues : la **Bibliothèque** (installer les modpacks) et le **Studio** (ranger ses zips et
publier les releases), réservé aux publieurs. Au premier lancement, l'utilisateur choisit la langue (anglais par
défaut, français proposé quand Windows est en français), puis son rôle : **récepteur** (par
défaut) ou **publieur** (dépôt GitHub + compte qui a le droit d'y publier). Changer de rôle change la vue, jamais de
fenêtre ni de processus. Interface et messages en anglais ou en français (`src/shared/i18n.ts`, `src/locales/`).

### Architecture détaillée

- `src/main/` — processus principal Electron (un seul, une seule fenêtre). Le métier est dans `src/core/`.
  - `index.ts` : verrou d'instance, protocole `studio-media:` déclaré avant `ready`, IPC de l'app puis du studio.
    Relancée pendant qu'elle tourne (`second-instance`, éventuellement avec `--studio`) → `app:activated`. La langue
    est fixée par `initLanguage` (`core/settings.ts`) avant la création de la fenêtre ; `settings:update` enregistre
    une nouvelle `language` et l'applique aussitôt au processus principal.
  - `windowState.ts` : fenêtre ouverte selon le réglage `window` (`shared/windowPlacement.ts`, comme CV Studio et
    ULA : `maximized` par défaut, ou `custom` avec `bounds`, abandonné si moins de 30 % visible) : `initialBounds` à la
    création, `applyPlacement` à chaque réouverture d'une fenêtre cachée (`showWindow` dans `index.ts` ; une fenêtre
    affichée ou réduite par l'utilisateur revient seulement devant). Plein écran par F11 qui ramène à la taille
    d'avant ; le bouton de la barre de titre agrandit / ramène au niveau inférieur (canaux `window:*`, dont
    `window:displays` et `window:bounds` pour `components/WindowPlacement.tsx`, plan des écrans des paramètres).
  - `github.ts` : lecture des releases du dépôt suivi (cache ETag sur disque, mode hors ligne ; surveillance par le
    flux `github.com/<compte>/<dépôt>/releases.atom`, hors quota : l'API n'est relue que si le flux change, si une
    release récente attend des fichiers (`hasIncompleteRelease`), toutes les 30 min, ou par `force` ; flux illisible
    = API au plus toutes les 5 min ; pas de flux avec `MM_GITHUB_API`), `modpack.json` via
    l'URL publique (hors quota API), mises à jour de l'app toujours lues dans `APP_REPO` (tags `app-v*`) :
    `findAppUpdate` ne propose qu'une release dont l'installeur `.exe` est en ligne.
  - `installer.ts` : téléchargement → vérif SHA-256 → extraction dans un dossier de travail sur le même disque
    que `Instances` → basculement par renommage. Mise à jour sur place en conservant les données du joueur
    (`PLAYER_DATA`) et ses champs de `minecraftinstance.json` (`PRESERVED_INSTANCE_FIELDS`). `minecraftinstance.json`
    n'entre dans l'instance qu'une fois le dossier en place, puis il est réécrit (`placeInstanceFile`) : voir « Faits
    CurseForge ». `InstallResult.curseForgeRunning` fait proposer « Relancer CurseForge » au lieu de l'ouvrir.
    Les choix du joueur passent ensuite par `playerChoices.ts` : à l'installation, le marqueur note ce que fournit la
    version (`configFiles` : SHA-1 de chaque fichier de `config/` ; `disabledByDefault` : mods installés désactivés,
    clés de `modKey`) ; à la mise à jour, ce qui s'en écarte vient du joueur. `carryOverConfigs` (seulement si
    `keepPlayerConfigs`) garde ses fichiers de config modifiés (marqueur sans empreintes : date du fichier après
    `installedAt`) ; `applyModStates` désactive les mods demandés par le publieur (`disabledMods`) puis rend à chaque
    mod l'état que le joueur lui avait donné. `InstallResult.keptConfigs` est annoncé dans la notification.
  - `shortcut.ts` : raccourci `.lnk` de l'app (bureau ou emplacement choisi). Non packagée : cible
    `electron.exe "<projet>"` et icône `.ico` générée depuis `build/icon.png`.
  - `startup.ts` : lancement avec Windows (réglage `launchAtStartup`, activé par défaut) : valeur `APP_NAME` de
    `HKCU\…\CurrentVersion\Run`, `"<exe>" --minimized`, écrite par `setLoginItemSettings` seulement si elle manque ou
    diffère, retirée seulement si elle existe (la réécrire réactiverait l'app désactivée dans le Gestionnaire des
    tâches : `StartupApproved`), relue avec `reg query` ; packagée seulement. L'installeur la retire à la
    désinstallation. `launchWindow` : `--minimized` (lancement avec Windows) → fenêtre cachée si `launchMode`
    `background` (défaut), sinon réduite ; `--background` (relance par l'installeur d'une app qui tournait en
    arrière-plan) → cachée. La fenêtre est créée et chargée même cachée, agrandie au premier affichage.
  - `tray.ts` : icône de la zone de notification, tirée de `build/icon.png` (embarqué par `files` ; pas
    `getFileIcon` : les icônes PNG de l'exécutable donnent l'icône générique de Windows) (clic : ouvrir ; clic droit : Ouvrir, Bibliothèque / Studio pour un
    publieur, Quitter ; menu construit à chaque ouverture, il suit donc le rôle et la langue). `index.ts` : la croix (et tout `close` hors `before-quit` / `session-end`) cache la fenêtre au
    lieu de la fermer, bulle la première fois (`backgroundHintShown`) ; seul quitter ferme vraiment, avec la
    confirmation d'une tâche du Studio en cours. `second-instance` montre la fenêtre (sauf `--minimized` /
    `--background`). L'installeur ferme l'app de force au bout de 3 s (le `WM_CLOSE` de taskkill ne fait que la cacher).
  - `backgroundUpdate.ts` : vérifications régulières (examen toutes les 30 s), fenêtre ouverte ou cachée, et au réveil
    du PC (`powerMonitor` `resume`) : modpacks toutes les `packCheckMinutes` (5 par défaut), versions de l'app toutes
    les `appCheckMinutes` (10 par défaut), réglages de 1 à 360 min (`shared/autoUpdate.ts`). Chaque catalogue relu
    part à la fenêtre (`catalog:changed` ; le renderer ne relit plus GitHub de lui-même). Version de l'app installée
    (`installAppUpdate` de `ipc.ts`, relance `--background`) seulement si `autoUpdate`, app installée, fenêtre cachée
    et rien en cours (`nextStep`), examinée 1 min après chaque fermeture de la fenêtre.
  - `packAutoUpdate.ts` : mise à jour automatique des modpacks installés (réglage `autoUpdatePacks`, activé par
    défaut) : `packsToAutoUpdate` (dernière version plus récente que celle installée **et publiée après
    `installedAt`** : un retour exprès à une version précédente est gardé) ; jamais si le jeu tourne depuis le profil,
    une installation ou la mise à jour de l'app en cours ; `installModpack(…, { background: true })` n'ouvre pas
    CurseForge ; événements `install:auto` (start / end, `announce`) pour la fenêtre, notification Windows si elle est
    cachée ou réduite ; échec ou annulation : même version retentée 1 h après, échec annoncé une fois.
  - `appUpdate.ts` : mise à jour de l'app. `installAppUpdate` relit lui-même les releases (rien ne vient de la
    fenêtre), télécharge l'installeur dans `%LOCALAPPDATA%\Modding Manager\mises-a-jour`, compare son SHA-256 au
    `digest` publié par GitHub, le lance détaché avec `--updated` puis quitte ; l'installeur relance l'app avec
    `--updated`. Différentiel (`core/differentialDownload.ts`) : l'installeur de la version qui tourne reste dans ce
    dossier (`cleanAppUpdateDownloads` supprime les autres, et y range celui que la 2.3.1 laissait dans
    `%TEMP%\modding-manager`) ; si son SHA-256 est celui de sa release et que les deux releases ont un
    `<installeur>.exe.blockmap` (`AppUpdateInfo.differential`, depuis la 2.3.2), les blocs connus sont recopiés et
    les autres téléchargés par `Range` ; tout échec, ou plus de 80 % à télécharger, fait télécharger l'installeur
    entier.
    Refusée pendant une installation de modpack ou une opération du studio (`busyWith`) ; à l'inverse, tant qu'elle
    est en cours (`appUpdateTask`), `install:start` et le verrou du studio (`blockedBy`) refusent de démarrer.
    `noteRunningVersion` (réglage `lastRunVersion`) dit au lancement si l'app vient d'être mise à jour, et depuis
    quelle version (`LaunchInfo.previousVersion` : la page Nouveautés marque « Nouveau » ce qui a été reçu depuis).
    `AppUpdateInfo.releases` porte le texte de chaque release `app-v*` plus récente que l'app, jusqu'à celle proposée.
    Mise à jour au démarrage (réglage `autoUpdate`, activé par défaut) : `autoUpdateOnLaunch` → `LaunchInfo.autoUpdate`
    (jamais juste après une mise à jour ; packagée, ou en dev avec `MM_GITHUB_API`), le store lance `installAppUpdate`
    après la première lecture du catalogue. Fenêtre réduite : l'installeur reçoit `--minimized` et relance l'app
    avec `--updated --minimized`.
  - `report.ts` : signalement d'un problème (canaux `report:*`). Issue créée sur `APP_REPO` avec le compte GitHub
    connecté (`resolveCredential`) ; sans compte, ou si GitHub refuse, la page « nouvelle issue » s'ouvre préremplie
    dans le navigateur. Le corps (`src/shared/report.ts`) est du Markdown simple, lisible tel quel dans un mail, aux titres en anglais
    quelle que soit la langue ; les informations techniques jointes ne contiennent ni chemin ni nom de compte. Avec
    **Joindre la fin du journal**, les 50 dernières lignes du journal d'erreurs, repliées (`<details>`), raccourcies
    pour tenir dans le lien du navigateur.
  - `logger.ts` : le journal d'erreurs `userData\logs\modding-manager.log` (`src/core/logFile.ts` : forme des lignes,
    masquage des jetons et du dossier de l'utilisateur, rotation 1 Mo × 3), lancé par `initLogger` avant tout le reste
    (aussi pour la tâche planifiée). Il reçoit les erreurs et rejets non rattrapés du processus principal,
    `console.warn` / `console.error`, les échecs de chaque `ipcMain.handle` (l'enveloppe note puis relance), les
    erreurs de la console de la fenêtre (`watchPageErrors`) et les processus qui s'arrêtent. `log:open` l'ouvre
    (Paramètres → À propos, formulaire de signalement). Lignes en anglais. À ne pas confondre avec `journal.jsonl`
    (opérations du Studio).
  - `maintenance.ts` : `--maintenance` (tâche planifiée) : `index.ts` ne prend pas le verrou d'instance, garde les
    réglages de l'app mais met les données de Chromium dans `userData\maintenance-session`, lance
    `runScheduledMaintenance` (publieur seulement ; passages `due` ; Claude pour les échecs si `maintenanceClaude` ;
    notification, un clic lance l'app avec `--studio`) puis quitte. Canaux `maintenance:*` de la vue Studio ;
    `maintenanceTask` fait attendre la mise à jour de l'app. Interface : `studio/MaintenancePanel.tsx` (`UpdatesLine`
    sur la carte, essai à valider, `UpdatesDialog`), `studio/UpdatesCalendar.tsx` (`PackScheduleEditor` : calendrier
    d'un modpack ; `UpdatesCalendarDialog`, dialogue `calendar` : tous les modpacks, glisser-déposer `moveRun`, panneau
    du jour, enregistrement immédiat par `configureUpdates` de `maintenanceStore.ts`), `MaintenanceSetting`
    (Paramètres : réveil seulement, les heures viennent des calendriers).
  - `claudeCode.ts` : connexion à Claude Code (canaux `claude:*`, Paramètres → Claude Code et terminal) :
    `claude mcp add --scope user modding-manager --env ELECTRON_RUN_AS_NODE=1 -- <exécutable> <app.asar>/out/main/cli.js mcp`
    (`claude.exe` natif de `~/.local/bin`, sinon `where claude`, `.cmd` par cmd.exe). « Connecté » = `claude mcp get`
    cite le cli.js de cette installation. `askClaude` : `claude -p` (demande par stdin), `--strict-mcp-config` avec
    le seul serveur MCP de cette installation, `--tools ""`, `--allowedTools` donnés, `--permission-mode dontAsk`.
  - `studioIpc.ts` : canaux `studio:*` (appellent `StudioService`), images via `studio-media://cover/`, surveillance du
    dossier des contenus (un changement fait par `mpm` ou Claude rafraîchit la vue). `studioTask` compte aussi
    l'opération d'un autre processus (verrou partagé) : la mise à jour de l'app l'attend.
  - `download.ts`, `ipc.ts`, `authIpc.ts` (canaux `auth:*`), `roleIpc.ts` (canaux `role:*`). `openFolder.ts` :
    `shell:openPath` et `studio:openPath` n'ouvrent qu'un dossier existant (un fichier serait lancé). `index.ts`
    refuse toute permission à la page sauf `clipboard-sanitized-write` (`restrictPermissions`).
  - Empreintes obligatoires : `installer.ts` refuse un modpack sans `archiveSha256` (celle de `modpack.json`, sinon
    le `digest` GitHub du zip : `sha256FromDigest`, shared/releases), `appUpdate.ts` une mise à jour sans `digest`,
    `addonFiles.ts` un fichier CurseForge sans SHA-1 (`skipped`), `serverInstall.ts` un installeur Forge / NeoForge
    qui ne correspond pas à son `<url>.sha256`.
- `src/core/` — le moteur, Node pur : **jamais d'import d'Electron** (test `architecture`). Réutilisé par la fenêtre,
  `mpm` et le serveur MCP.
  - `playerChoices.ts` et `instanceAddons.ts` (Node pur, testables avec tsx) : reprise des choix du joueur ; lecture
    et écriture de l'état des mods dans `installedAddons` (projet CurseForge par fichier, `setAddonEnabled`).
  - `curseforge.ts` : détection (protocole `curseforge://` dans `HKCR`, puis chemins connus Overwolf/autonome),
    lancement, dossier `Instances` (réglage > logs CurseForge > défaut), détection de Minecraft lancé, relance
    (`restartCurseForge`, canal `curseforge:restart` : ses processus fermés poliment puis de force, jamais Overwolf,
    Minecraft ni ce qui tourne depuis le dossier du jeu ; refusée si Minecraft tourne). Dans Overwolf récent,
    CurseForge n'a pas d'exécutable à lui : c'est la page `OverwolfBrowser.exe … --uid=<uid>` (`matchCurseForgeProcess`
    lit la ligne de commande), qui charge `Curse.Plugin.dll` (surveillance et lecture des profils) ; sa fenêtre
    appartient à `Overwolf.exe`. Elle est arrêtée de force, puis on vérifie qu'Overwolf ne l'a pas relancée.
  - `settings.ts` (Node pur, sans cache) : `settings.json` du `userData` — `role` (`null` = premier lancement),
    `language` (`null` = langue à choisir ; absente = installation d'avant la 2.8.0, en français), `repo`,
    `workspaceDir` (dossier des contenus), `lastView` (vue rouverte au lancement), `lastRunVersion`…
    Lu aussi par les scripts (`%APPDATA%\Modding Manager\settings.json`). `initLanguage` fixe la langue du
    processus : celle enregistrée, sinon celle du système (`languageFromTags` : français si la première langue connue
    est le français, sinon anglais).
  - `auth.ts` : connexion GitHub partagée app / commandes. Jeton chiffré par DPAPI via PowerShell
    (`github-auth.json` à côté des réglages, relisible par les scripts). Ordre : connexion faite dans l'app >
    `GITHUB_TOKEN` > `.env` (scripts) > `gh auth token`. Vérifie le droit de publier (`permissions.push`) et gère la
    connexion par code (device flow, `GITHUB_OAUTH_CLIENT_ID`).
  - `githubEnv.ts` : base de l'API d'un dépôt ; `MM_GITHUB_API` la remplace pour tous les dépôts en test.
  - `modsSignature.ts` (Node pur) : empreinte des mods d'une instance (nom et taille de chaque `.jar` posé dans
    `mods`), calculée à l'identique pour un zip (`analyze.ts`) et pour un profil CurseForge (`profiles.ts`,
    `listProfiles`, canal `curseforge:profiles`). Relu à chaque fois : ~30 ms pour 29 profils et 2 800 mods.
  - `profiles.ts` : seule lecture des profils (`listProfiles`, `readProfile` : nom du dossier, `guid`, `groupId`,
    version, chargeur, mods actifs et leur empreinte, `projectID` → `curseforgeProjectId`, marqueur de l'app →
    `installedPack`), champs de `minecraftinstance.json` gardés en cache tant que date et taille ne changent pas (le
    fichier d'ATM10 pèse 3 Mo). `listGroups` : dossiers de CurseForge (`groups.json`, Minecraft seulement). Lecture
    seule : l'app n'écrit jamais dans les profils ni dans les fichiers de CurseForge.
  - `zip.ts` (yauzl, protection zip-slip, accepte un zip avec dossier racine), `fsutil.ts`, `powershell.ts`
    (`powershell` : script sans fenêtre, données par stdin ; `moveToRecycleBin` ; `protectSecret` / `unprotectSecret` :
    DPAPI, partagés par `auth.ts` et `curseforgeAuth.ts`), `hiddenWindows.ts` (`startWindowHider` : un processus
    PowerShell, C# 5, qui cache les fenêtres des processus qu'on lui donne et de ceux qu'ils lancent, sur
    `EVENT_OBJECT_SHOW` ; `SetWindowPos` avec `SWP_NOSENDCHANGING`, pour qu'un jeu occupé ne le retarde pas ; stdin
    fermée sans `stop` = l'application a disparu, les jeux cachés sont arrêtés).
  - `curseforgeAuth.ts` : clé de l'API CurseForge (`apiKey`, en-tête `x-api-key`, vérifiée par `GET /v1/games/432`)
    et jeton d'auteur (`uploadToken`, en-tête `X-Api-Token`, vérifié par `GET minecraft.curseforge.com/api/game/versions` ;
    `/game/version-types` répond 504 à un jeton invalide). 403 = refusé. `curseforge-auth.json` à côté des réglages,
    chiffré ; ordre : enregistré > `CURSEFORGE_API_KEY` / `CURSEFORGE_UPLOAD_TOKEN` > `.env`. Enregistrés seulement
    par la fenêtre (Paramètres → Compte CurseForge, canaux `cfauth:*`), après vérification ; aucune commande ne les
    reçoit ni ne les affiche (`curseforge status` dit seulement s'ils sont acceptés). `MM_CURSEFORGE_API` remplace
    les deux API en test (`setCurseForgeApiOverride`, ignoré une fois packagé).
  - `curseforgeApi.ts` (`CurseForgeClient`, clé du publieur) : `POST /v1/mods` (projets, `latestFilesIndexes` :
    dernier fichier par version de Minecraft, chargeur et type de version), `POST /v1/mods/files`, changelog (HTML).
    Énumérations : chargeur Forge 1, Fabric 4, Quilt 5, NeoForge 6 ; release 1, beta 2, alpha 3 ; dépendance
    obligatoire 3 ; catégories mod 6, pack de textures 12, shader 6552 ; hash sha1 1, md5 2.
  - `curseforgeExport.ts` : export au format CurseForge depuis le zip d'une version (`manifest.json` : `minecraft`
    (`modLoaders` : `manifestLoaderId`, sans la version de Minecraft que CurseForge ajoute à Fabric), `manifestType`,
    `manifestVersion` 1, `name`, `author: ''`, `files` (`projectID`, `fileID`, `required` = mod actif), `overrides`,
    `image` ; `modlist.html` ; `overrides/` choisis), refusé si un mod de `mods` n'a pas d'entrée CurseForge.
    `curseforgeUpload.ts` (`CurseForgeUploader`, jeton d'auteur) : `gameVersionIds` (la version dont le type a un slug
    `minecraft-…`, plus le chargeur : type `modloader`), `upload` (multipart `metadata` + `file`), `FILE_STATUS_LABELS`.
  - `trialProfile.ts` (`createTrialCopy` : copie à côté de l'original, sans journaux ni marqueur, nouvelle identité,
    chemins réécrits, jamais lancée) et `addonFiles.ts` (`replaceAddonFile` : téléchargement avec `x-api-key`, SHA-1
    vérifié avant d'apparaître, ancien fichier retiré, entrée réécrite par `installedFileFrom` ; un mod désactivé le
    reste ; un fichier sans `downloadUrl` est refusé : son auteur interdit le téléchargement hors de CurseForge).
  - `trialUpdates.ts` : `applyToTrial` (copie `<profil> (essai)` + mises à jour choisies ; refusé si un essai existe ;
    sans `downloadUrl` → `skipped`) et `promoteTrial` (reporte dans l'original les entrées dont le fichier diffère :
    fichier copié depuis l'essai, état actif / désactivé de l'original gardé, entrée ajoutée avec le guid de
    l'original ; tout ou rien : copies dans `<essai>/.report-en-cours`, puis renommages réessayés avec anciens
    fichiers mis de côté et `journal.json` écrit avant chaque déplacement, `minecraftinstance.json` en dernier ; un
    échec défait tout, un report interrompu est défait au report suivant). Service : `checkUpdates`, `applyUpdatesToTrial`, `promoteTrial` (dans `withCurseForgeClosed` de
    `curseforge.ts` : fermé, écrit, rouvert ; refusé si Minecraft tourne depuis le profil ou l'essai ; essai à la
    corbeille), `discardTrial`. `TRIAL_PROFILE_SUFFIX` (shared/config) ; `library.ts` marque `trialPath` / `trialOf`,
    et une copie d'essai n'est jamais prise pour la source d'un modpack.
  - `gameTests/` : tests d'un profil. `modMetadata.ts` (`readModJar` : `fabric.mod.json` / `quilt.mod.json`,
    `META-INF/mods.toml`, `META-INF/neoforge.mods.toml` ; jar-in-jar Fabric (`jars`, `provides`) et Forge
    (`META-INF/jarjar/*.jar` et chemins de `META-INF/jarjar/metadata.json`, souvent `META-INF/jars/`) ; `FMLModType` du
    manifeste = bibliothèque ; jar multi-chargeurs lu selon le chargeur précis du profil (`LoaderPreference` : Forge lit
    `mods.toml`, NeoForge `neoforge.mods.toml`) ; `relations` : `required` / `breaks` (Fabric `breaks`, Forge
    `incompatible`) / `conflicts` (`conflicts`, `discouraged`) avec leurs versions ; `${file.jarVersion}` lu dans
    `Implementation-Version` ; `parseToml` minimal). `versions.ts` (prédicats Fabric ; portage de `ComparableVersion`
    de Maven 3.8 et plages Maven pour Forge et NeoForge ; null dans le doute). `staticChecks.ts` (`checkProfileFiles` :
    jars ignorés par le chargeur (autre chargeur, NeoForge seul dans Forge, Forge seul dans NeoForge ≥ 1.20.5) =
    avertissement et écartés des autres vérifications ; doublons, dépendances absentes, `versionFindings` (jeu, chargeur,
    autres mods ; Forge accepte une version voisine du jeu : 1.20 sur 1.20.1 ; un mod présent dans deux jars ou fourni
    par un autre, comme Indium par Sodium, n'est pas vérifié) ; mods du client = `environment: client`,
    `clientSideOnly`, ou fichier CurseForge « Client » sans « Server »). Vérifié sur les 29 profils du propriétaire
    (2 786 mods, le 2026-10-19) : aucun faux positif. `java.ts` (Java de la version : `Install/versions/<v>/<v>.json`
    `javaVersion`, puis `Install/java/<component>`, puis JDK installés). `serverInstall.ts` (cache par chargeur dans
    `%LOCALAPPDATA%\Modding Manager\test-servers` : lanceur Fabric de meta.fabricmc.net, installeurs Forge / NeoForge
    `--installServer`, puis `@libraries/.../win_args.txt`). `serverTest.ts` (copie mods sans ceux du client + dossiers
    de configuration, `eula.txt`, `server.properties` sur un port libre, hors ligne, sans liste blanche (Minecraft 26
    l'active), attente de « Done (…s)! », `whileRunning` puis `stop` ; sinon rapport de plantage). `logIssues.ts`
    (`LogIssueCollector` : lignes `ERROR` / `FATAL`, `WARN` qui parlent d'un échec, exception qui suit, clé sans les
    nombres ; `newIssues` compare deux tests). `clientLaunch.ts` (`clientArguments` : commande Java du jeu d'après
    `Install/versions/<id>.json` et ses `inheritsFrom`, règles du lanceur (`has_custom_resolution`,
    `is_quick_play_multiplayer`), bibliothèques dédoublonnées (celle du chargeur d'abord), jar de la version lancée,
    joueur hors ligne (`offlineUuid`), `--quickPlayMultiplayer` sinon `--server`/`--port` ; `profileVersionId` : `id` de
    `baseModLoader.versionJson`). `playerTest.ts` (`runPlayerTest` : serveur, puis clients `Testeur1`… dans
    `%LOCALAPPDATA%\Modding Manager\test-clients\<nom>` (mods en liens durs, configurations, `options.txt` allégé, sans
    shaders), connexion lue dans le journal du serveur (« joined the game », « lost connection » avec ou sans adresse),
    échec du chargement lu dans celui du client (Forge et Fabric affichent une fenêtre et attendent) ; connexion
    échouée après « Connecting to 127.0.0.1 » (`ReadTimeoutException`… : deux clients lourds à la fois) = jeu relancé
    une fois ; refus « Channels [x:y] rejected their server side version » / « mismatched mod list » = client fini, et
    si un jar écarté du serveur comme mod du client déclare l'un de ces ids, le test entier est refait une fois avec ce
    jar sur le serveur (`keepOnServer` de `serverTest.ts`) ; `gamemode`,
    `time set midnight`, `spreadplayers`, puis fin ; `unavailable` si le jeu n'est pas installé ou la mémoire manque ;
    fenêtres cachées (`startWindowHider`) sauf si `backgroundTests` vaut `false` dans le `pack.json` du modpack source
    (`testsInBackground`, essai compris) ou si `background` est donné ; sinon, ou s'il est impossible de les cacher,
    passées derrière celles de l'utilisateur pendant le chargement (`sendWindowsToBack`) ; `stopProcessTrees`
    arrête aussi les Java orphelins lancés pendant le test, comme celui de Crash Assistant). Essayé le 2026-10-19 avec
    2 joueurs : Fabric 1.21.8 (86 s), Forge 1.20.1 79 mods (143 s), Fabric 26.3 (65 s). `reports.ts` : dernier rapport
    par profil et par sorte (`files`, `server`, `players`), chacun avec `modsSignature` : `reportsBySignature` retrouve
    les tests d'une version (mêmes mods), même faits sur un essai disparu ; `testVerdict` (shared) en fait le bilan
    `VersionView.tests`, rappelé par `annotatePlan` à la publication. Service : `checkProfile`, `testServer`,
    `testPlayers`, `testAll` (verrou), `lastTests`, `currentTests` ; commandes `tests check`, `tests server`,
    `tests players`, `tests all` ; interface `studio/ProfileTests.tsx` (`TestsPill` sur la ligne d'une version et dans
    la publication CurseForge).
  - `updates.ts` (`checkUpdates`, lecture seule) : pour chaque projet d'`installedAddons`, le fichier le plus récent
    (plus grand id) pour la même version de Minecraft et le même chargeur (`bestFileIndex` ; Quilt accepte Fabric ;
    pack de textures / shader dont le fichier installé ne cite pas la version : dernier fichier toutes versions), puis
    les dépendances obligatoires absentes (4 tours). Projets figés (`pinned`), canal `release` / `beta`. Les `.jar`
    inconnus d'`installedAddons` sont `untracked`, jamais touchés. Commandes `updates check` et `updates changelog`.
  - `lock.ts` (`OperationLock`) et `journal.ts` (`Journal`), créés par `operationTools(holder)` (`operations.ts`) à
    côté des réglages : `operation.lock` (création exclusive `wx` ; opération, `holder`, pid, jeton ; ignoré si le
    processus est mort ou au bout de 24 h) et `journal.jsonl` (une ligne par écriture : source, opération, résultat ;
    `journal.old.jsonl` au-delà de 512 Ko). `StudioService.exclusive` prend le verrou et journalise ; les petites
    écritures (fiche, réglages, notes, image) passent par `logged` (journal sans verrou).
- `src/core/studio/` — le Studio. `StudioService` (`service.ts`) est l'unique point d'entrée de la fenêtre et des
  commandes ; ses options injectent ce qui dépend de l'hôte (`trashItem`, `lock`, `journal`, `blockedBy`, `coverUrl`).
  - `workspace.ts` : lecture du dossier (un sous-dossier par contenu, `pack.json`, `cover.*`), rangement
    (`planOrganize`/`applyOrganize`). `pack.json` `type` (`ContentKind` de `shared/content.ts`, absent = modpack) : un
    type pas encore pris en charge (`supported: false`) est montré avec une erreur, sans analyse ni publication ;
    `requireModpack` refuse les opérations propres aux modpacks (profil source, zips, CurseForge, réglages, mises à
    jour), `buildLibrary` et la maintenance ne voient que les modpacks.
  - `mods.ts` : les mods (`type: 'mod'`). Le dossier contient les jars ; une version = les jars de même version
    déclarée (`analyzeJar` : `readModJar` de gameTests, chargeurs d'après les fichiers de métadonnées présents,
    `minecraftVersionsOf` ne garde que des versions précises, SHA-256 et SHA-1). `pack.json` `source` : dossier où le
    projet du mod dépose ses builds (`sourceVersions` : une copie sous un autre nom, `lma-latest.jar`, comptée une
    fois). Service : `createModFromSource` (nom, id, description et icône du jar → `cover.*`), `availableModVersions`,
    `importModVersions`, `linkModSource`, `deleteModVersion`, `publishModToCurseForge` (`publishModVersion` de
    `curseforgePublish.ts` : nom affiché = jar sans `.jar`, versions `Client` / `Server` selon le côté (mods seulement :
    `side: null` pour un pack ou un shader, CurseForge y refuse ces tags), dépendances
    par slug = id du mod, `searchBySlug` classe 6). `computePlan` : étapes `create-content` / `update-content`
    (`mod-<id>-v<version>`, jars + image + `content.json`), retrait des releases `mod-` sous la même règle que `pack-`
    (bloqué si le mod est en erreur). Interface `studio/ModCard.tsx`.
  - Modrinth (mods seulement) : `core/modrinth.ts` (jeton d'accès personnel chiffré `modrinth-auth.json`, ordre
    enregistré > `MODRINTH_TOKEN` > `.env`, vérifié par `GET /v2/user` ; `ModrinthClient` : en-tête `Authorization`
    sans « Bearer », `User-Agent` obligatoire ; `MM_MODRINTH_API` en test) et `studio/modrinthPublish.ts`
    (`resolveModrinthProject` refuse un autre type que `mod`, `publishToModrinth` : version `<nom> <version>`,
    dépendances par slug = id du mod). `pack.json` `modrinth` (`projectId`, `slug`, `url`, `versions`). Service
    `linkModrinth`, `publishModToModrinth`, `modrinthVersions` ; `updatePublishTargets({ unlinkModrinth })`. Interface
    `studio/ModrinthPanel.tsx`, Paramètres → Compte Modrinth ; commandes `modrinth *`.
  - `packFiles.ts` : packs de ressources et shaders (`type: 'resourcepack' | 'shader'`), versions numérotées
    (`<Dossier>-v<N>.zip`, zips non numérotés rangés par `planOrganize` comme ceux d'un modpack). `readPackZip` (`pack.mcmeta`
    à la racine ou sous un dossier ; shader : dossier `shaders/`), `packFormats` (`min_format`/`max_format`,
    `supported_formats`, `pack_format`) et `RESOURCE_PACK_FORMATS` (formats → versions de Minecraft, d'après
    minecraft.wiki, à compléter à chaque version). `pack.json` `minecraftVersions` remplace celles du zip (obligatoire
    pour un shader avant CurseForge / Modrinth). Service : `createPackContent` (dossier lié → v1 zippée par `zipFolder`,
    ou zip copié), `zipContentVersion`, `setMinecraftVersions`. Les vues et le moteur parlent de `contentVersions` /
    `ContentVersionView` pour mods, packs et shaders ; `ModCard.tsx` est la carte de ces trois types
    (`KIND_UI`, `NewContentDialog`) ; commandes `content *` (`commands/content.ts`). Faux serveur
    `test/support/fakeModrinth.ts`. Le slug `lma` est pris sur Modrinth (modpack d'un autre). `pack.json` porte aussi les réglages des versions (`exclude`, `disabledMods`,
    `keepPlayerConfigs`, écrits seulement s'ils servent ; `normalizePackSettings`).
  - `analyze.ts` : validation d'un zip (instance CurseForge, refus des exports `manifest.json`), SHA-256, empreinte
    des mods, liste des mods avec leur projet CurseForge (`CachedAnalysis.mods`, gardée dans le processus principal),
    cache `.studio-cache.json` (son numéro de `version` change quand l'analyse gagne un champ : 3 aujourd'hui).
  - `sync.ts` : `computePlan` (dossier ↔ releases `pack-*` : create / update / delete) et `applyPlan`. Le
    `modpack.json` de chaque version reçoit `disabledMods` (fichiers de cette version, résolus par `disabledFilesOf`
    d'après le projet CurseForge ou le nom du fichier) et `keepPlayerConfigs`, absents quand ils ne servent pas : les
    releases existantes ne sont pas renvoyées pour rien (`comparable` : absent = vide = faux).
  - `contents.ts` : contenu d'un zip pour la fenêtre « Contenu » (`ContentsDialog`) : fichiers depuis le dossier de
    l'instance, mods nommés d'après `installedAddons` de `minecraftinstance.json`, aperçu d'un fichier (texte coupé à
    256 Ko, image en `data:`, rien pour un binaire). Le service n'ouvre que des zips du dossier des contenus.
  - `githubApi.ts` : client d'écriture (dépôt configuré), envois en streaming.
  - `archive.ts` : zip d'une instance (`DEFAULT_EXCLUSIONS` + exclusions du modpack ; `maxSize` : 2 Go seulement si
    le modpack est publié sur GitHub, comme `githubSizeError` à l'analyse), fichiers exclus trouvés dans
    un zip (`findExcludedInZip`) et réécriture sans eux (`stripExcludedFromZip`, une entrée à la fois),
    `service.ts` : orchestration, verrou et journal ; les zips qui partiront à la prochaine publication sont
    cherchés pour des fichiers exclus (`findExcluded`, mémorisé) : avertissement sur la ligne et dans le plan
    (`annotatePlan`). `settings.ts` : dossier des contenus.
  - `library.ts` (`buildLibrary`, pur) : la vue du publieur (`PublisherLibrary`) : dossiers de CurseForge puis « Sans
    dossier », chaque profil face au modpack qui en vient (`pack.json` `profile` : guid, sinon nom ; à défaut deviné :
    mêmes mods qu'une version, sinon même nom ; jamais un profil `installedPack`) et son état (`unlinked`,
    `no-version`, `up-to-date`, `older`, `changed` : empreinte des mods comparée aux versions). Service :
    `library()`, `linkProfile`, `createPackFromProfile` (modpack + v1, un seul verrou) ; `zipInstance` enregistre le
    profil zippé comme source (`zipNextVersion`).
  - `curseforgePublish.ts` (CurseForge) : `resolveProject` (numéro, slug ou page ; classe 4471 = modpack),
    `inspectProject` (plus haut `_V<N>` des noms affichés, fichiers joints de la dernière version, lus dans son zip
    sur le serveur de fichiers : `downloadUrl` est vide pour les modpacks), `publishVersion` (export depuis le zip de
    la version, puis envoi), `versionStatuses`. Service : `linkCurseForge` (relève `lastVersion` au plus haut `_V`),
    `updatePublishTargets` (fichiers joints, `github`, retrait du lien ; jamais publié nulle part), `publishToCurseForge`
    (verrou ; refusé pour une version déjà envoyée ou plus ancienne qu'une version envoyée), `curseForgeStatuses`.
    `pack.json` : `curseforge` (`projectId`, `url`, `overrides`, `files` : fichier CurseForge par numéro) et
    `github: false` (seulement CurseForge : `computePlan` met le modpack de côté, ses releases ne sont jamais retirées).
    Interface : `studio/CurseForgePanel.tsx` (ligne « Publié sur… », réglages, pastille par version, bouton sur la
    dernière version).
- Plugins : `studio/pluginFiles.ts` (`parsePluginYml` : clés de premier niveau et listes seulement ; `analyzePluginJar` :
  `plugin.yml` ou `paper-plugin.yml`, plateformes paper/spigot/bukkit/purpur (+ folia), `api-version` en version de
  Minecraft de départ, refus d'une version non remplie `${…}`). Même circuit que les mods (`scanModFolder` /
  `sourceVersions` reçoivent l'analyseur). Pas de CurseForge (dev.bukkit.org), SpigotMC sans API. Hangar :
  `core/hangar.ts` (clé chiffrée `hangar-auth.json`, `HANGAR_API_KEY`, `POST /api/v1/authenticate?apiKey=` → JWT,
  en-tête `Authorization: HangarAuth <jwt>` ; upload multipart `versionUpload` JSON + `files`, plateforme `PAPER`,
  canaux Release / Snapshot ; `MM_HANGAR_API` en test, `test/support/fakeHangar.ts`). `pack.json` `hangar`.
  Interface `studio/HangarPanel.tsx`, Paramètres → Compte Hangar ; commandes `hangar *`.
- Bibliothèque des contenus : `shared/contentReleases.ts` (`contentReleaseFrom` : release `mod-`/`rp-`/`shader-` +
  `content.json` cohérent avec le tag, chaque fichier avec SHA-256 ; `groupContents` ; `incompatibility` : version de
  Minecraft, chargeur, Quilt accepte Fabric). `Catalog.contents` (github.ts, content.json lu par l'URL publique et
  gardé dans le même cache que modpack.json). `core/extras.ts` : `installExtra` (profil avec marqueur seulement,
  fichier téléchargé en `.part` puis vérifié, version précédente retirée, refus si un fichier du même nom ne vient
  pas de la Bibliothèque), `removeExtra`, `carryOverExtras` (appelé par installer.ts après `applyModStates` : le
  dossier mods est remplacé à la mise à jour). Marqueur `extras`. IPC `extras:*` (`main/extrasIpc.ts` : version et
  fichier relus dans le catalogue, profil dans le dossier Instances). Interface `components/ContentLibrary.tsx`.
- `src/core/maintenance/` — mises à jour automatiques (Node pur). `pipeline.ts` : `maintainPack` (profil source
  enregistré seulement, pas un lien deviné ; `checkUpdates` avec `pinned` → `applyUpdatesToTrial` → `checkProfile` →
  référence (`currentTests` du profil source, sinon `testPlayers` dessus) → `testPlayers` sur l'essai (`testServer`
  si `unavailable`) → erreurs nouvelles des journaux (`newIssues`, erreurs seulement) et partie impossible dans
  `warnings`, qui retiennent `autoPublish` → `ready`, ou si `autoPublish` `createVersion` : `promoteTrial`, `zipInstance`, notes
  (`notes.ts`), `publishPack` (GitHub, ce modpack seul, sans suppression) puis `publishToCurseForge`) ; un échec est un
  résultat (`failed`), jamais une exception. `runMaintenance` (`folders`, `due`, sinon tous sauf `never`),
  `finishPending` / `discardPending` (essai en attente), `maintenanceStatus`, `summarize`. Un passage tient
  `maintenance.lock` (`maintenanceLock`, distinct d'`operation.lock` que prend chaque étape). `state.ts` :
  `maintenance.json` à côté des réglages (`checkedAt` et dernier passage par id de modpack ; un `skipped` ne remplace
  pas un essai `ready` / `failed` en attente). Calendrier dans `shared/updateSchedule.ts` (partagé avec la fenêtre) :
  `plannedRuns` (règle `repeat` / `every` / `weekdays` / `monthDay` / `time` / `start` / `end` moins `skipped`, plus
  `added` ; heure locale ; « tous les N » comptés depuis `start`, sinon depuis le lundi 2024-01-01), `pendingRun` /
  `isDue` (dernier passage prévu entre `checkedAt` et maintenant + 5 min ; jamais passé : le dernier jour seulement ;
  au plus 400 jours), `nextRun`, `taskTimes`, `describeUpdates`, `normalizeSchedule`, `legacySchedule` (`weekly`,
  `biweekly`, `monthly` d'avant la 2.7 : lundi, un lundi sur deux, le 1er, à 04:00) ; ses textes (`formatRunTime`,
  `monthDayName`, `weekdayNames`) suivent la langue. `runMaintenance` `due` relit la
  liste après chaque modpack (passage prévu pendant le passage : la tâche, `IgnoreNew`, ne se relance pas).
  `scheduledTask.ts` : tâche Windows `Modding Manager - mises a jour des modpacks` (racine, compte de l'utilisateur,
  `Interactive`, `Limited`, un déclencheur quotidien par heure de `taskTimes` (48 au plus, aucun possible),
  `WakeToRun`, `StartWhenAvailable` ; PowerShell par stdin en UTF-8, sans droits d'administrateur : vérifié le
  2026-10-11) ; `foreign` si elle lance une autre installation. `syncMaintenanceTask` la réenregistre si ses heures
  diffèrent des calendriers : à chaque `maintenance:status`, après `maintenance:configure` et `maintenance configure`,
  et à la fin d'un passage planifié. `claude.ts` : demande
  à Claude pour un échec, dans la langue de l'app, et outils MCP en lecture permis (`ANALYSIS_TOOLS`). `pack.json` `updates` (`PackUpdates` :
  `frequency` (`scheduled`, `manual` : passages `added` seulement, `never`), `schedule`, `channel`, `pinned`,
  `autoPublish`), écrit seulement s'il diffère de `DEFAULT_PACK_UPDATES` (`manual`) ; `updatePackUpdates` retire les
  exceptions passées depuis plus de 90 jours (`pruneSchedule`). Commandes `maintenance *` (`commands/maintenance.ts`), contexte `maintenanceLock` et `launcher`
  (mpm de l'app installée : `<exe> --maintenance`).
- `src/core/commands/` — registre des commandes (`registry.ts` :
  `command({ name, summary, description, params: zod, kind: read | write | destructive, run, print })`,
  `COMMANDS` dans `index.ts`). Nom « packs list » = outil MCP `packs_list`. Résumés et descriptions sont des littéraux anglais ; leur
  français va sous `cmd.<outil>.summary`, `cmd.<outil>.description` et `cmd.<outil>.p.<paramètre>` dans `fr.json`. `context.ts` (`createCommandRuntime`)
  construit le service hors de la fenêtre : publie d'office en publieur, corbeille par PowerShell,
  `holder` « la ligne de commande » ou « Claude (MCP) ». Un modpack se désigne par dossier, id ou nom (`findPack`).
  `publish apply` exige l'empreinte de `publish plan`. Toute commande doit figurer dans `docs/commands.md` (test).
- `src/cli/` — `mpm` (`index.ts`) : options déduites du schéma zod (`args.ts`, via `z.toJSONSchema` : `--kebab`,
  `--no-x`, option répétée pour une liste, obligatoires aussi dans l'ordre), confirmation des commandes
  `destructive` (sauf `--yes`), progression sur stderr, `--json` sur stdout. `mpm organize` / `mpm publish` (alias `ranger` / `publier`) : aperçu,
  confirmation, opération. Messages dans la langue de l'app, sinon celle du système (`LANG`). Compilé en `out/main/cli.js` (deuxième entrée de `electron.vite.config.ts`) ; l'app
  installée a `mpm.cmd` (`build/mpm.cmd`, `extraFiles`) qui lance l'exécutable avec `ELECTRON_RUN_AS_NODE=1`.
  `MM_GITHUB_API` ignoré quand cli.js est dans `app.asar`.
- `src/mcp/` — `server.ts` : chaque commande devient un outil (`registerTool`, schéma zod, annotations
  `readOnlyHint` / `destructiveHint`, progression par `notifications/progress`) ; `instructions.ts` : la méthode
  donnée à Claude (status d'abord, plan montré avant publication, suppressions confirmées, réponse dans la langue de l'app). Rien d'autre que le
  protocole sur stdout.
- `test/` — `node:test` + tsx : `studio.test.ts` (bout en bout sur dossier temporaire), `commands.test.ts` (options,
  scénario par le registre, serveur MCP piloté par le client du SDK), `operations.test.ts` (verrou, journal,
  architecture), `exclusions.test.ts`, `i18n.test.ts` (mêmes clés et variables dans les deux dictionnaires, clés
  utilisées existantes, textes de l'installeur). `support/fakeGitHub.ts` (faux GitHub en mémoire),
  `support/fixtures.ts` ; `helpers/french.ts` fait tourner les tests du moteur en français.
- `src/preload/index.ts` — un seul preload : `window.api` (`RendererApi`) et `window.studio` (`StudioApi`,
  `src/shared/studio.ts`).
- `src/renderer/` — React 19 + Tailwind v4 + zustand, une seule page (`index.html`). `store.ts` : état de l'app,
  dont `view` (`library` / `studio`, qui suit le rôle : `applyRoleResult`). `src/studio/` : vue Studio (`StudioView`)
  et son store (`useStudio`, notifications et paramètres délégués à l'app). Section « Utilisation » partagée
  `components/Usage.tsx` (premier lancement et paramètres), précédée au premier lancement de `LanguageSetup`.
  Langue : `lib/i18n.ts` réexporte `t` et `language` ; `useLanguage` (dans `App`) ré-affiche tout au changement de
  langue, et `applyLanguage` suit le réglage `language` du store.
  Apparence (`src/shared/appearance.ts`, réglage `appearance` : style, taille de l'interface, styles personnalisés) :
  un style = fond, texte, accent et aspect (angles, police des titres, animations, flou) ; `colorVariables` en tire
  dans OKLab toutes les variables `--color-ink-*` / `--color-grass-*` (le style « Herbe » garde les valeurs exactes de
  `styles.css`). `lib/appearance.ts` les pose sur la racine (`data-tone` clair / sombre, `data-motion`) ou sur un
  aperçu. **Selon Windows** (`theme: 'system'`, défaut d'une nouvelle installation) : `activeTheme(appearance,
systemDark)` prend `lightTheme` ou `darkTheme` ; la fenêtre suit `prefers-color-scheme` (`useSystemDark`), le
  processus principal `nativeTheme` pour le fond de la fenêtre. Voiles et filets en `tint` (`bg-tint/[0.06]`, pas `white/`) : la couleur du texte, qui assombrit un style
  clair. Pas de couleur codée en dur dans le renderer : une variable du thème ou `color-mix`. Taille = zoom de la
  page (`applyInterfaceScale`, taille minimale de la fenêtre multipliée d'autant), `Ctrl` + `+` / `-` / `0`.
  `components/Appearance.tsx` : section des paramètres et éditeur de style.
  `components/UpdateBar.tsx` : proposition de mise à jour de l'app, sous la barre de titre et hors de `<main>`, donc
  visible dans toutes les vues (« Plus tard » la replie en rappel dans `TitleBar`). Le catalogue est relu par
  `backgroundUpdate.ts` (événement `catalog:changed`) ; `DetailsPanel` est positionné dans la zone de
  contenu (`absolute`), pas sur la fenêtre, pour s'ouvrir sous cette barre.
  Versions présentes dans CurseForge : `store.present` (bibliothèque, recalculé quand le catalogue, les installations
  ou les profils changent) et `PackCard` (studio, sur les zips du dossier) appellent `findPresentVersions`.
  `PackBadges` affiche « Version sur CurseForge : vN », `CurseForgeNote` la phrase du studio.
  `components/ReportDialog.tsx` : formulaire « Signaler un problème » (bouton de `TitleBar` et de Paramètres → À
  propos), remonté à chaque ouverture.
  `studio/Profiles.tsx` : arborescence des profils (`ProfilesSidebar`, dossiers repliés gardés en `localStorage`),
  `ProfileDetail` (état et action : créer le modpack, créer la version suivante, lier, confirmer un lien deviné) et
  `UnlinkedPackDetail` ; `useStudio.selection` (`all` / `profile` / `pack`), `useStudio.library` relu avec l'aperçu.
  `StudioView` : deux colonnes, chacune avec son défilement. `studio/publications.ts` : publications en arrière-plan
  (GitHub, CurseForge, Modrinth, Hangar) et suppressions confirmées dans `DeleteDialog` (`runDeletion`, `kind:
'delete'` ; `isGitHubPublication` les écarte du suivi GitHub) : la fenêtre se ferme au clic sur « Publier » ou sur
  la confirmation, `PublicationsTray` (au-dessus
  des notifications, dans toutes les vues) suit l'envoi, `PublishFollowDialog` en montre le détail pour GitHub ; le
  résultat arrive en notification (échec : `sticky`). Fermer la fenêtre pendant une opération du studio demande
  confirmation (`windowStudioTask`, `index.ts`). `studio/ProfileUpdates.tsx` : mises à jour des mods du
  profil (recherche, choix ; une mise à jour non téléchargeable n'est pas cochable) et essai en cours (relancer
  CurseForge, garder, abandonner) ; canaux `studio:checkUpdates`, `studio:applyUpdates` (+ `studio:update-progress`),
  `studio:promoteTrial`, `studio:discardTrial`. `FromProfileDialog` (PackDialogs) ; `ImportDialog`
  accepte un profil déjà choisi.
  `studio/PackSettingsDialog.tsx` : « Réglages des versions » d'un modpack (onglets Fichiers exclus : arborescence du
  zip le plus récent à cocher ; Mods désactivés ; Configurations des joueurs), et `StripDialog` (« Retirer du zip »).
  Le bouton **Réglages** et les pastilles de `SettingsSummary` de `PackCard` l'ouvrent. `studio/fileTree.ts` :
  arborescence d'un zip, partagée avec `ContentsDialog` (mentions « Exclu » et « Désactivé chez les joueurs »).
  `components/Toggle.tsx` : interrupteur partagé.
  `src/docs/` : l'aide intégrée (bouton Aide de `TitleBar`, `F1`). `content.ts` embarque `docs/*.md`,
  `docs/fr/*.md`, `CHANGELOG.md` et `CHANGELOG.fr.md` à la compilation (`import.meta.glob` / `?raw`, hors de la racine
  du renderer) ; `docsContent()` donne ceux de la langue en cours, dont le sommaire (`README.md`) fixe les pages, leurs
  groupes et leur ordre ; le slug d'une page est son nom de fichier, le même dans les deux langues. `DocsCenter` couvre la zone de contenu (`z-[45]`,
  sous les fenêtres de dialogue, au-dessus de `DetailsPanel`) : navigation, recherche (`search.ts`, un index par langue, sans accents),
  « Sur cette page », retour (`Alt + ←`). `DocMarkdown` : ancres comme GitHub (`headingSlug`), liens entre pages,
  encadrés `> [!NOTE]`, espaces insécables françaises. `ChangelogPage` : historique de la langue (« Non publié » seulement
  en dev), mise à jour disponible en tête (notes des releases dans la langue de l'app), « Ta version », « Nouveau ».
  Store `useDocs` / `showDocs` ; `docAnchor(en, fr)` donne l'ancre de la langue en cours.
  `F1` et `Échap` de l'aide ignorent une fenêtre ouverte par-dessus : toute fenêtre de dialogue porte
  `aria-modal="true"` (`Modal`, `SettingsDialog`).
- `src/shared/` — config (`APP_REPO`…), types, dépôts (`repo.ts`), parsing des releases.
  `i18n.ts` : `t(clé, variables, langue)` (pluriel par `.one` / `.other`, repli sur l'anglais), `language()`,
  `locale()` (`en-GB` ou `fr-FR` pour les dates et nombres), `setLanguage()`, `formatList()`,
  `translateFromEnglish()` ; un texte calculé au chargement d'un module doit être paresseux (getter ou fonction),
  sinon il reste dans la première langue.
  `content.ts` : types de contenu (modpack, mod, pack de ressources, shader, plugin) et, pour chacun, préfixe de tag
  (`pack-`, `mod-`, `rp-`, `shader-`, `plugin-`), manifeste (`modpack.json` ou `content.json`) et numérotation (`vN`
  ou numéro déclaré par le fichier). Jamais `pack-` ni `modpack.json` hors modpack : les apps installées (≤ 1.9.3)
  prennent pour un modpack toute release qui porte l'un ou l'autre. `computePlan` ne traite que `pack-`.
- `build/icon.png` — le logo (PNG RVBA 1024 × 1024), seule source : `Logo` (renderer) l'importe, electron-builder en
  tire l'icône de l'exécutable et de l'installeur, `shortcut.ts` celle du raccourci en développement, `tray.ts` celle de la zone de notification,
  `scripts/generate-installer-images.ts` les images des fenêtres de l'installeur (lecture PNG : `scripts/png.ts`, sans
  dépendance, RVB ou RVBA 8 bits). Changer de logo = remplacer ce fichier.
  `presence.ts` : `findPresentVersions` — un profil installé par l'app est reconnu à son marqueur, les autres à
  l'empreinte de leurs mods (à égalité entre versions d'un même modpack, la plus récente).
  `report.ts` : types de signalement, validation et corps de l'issue (`reportBody`).
  `exclusions.ts` : fichiers exclus des versions (chemins depuis la racine de l'instance, un dossier exclut son
  contenu, jokers `*`, `?` et `**/`, casse ignorée) ; `DEFAULT_EXCLUSIONS`, données propres à la partie du publieur.
  `studio.ts` : types du Studio, et `matchesDisabledMod` (même règle pour le Studio et la fenêtre).
  `docs.ts` : sommaire, titres et ancres calculées comme GitHub, liens (`resolveRepoPath`, chemins depuis la racine).
  `changelog.ts` : lecture et vérification de l'historique (Keep a Changelog, langues `CHANGELOG_EN` et
  `CHANGELOG_FR`, concordance des deux fichiers par `compareChangelogs`), notes d'une version, lecture des notes
  d'une release GitHub (`parseReleaseNotes(texte, langue)` : la partie `## English` ou `## Français`, sinon depuis le
  début, jusqu'au `---` suivant ; `RELEASE_NOTES_HEADINGS`).
- `src/locales/` — `en.json` et `fr.json` : les dictionnaires, clés triées, les mêmes dans les deux fichiers.
- `README.md` (anglais, affiché par défaut sur GitHub) et ses traductions `README.<langue>.md` (`README.fr.md`),
  chacune avec les boutons des langues en tête : un changement se reporte dans toutes. Liens et ancres vérifiés par
  `docs:check` (le HTML y est permis).
- `docs/` et `docs/fr/` — la documentation (Markdown lu sur GitHub et dans l'app), en anglais et en français, mêmes
  noms de fichiers. **Ton impersonnel**, comme les README : ni
  tutoiement ni impératif (« Cliquer sur… », « le joueur », « le publieur ») ; seuls les libellés et messages de
  l'interface, qui tutoient, sont cités tels quels. Une page = un `# Titre` puis un paragraphe d'introduction ; liens relatifs `page.md#ancre` ; pas de HTML (non affiché : chevrons entre accents graves) ; saut de
  ligne par `\` en fin de ligne. Toute page doit figurer dans le sommaire de sa langue
  (`README.md`), et les deux sommaires listent les mêmes pages.
- `CHANGELOG.md` et `CHANGELOG.fr.md` — historique des versions de l'app, en anglais et en français,
  qui disent la même chose : `## [Non publié]` / `## [Unreleased]` en tête, puis `## [x.y.z] - AAAA-MM-JJ`,
  rubriques `###`, liens de comparaison en fin de fichier. Un commentaire `<!-- 1a2b3c4 -->` cite un commit. Tout
  commit `feat`, `fix` ou `perf` ajoute son entrée dans les deux.
- `scripts/changelog.ts` et `scripts/docs.ts` — suivi de l'historique et vérification de la documentation.
- `relay/` — service Netlify indépendant de l'application (aucune dépendance, fonctions dans `netlify/functions`,
  code partagé dans `src/`, syntaxe TypeScript effaçable : il s'exécute aussi tel quel avec `node`) ; ses pages et mails restent en français. `/github`
  reçoit le webhook du dépôt : mail au propriétaire à chaque issue, puis, quand une session de correction pousse une
  branche `…/issue-<N>`, mail de validation (résumé = message du dernier commit). `/action` est la page des boutons
  des mails (liens signés par `LINK_SECRET`, GET = confirmation, POST = action) : lancer une session
  (`ROUTINE_FIRE_URL`, le texte de l'issue part avec la demande), poser la proposition sur la branche principale au
  commit résumé dans le mail, ou renvoyer en correction. `/etat` : page d'état pour le propriétaire (lien signé).
  La fusion (`src/merge.mts`) est écrite par le relais lui-même, en un commit qui reprend l'identité du commit
  précédent de la branche principale : **ni pull request ni fusion par GitHub**, dont les commits (y compris le
  commit d'essai de chaque pull request ouverte) portent l'adresse du compte, donc l'adresse personnelle du
  propriétaire tant qu'elle n'est pas masquée dans ses réglages GitHub.
  Chaque mail porte le message d'origine de l'issue et une évaluation de son risque, faite par une session Claude
  Code sur l'abonnement du propriétaire (pas l'API, payante à part) : routine à part (`routine-evaluation.md`,
  `EVAL_ROUTINE_FIRE_URL` / `EVAL_ROUTINE_TOKEN`), qui pousse un commit vide sur `evaluation/issue-<N>` dont le message
  porte l'évaluation en JSON (`src/risk.mts`) ; ce push envoie le mail de l'issue (`issueOfBranch` ignore ces
  branches). `EVAL_DAILY_MAX` (3) issues évaluées d'office par 24 h, les autres par le bouton du mail (action
  `evaluer`) ; `relance.mts` (planifiée) envoie le mail sans évaluation au bout de 20 min (étiquette
  `evaluation-en-cours`). Une proposition qui touche un fichier sensible
  (`src/sensitive.mts` : CI, build, scripts, dépendances, relais, consignes de Claude) ne se valide pas depuis le mail
  (`mergeBlocker` dans `action.mts`, revérifié sur GitHub au clic).
  Voir `relay/README.md` pour les variables et le déploiement.
- `.github/workflows/ci.yml` — à chaque push (toutes branches) et pull request, sous Ubuntu avec le Node de
  `.node-version` : `npm ci`, `npm run check` (Prettier, ESLint, types, documentation) puis `npm test`. Un test qui
  dépend de Windows (DPAPI par `powershell.exe`, chemins) se saute hors Windows (`skip`) ou compare avec `path.sep`.
  Un second job, `ui`, construit l'interface et lance `npm run test:ui` sous `xvfb-run`.
- `.github/workflows/release-app.yml` — deux jobs : `build` (`contents: read`, `actions: read` pour SignPath) puis
  `publish` (seul `contents: write`, n'exécute pas le code du dépôt) ; actions figées par commit, version en
  commentaire. Build de l'installeur et release sur tag `app-vX.Y.Z` (installeur + `.blockmap`, recalculé après la
  signature par `scripts/blockmap.ts` avec le code d'electron-builder), dont le texte vient de
  `CHANGELOG.md`, suivi du français de `CHANGELOG.fr.md` (`changelog.ts --notes`, la CI s'arrête si la version
  manque dans l'un d'eux). Signature par SignPath
  Foundation (gratuite, open source, licence MIT) si le secret `SIGNPATH_API_TOKEN` existe (candidature refusée le
  2026-10-20 faute de visibilité publique du projet, à renouveler plus tard ; installeur non signé d'ici là) : envoi de l'installeur
  (artefact), approbation manuelle sur signpath.io, vérification `Get-AuthenticodeSignature`, puis publication.
  Variables `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG`, `SIGNPATH_SIGNING_POLICY_SLUG` ; configuration
  d'artefact dans `.github/signpath/`. Seul l'installeur est signé (éditeur affiché : SignPath Foundation). La section
  « Politique de signature du code » du README est exigée par SignPath : la garder à jour.
- `build/installer.nsh` — installeur « assisté » (`oneClick: false` : celui « en un clic » affiche la bannière
  SpiderBanner, impossible à styler) qui se comporte comme un installeur en un clic : pour l'utilisateur seul
  (`customInstallMode`), sans page de fin, l'app ouverte à la fin par `customInstall` (avec `--updated` après une mise à
  jour demandée par l'app). Chaque fenêtre est redessinée aux couleurs de l'app : décor de Modern UI caché, textes
  `STATIC` posés à la main, boutons = textes cliquables nsDialogs (survol relevé par minuterie), barre de progression
  plate, barre de titre sombre (DWM), tout mis à l'échelle du DPI. Textes en anglais ou en français selon la langue
  de Windows (`installerLanguages`, `LangString` 1033 / 1036, utilisés en `$(mm…)`). Logo : `build/installer/logo-<n>.bmp`, généré par
  `scripts/generate-installer-images.ts`. Fenêtres : progression « Installation », « Mise à jour » (bleu,
  `Version a → b`, titre de fenêtre « Mise à jour de … »), « Réinstallation », « Retour à une version précédente »
  (orange) ; pages « déjà installé » et « application ouverte » ; désinstalleur : confirmation (Entrée ne désinstalle
  pas) puis progression qui se ferme seule (sa propre `UninstPage instfiles`).
  `customInit` vérifie au lancement si l'app est déjà installée et intacte (`DisplayVersion` du registre + exécutable
  présent) : même version → page Ouvrir / Réinstaller / Annuler ; version installée plus récente → page Ouvrir la vX /
  Installer la vY / Annuler ; plus ancienne → mise à jour sans question. Aucune page avec `/S` ni `--updated`, que
  `appUpdate.ts` passe à l'installeur lors d'une mise à jour demandée par l'app. `mmPackageDir` garde une nouvelle
  installation dans `Programs\<nom du paquet>` (en mode assisté, electron-builder prendrait le nom du produit).
  App ouverte : `customCheckAppRunning` remplace la boîte « … est en cours d'utilisation » d'electron-builder et ses
  appels PowerShell. `mmAppProcesses` repère les processus lancés depuis `$INSTDIR` (Toolhelp +
  `QueryFullProcessImageNameW`) ; fermeture normale (`taskkill` sans `/F`), forcée au bout de 3 s, après accord sur la
  page « application ouverte » (installeur) ou la confirmation (désinstalleur). Avec `--updated`, l'app a 3 s pour se
  fermer d'elle-même.
  L'installeur ne crée pas de raccourci sur le bureau (l'app le propose au premier lancement, réglage
  `shortcutPrompted`) ; la désinstallation retire celui du bureau, sauf lors d'une mise à jour (`isUpdated` : l'ancien
  désinstalleur reçoit toujours `--updated` pendant une réinstallation). `customInstall` redemande à l'Explorateur ses
  icônes (`SHChangeNotify`) : l'ancien désinstalleur l'a fait alors que l'exécutable était absent, et electron-builder
  ne le refait qu'en créant lui-même le raccourci du bureau. `shortcut.ts` le refait aussi après avoir créé un raccourci.

### Conventions de publication

- Dépôt des modpacks configurable (`settings.repo`, défaut `APP_REPO`) ; les mises à jour de l'app (`app-v*`) viennent
  toujours d'`APP_REPO`. Le studio refuse de publier si le rôle n'est pas `publisher` (hors scripts, qui publient d'office).
  Après une publication, la bibliothèque est rechargée pour montrer tout de suite les nouvelles versions.
- Le dossier de travail du studio fait foi : une release `pack-*` sans zip local est supprimée (avec son tag).
  Les suppressions du studio (`deleteVersion`, `deletePack`, `deleteReleases` dans `service.ts`) suivent la même
  règle : GitHub vérifié d'abord, puis zip ou dossier à la corbeille (`trashItem`, fenêtre seulement), puis seules les
  étapes `delete` du plan correspondant sont appliquées (`applyPlan`).
  Seule exception : un modpack ou une version en erreur n'est jamais touché sur GitHub.
- Zip rangé : `<Dossier>-v<N>.zip` (N entier). `pack.json` garde l'`id` (figé), le nom, la description, les notes
  par version et `lastVersion` : un numéro n'est jamais réutilisé ; `profile` (`guid`, `name`) : le profil CurseForge
  source, écrit seulement s'il est connu. Il garde aussi les réglages des versions : les
  exclusions s'appliquent aux zips créés ensuite depuis CurseForge (ou nettoyés avec « Retirer du zip »), jamais à
  un zip déjà publié ; les mods désactivés et `keepPlayerConfigs` passent par le `modpack.json` de toutes les versions.
- Release de modpack : tag `pack-<id>-v<N>`, titre `<nom> v<N>`, fichiers `<id>-<N>.zip` (contenu du dossier
  d'instance, `minecraftinstance.json` à la racine), `modpack.json` (schéma `ModpackManifest`, `author` = propriétaire
  du dépôt, avec `coverSha256`, `modsSignature`, et si besoin `disabledMods` et `keepPlayerConfigs`),
  `cover.(png|jpg|jpeg|webp)` optionnel. Toujours `make_latest: false` (la « latest » reste l'installeur de l'app).
  Un champ ajouté à `MANIFEST_FIELDS` fait renvoyer le `modpack.json` des releases existantes (sans le zip) à la
  publication suivante : c'est ainsi qu'elles ont reçu `modsSignature`. Un champ facultatif ne doit être écrit que
  s'il sert, sinon toutes les releases repartent.
- Le zip publié est celui du publieur : un mod désactivé chez les joueurs y reste actif (le joueur le reçoit
  désactivé par son installeur). L'empreinte des mods du zip reste donc celle du profil du publieur, qui est reconnu.
- Release de l'app : tag `app-v<version>` = version de `package.json`, avec l'installeur `.exe`. Préparer la version
  avec `npm run changelog -- --version <version>` ; le texte de la release (notes anglaises, `---`, mode d'emploi,
  `---`, puis `## Français` avec la même chose en français) est relu par les apps installées pour présenter la mise à jour.
- Chaque instance installée contient `.modding-manager.json` (id, version, `managedEntries`, et depuis la 1.0.5
  `configFiles` et `disabledByDefault`, que `listInstalled` ne transmet pas à la fenêtre) : c'est la source
  de vérité pour savoir ce qui est installé, et la seule qui autorise une mise à jour sur place. Un profil sans
  marqueur reconnu à ses mods (profil d'origine du publieur, zip importé à la main) est seulement signalé : l'app
  n'y écrit jamais, « Installer » crée un profil à part.

### Faits CurseForge vérifiés

- CurseForge écrit le chemin du dossier `Instances` dans ses logs
  (`%LOCALAPPDATA%\Overwolf\Log\Apps\CurseForge\CurseClient\*.json`, « Setting file watcher on instance directory »).
- CurseForge ne relit tous ses profils qu'à son démarrage (constaté sur la version Overwolf) : ouvert, il ne voit pas
  une instance déplacée d'un bloc dans `Instances`, et une mise à jour par échange de dossier la fait disparaître
  (« 404 » dans son interface) ; le relancer règle les deux. Malgré son file watcher, on ignore à quels événements il
  réagit : l'installeur pose `minecraftinstance.json` en dernier puis le réécrit (sans effet prouvé), et la fenêtre
  propose de le relancer.
- Sous Overwolf, l'application CurseForge tourne dans `%LOCALAPPDATA%\Overwolf\ProcessCache\<version>\<uid>\CurseForge.exe`
  (d'après les fiches de processus publiées en ligne, pas encore observé sur un PC).
- Lancer CurseForge alors qu'il tourne déjà remet simplement sa fenêtre au premier plan.
- UID Overwolf de CurseForge : `cchhcaiapeikjbdbpfplgmpobbcdkdaphclbmkbj`.
- Dossiers de profils (version Overwolf, constaté) : `%LOCALAPPDATA%\Overwolf\Curse\GameInstances\groups.json`, tableau
  `{ id, gameId: 432, name, createdAt, updatedAt }`, un seul niveau ; un profil y est rangé par le `groupId` de son
  `minecraftinstance.json` (absent : aucun dossier). `MinecraftGameInstance.json`, à côté (26 Mo), est l'index de
  CurseForge : ne jamais y écrire. Chaque profil a un `guid` stable ; `projectID` ≠ 0 = installation d'un modpack de
  CurseForge. Application autonome : emplacement de `groups.json` supposé (`%APPDATA%\CurseForge\GameInstances`).
- Entrée d'`installedAddons` (constaté) : `addonID`, `name`, `categoryClassID` (6 mod, 12 pack de textures, 6552
  shader ; `categorySection.path` : dossier, par ex. `shaderpacks`), `modFolderPath`, `fileNameOnDisk`, `filePaths`,
  `isEnabled`, `installedFile` (presque le `File` de l'API : `id`, `fileName`, `fileDate`, `fileLength`, `releaseType`,
  `downloadUrl`, `dependencies`, `packageFingerprint` ; mais `gameVersion` au lieu de `gameVersions` et `hashes`
  `{ type, value }` au lieu de `{ algo, value }`), et `latestFile` (dernier fichier connu de CurseForge, même format).
  Écrire une entrée soi-même (phase 4, appliquer une mise à jour) doit reprendre ce format : à vérifier sur une copie.
- Identité d'un profil (constaté) : son `guid` est dans `minecraftinstance.json`, dans le `gameInstanceID` de chaque
  entrée d'`installedAddons`, et dans le fichier caché `.curseclient` (le guid seul, 36 caractères) ; chaque entrée a
  aussi son `instanceID`. Les zips publiés jusqu'à la 1.3.0 contiennent le `.curseclient` du publieur. `instanceIdentity.ts`
  (`applyInstanceGuid`, `writeCurseClientFile` : un fichier caché ne s'ouvre pas en `w` sous Windows, réécrit en `r+`)
  sert à l'installeur et à la copie d'essai ; `.curseclient` est dans `DEFAULT_EXCLUSIONS`. CurseForge ouvert ne voit
  pas un profil créé ou copié (ni son index `MinecraftGameInstance.json`, ni le fichier du profil ne changent).
- Entrées écrites par l'application (essai du 2026-10-11 sur une copie de `Test-mod-LMA`, Fabric API remplacé par une
  version antérieure) : après relance, CurseForge affiche le profil, la version écrite, et propose la mise à jour ; il
  réécrit `minecraftinstance.json` en gardant nos valeurs (`installedFile`, `isFuzzyMatch: false`) et range la copie
  à part de l'original dans son index.
- Publications du propriétaire sur CurseForge (constaté le 2026-10-11, compte `WolfGang_PRoxa`, id 112688113,
  9 modpacks) : fichier `<nom du profil>.zip` (export de CurseForge), nom affiché `<nom>_V<N>.zip` (V0, V1…), notes,
  un pack serveur fait à la main joint à presque chaque version (`<nom> (Server Pack)_V<N>.zip`, `parentProjectFileId`).
  L'export joint peu de fichiers (packs de textures, `.txt` de réglages des shaders, `profileImage/`), jamais `config`.
  API de lecture : `downloadUrl` vide pour ces fichiers ; le serveur de fichiers les sert à
  `https://edge.forgecdn.net/files/<id / 1000>/<id % 1000>/<nom>`.
- Test du serveur (constaté le 2026-10-11) : Fabric 26.3, 3 mods, 14 s téléchargement compris ; Forge 1.20.1, 55 mods,
  79 s dont 19 s d'installation de Forge. Forge démarre même avec deux mods de même identifiant (il en garde un) : un
  doublon est un avertissement, pas une erreur. CurseForge garde les Java de Mojang dans `Install/java/` (gamma 17,
  delta 21, epsilon 25…).
- Mod désactivé (constaté sur les profils du PC du propriétaire) : fichier `x.jar.disabled` dans `mods` ; dans
  `installedAddons`, l'entrée du mod a `isEnabled: false`, et son `fileNameOnDisk` et ses `filePaths` prennent
  `.disabled` ; `installedFile.fileName` et `installedFile.fileNameOnDisk` gardent le nom d'origine. Le projet
  CurseForge d'un mod est `addonID`. Un profil peut contenir un `.jar.disabled` dont l'entrée dit encore
  `isEnabled: true` (vu sur un profil) : `readModStates` se fie au nom du fichier.

### Pièges connus

- **Changement d'identité en 2.0.0** (avant : « Modpack Manager » de la 1.9.0 à la 1.9.x, et « Modpack Downloader »
  jusqu'à la 1.8, sous le nom affiché « Modpack Manager ») : `appId` et `APP_USER_MODEL_ID`
  `com.wolfgangproxa.moddingmanager` (avant `…modpackmanager`, puis `…modpackdownloader`), paquet et dossier
  d'installation `Programs\minecraft-modding-manager`, exécutable `Modding Manager.exe`, `userData`
  `%APPDATA%\Modding Manager` (fixé dans `index.ts`), données locales `%LOCALAPPDATA%\Modding Manager` (tests),
  marqueur `.modding-manager.json`, dossiers temporaires `modding-manager` (`APP_TEMP_DIR`), tâche planifiée
  `Modding Manager - mises a jour des modpacks`, serveur MCP `modding-manager`, dépôt `minecraft-modding-manager`
  (GitHub redirige les anciennes adresses, que lisent les apps d'avant la 2.0.0). Les identités précédentes sont
  décrites dans `src/shared/previousIdentity.ts` (`PREVIOUS_IDENTITIES`, la plus récente d'abord, et
  `PREVIOUS_PRODUCT` : ce qu'elles partageaient) et reprises une fois : l'installeur trouve l'ancienne app
  (`mmFindPrevious` : entrée « Applications installées » du même éditeur dont le nom commence par
  `MM_PREVIOUS_PRODUCT_NAME`, autre clé), la ferme et la désinstalle sur place avec `--updated`
  (`mmUninstallPrevious`) avant de poser ses fichiers ; au lancement, `migrateDataDir` et `migrateLocalDataDir`
  (core) déplacent les dossiers des données (aussi pour les commandes), `readInstanceMarker` renomme le marqueur d'un
  profil en le lisant, `currentRepoName` remplace l'ancien nom du dépôt dans les réglages, et
  `migratePreviousInstallation` (main, une fois : `previous-identity-2.done`, pas `previous-identity.done` venu de la
  1.9.0 avec le dossier des données) redirige raccourcis (celui du bureau prend le nouveau nom), épingles, tâche
  planifiée (remplacée par celle du nouveau nom) et connexion de Claude Code (`reconnectPrevious` : l'ancien serveur
  MCP est retiré). Déplacements et renommages seulement depuis l'app installée
  (`enablePreviousIdentityMigration(app.isPackaged)`, ou `app.asar` pour les commandes) : en développement, l'app
  installée, peut-être encore ancienne, se sert des mêmes fichiers, et l'ancien nom est seulement lu. Une identité se
  retire de la liste quand plus personne ne l'a. Ne jamais tester ces migrations avec les vrais noms : compiler sous
  une identité de test avec `PREVIOUS_IDENTITIES`, `PREVIOUS_PRODUCT` et `APP_NAME` modifiés le temps du build (sinon
  le vrai dossier des données et les vrais raccourcis seraient déplacés). La graine des mondes de test reste
  `modpack-manager`, pour que les tests restent comparables.

- Une notification d'Electron non packagé (passage `--maintenance` lancé depuis le dépôt) crée dans le menu Démarrer
  `Electron.lnk` vers `node_modules\electron\dist\electron.exe`, avec l'identifiant Windows de l'app (constaté le
  2026-10-11) : Windows prenait alors l'icône d'Electron pour l'app installée dans la barre des tâches. D'où
  `WINDOWS_APP_ID` (`shortcut.ts`) : `APP_USER_MODEL_ID` une fois packagée, suivi de `.dev` en développement. Après
  un tel essai, mettre `Electron.lnk` à la corbeille.
- Politique de sécurité (CSP) : celle de `src/renderer/index.html` est celle de l'app compilée (`script-src 'self'`,
  `connect-src 'self'`, images `https:`, `data:`, `studio-media:`) ; le plugin `devContentSecurityPolicy`
  (`electron.vite.config.ts`) l'assouplit pour le seul serveur de développement. Dans `out/`, une image d'un faux
  serveur `http://` ne s'affiche donc pas.
- L'extension VS Code définit `ELECTRON_RUN_AS_NODE=1` : Electron démarre alors comme Node et plante
  (`app` undefined). Retirer cette variable pour lancer l'app depuis un outil.
- npm 11 n'exécute que les scripts d'install listés dans `allowScripts` (package.json). Electron télécharge son binaire
  au premier lancement.
- TypeScript est épinglé en 6.x (la 7 est le compilateur natif, pas encore validé ici). archiver 8 est en ESM
  (exports nommés `ZipArchive`). lucide-react v1 n'a plus d'icônes de marques. Tailwind v4 : `px-0!`, `bg-linear-to-r`.
- Tester sans CurseForge : `test/support/fakeCurseForge.ts` (clé `cle-de-test`, jeton `jeton-de-test`) et
  `setCurseForgeApiOverride` / `MM_CURSEFORGE_API`.
- Tester sans GitHub : `test/support/fakeGitHub.ts` (releases en mémoire : lecture anonyme, écriture avec jeton,
  `upload_url` et téléchargement d'asset par redirection vers lui-même) et
  `MM_GITHUB_API=http://127.0.0.1:<port>/repos/o/r` (`setGitHubApiOverride` dans un test ; `GITHUB_TOKEN=x` pour
  le studio et les commandes). La surcharge est ignorée dans l'app packagée et par le cli.js d'`app.asar`.
- Binaire Electron absent (script d'install bloqué par npm 11) : `node -e "require('electron')"` le télécharge.
- Piloter l'app en test : Playwright `_electron` (installé hors du dépôt). `--user-data-dir=<dossier>` isole ses
  données (réglages, jeton, cache) et son verrou d'instance ; `APPDATA=<dossier>` isole ce que lisent les scripts.
  Mettre un dossier `Instances` de test pour ne pas toucher au vrai CurseForge.
- Dans Git Bash, `python3` est le raccourci du Microsoft Store : utiliser `python`.
- Lucide v1 : pas d'icône GitHub (marques retirées) ; `Avatar` charge `https://github.com/<compte>.png`.
- Tester un raccourci sans toucher au vrai bureau : `app.evaluate(({ app }, d) => app.setPath('desktop', d), dossier)`
  via Playwright.
- `Cover` : le visuel de remplacement ne doit pas cumuler `relative` et le positionnement passé en `className`
  (`absolute inset-0`), sinon il ne remplit pas son cadre. Une image loin du 16:9 (rapport hors de 1,6–2) est réduite
  (`object-contain`) sur un fond flou tiré d'elle-même, calée à droite dans le héros (`align="right"`).
- Tester l'installeur sans toucher à l'installation réelle : le compiler sous une autre identité
  (`npx electron-builder --win --publish never -c.appId=com.wolfgangproxa.mmtest -c.productName="MM Test"`
  `-c.extraMetadata.name=mm-test -c.extraMetadata.productName="MM Test" -c.nsis.shortcutName="MM Test"`
  `-c.directories.output=<dossier>`, plus `-c.extraMetadata.version=1.0.1` pour une autre version) : autre dossier
  d'installation (`Programs\mm-test`), autres clés de registre. Le `userData` vient d'`APP_NAME`, pas du nom du
  produit : pour ne pas toucher au vrai `%APPDATA%\Modding Manager`, changer `APP_NAME` le temps du build (« MM Test »,
  qui nomme aussi la valeur de démarrage de la clé Run, et
  `-c.executableName` pour ne pas viser les vrais raccourcis), puis supprimer son dossier. Désinstaller ensuite avec
  `"Uninstall <exécutable>.exe" /currentuser /S`. Depuis PowerShell, mettre chaque
  argument `-c.…` entier entre guillemets (`"-c.productName=MM Test"`), sinon il est coupé au premier point.
  Les boutons des pages (textes nsDialogs) se cliquent en envoyant `WM_COMMAND` (`STN_CLICKED`, identifiant du texte)
  à leur dialogue ; les captures se font par `PrintWindow`. Le désinstalleur se recopie dans `%TEMP%` et s'y relance :
  suivre ses fenêtres par leur titre. La langue de l'installeur suit celle de Windows : pour voir l'autre, changer la
  langue d'affichage de Windows.
- NSIS (installeur assisté) : un `Quit` lancé depuis un clic nsDialogs (`NSD_OnClick`) reste sans effet ; le clic
  poste « Suivant » (`MM_NEXT`) et la fonction de sortie de la page agit. La page « pour qui installer »
  d'electron-builder (`PAGE_INSTALL_MODE`, jamais montrée) consomme les `MUI_PAGE_CUSTOMFUNCTION_*` définis avant elle
  (d'où la propre `UninstPage instfiles` du désinstalleur) et recalcule `$INSTDIR` à son entrée (d'où `mmPackageDir`
  refait par la page suivante). `SetCtlColors` n'accepte que des couleurs écrites en dur ; l'espace avant un `:` s'écrit
  `${U+00A0}` (insécable), sinon le `:` peut passer seul à la ligne. PowerShell prend l'apostrophe typographique `’`
  pour un délimiteur de chaîne.
- Depuis Git Bash, un argument `/S` est converti en chemin : lancer l'installeur silencieux depuis PowerShell.
- Fenêtre réduite au lancement : lancée par l'Explorateur (entrée de démarrage, `ExecShellAsUser` de l'installeur,
  `Start-Process`), le premier affichage d'une fenêtre suit la façon dont il l'a lancée (`STARTUPINFO` : normale) et
  ignore `minimize()` ; d'où le second `minimize()`. Playwright ne le montre pas (il lance sans `STARTUPINFO`) :
  vérifier avec `Start-Process` et `IsIconic`.
- `app.getLoginItemSettings` (Electron 44) ne liste pas une valeur Run écrite sous un nom choisi (`name`) :
  `launchItems` vide, `openAtLogin` faux. D'où la lecture par `reg query`.
- Faux installeur pour essayer la mise à jour : un exécutable 32 bits sans manifeste dont le nom contient « Setup »
  est pris pour un installeur à élever (détection d'installeur de Windows) : `spawn … EACCES`. Lui donner un
  manifeste `asInvoker` (le vrai installeur NSIS en a un).
  Un exécutable de l'app lancé depuis un outil hérite d'`ELECTRON_RUN_AS_NODE` (pas de fenêtre) : retirer la variable.
- L'installeur est compilé avec `-INPUTCHARSET UTF8` : les messages accentués d'`installer.nsh` s'écrivent en UTF-8.
  Les avertissements NSIS font échouer le build (variable ou étiquette inutilisée…). Chaque texte est un
  `LangString` en anglais (1033) et en français (1036), vérifié par `test/i18n.test.ts`.
- Compiler l'installeur hors de Windows : wine peut planter (« free(): invalid pointer ») ; electron-builder n'en a
  besoin que pour extraire le désinstalleur. Un faux `wine` en tête du `PATH` qui appelle `UninstallerReader.exec` de
  `app-builder-lib/out/targets/nsis/nsisUtil` suffit, avec `-c.win.signAndEditExecutable=false`.
- GitHub CLI garde son jeton dans le trousseau de Windows : `GH_CONFIG_DIR` vide ne suffit pas à simuler « aucun
  compte ». Pour tester sans compte, retirer `GitHub CLI` du `PATH` du processus (et `GITHUB_TOKEN`, `GH_TOKEN`).
- Netlify, offre gratuite : une variable d'environnement créée avec une portée choisie est refusée sans erreur (la
  liste reste vide). Marquée « secrète » depuis l'interface, elle fonctionne. Redéployer pour qu'elle soit prise en
  compte.
- Tester le relais hors ligne : charger ses fonctions avec `node` (`globalThis.Netlify = { env: { get } }`), et
  pointer `GITHUB_API_URL`, `RESEND_API_URL` et `ROUTINE_FIRE_URL` vers un faux serveur local qui modélise commits,
  arbres et branches. Avant un essai réel, `RemoteTrigger run` sur la routine vérifie que sa configuration est
  acceptée (sans demande, la session ne fait rien).
- Routine de correction : son `environment_id` doit être un identifiant d'environnement réel (`env_…`), pas
  `default`, sinon elle refuse de démarrer (`session_config_rejected`).
- Quota GitHub sans connexion : 60 lectures par heure et par adresse IP, et les réponses 304 (ETag) comptent aussi.
  Les vérifications automatiques (jusqu'à chaque minute) passent par le flux `releases.atom` (github.ts) : ne jamais
  y lire l'API directement. Le conteneur cloud et la VM du PC ne joignent pas github.com (proxy) : flux non essayé
  depuis une session.
- Les assets de release exposent `digest` (`sha256:…`) même en lecture anonyme, et `state` (`uploaded` une fois
  l'envoi terminé).
- `child_process.spawn` signale certaines erreurs par l'événement `error` (fichier absent, accès refusé) et lève les
  autres tout de suite (exécutable invalide : `spawn UNKNOWN`) : gérer les deux.
- Tester la relance de CurseForge hors Windows : `process.platform` forcé à `win32` avant d'importer `curseforge.ts`
  (avec tsx), et de faux `powershell.exe`, `taskkill` et `reg` en tête du `PATH` ; `LOCALAPPDATA` pointe vers un
  dossier où `Programs\CurseForge Windows\CurseForge.exe` est un script.
- react-markdown (micromark) encode les caractères non ASCII des liens : `#d%C3%A9j%C3%A0`. `splitHref` décode chemin
  et ancre. En test Playwright, `innerText` applique `text-transform` (pastilles et titres en majuscules).
- Tester l'aide ou les nouveautés : faux serveur avec des releases `app-v*` plus récentes que `package.json`, dont le
  texte suit le format de la CI, et `lastRunVersion` plus ancien dans `settings.json` pour simuler une mise à jour.
- Tester la mise à jour de l'app de bout en bout : deux installeurs sous l'identité de test (une version ancienne,
  une récente), la récente servie par le faux serveur comme asset `.exe` d'une release `app-v<version>`. L'app
  packagée ignorant `MM_GITHUB_API`, compiler l'ancienne avec `setGitHubApiOverride(process.env.MM_GITHUB_API)`
  le temps du build (à retirer aussitôt, ne jamais committer). Ne jamais cliquer « Mettre à jour » dans une app de
  test branchée sur le vrai GitHub : elle lancerait le vrai installeur, qui remplace l'installation réelle.
- Tests : `npm test` (`test/*.test.ts`, lancés par `npm run build`, donc par la CI). Le moteur (`src/core`) se teste
  sur des dossiers temporaires (`test/support/fixtures.ts` : fausses instances CurseForge) ; un test qui lit les
  réglages appelle `useSettingsFile` sur un fichier temporaire. `installer.ts` (Electron) se teste dans l'app, avec
  Playwright. Le serveur MCP se teste par le client du SDK (`StdioClientTransport`, `node --import tsx`).
- Tester `mpm.cmd` et le serveur MCP de l'app compilée sans l'installer : `npx electron-builder --win --dir -c.directories.output=<dossier>`
  puis `<dossier>\win-unpacked\mpm.cmd status`. Ne pas tester « Connecter » depuis
  l'app de développement : il inscrirait dans la configuration Claude Code de l'utilisateur un chemin de dev
  (`claude mcp add --scope project` dans un dossier temporaire pour essayer, puis supprimer le dossier).
- Tester les réglages des versions de bout en bout : app compilée (`out/`), `--user-data-dir`, réglages publieur avec
  `instancesDir` de test (le profil source du publieur y est aussi), faux GitHub en écriture, `GITHUB_TOKEN=x`,
  `APPDATA` isolé ; Studio (créer, régler, publier) puis Bibliothèque (installer, simuler les choix du joueur dans le
  profil, mettre à jour). Attendre un élément de la fenêtre de dialogue, pas un texte de la page : le nom d'un profil
  figure aussi sur la carte du modpack.
- archiver : `append(flux)` branche aussitôt la source sur un PassThrough. Pour recopier un zip entrée par entrée,
  ajouter une entrée à la fois (attendre l'événement `entry`), sinon tous les flux du zip source s'ouvrent ensemble.
