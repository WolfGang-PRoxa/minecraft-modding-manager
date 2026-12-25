# Historique des versions

[English](CHANGELOG.md)

Toutes les évolutions notables de Modding Manager (Modpack Manager jusqu’à la 1.9, Modpack Downloader jusqu’à la
1.0.5), de la plus récente à la plus ancienne. L’application affiche le même historique dans **Aide → Nouveautés**.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Pour tenir ce fichier à jour, voir
[Suivi des changements](docs/fr/development.md#suivi-des-changements).

## [Non publié]

### Ajouts

- Les parties de test d’un modpack se jouent **en arrière-plan** : les fenêtres de Minecraft sont cachées, fenêtres
  d’erreur comprises, au lieu de s’ouvrir derrière les autres. **En arrière-plan**, coché à côté du nombre de joueurs, peut
  se décocher ; le choix est gardé pour chaque modpack et vaut aussi pour les mises à jour automatiques de la nuit. Dans
  `mpm` : `packs settings --no-background-tests`, ou `tests players --no-background` pour un seul test.

## [2.10.0] - 2026-12-21

### Ajouts

- **Paramètres → Apparence → Selon Windows** : l’application suit le mode clair ou sombre de Windows, et change
  d’elle-même quand Windows change de mode. Deux menus choisissent le style de chaque mode (**Neige** et **Herbe** au
  départ, styles personnalisés compris). C’est le choix d’une nouvelle installation ; une installation existante garde
  son style.
- Raccourcis clavier `Ctrl` + `,` (ouvrir ou fermer les paramètres) et `Ctrl` + `W` (fermer la fenêtre, l’application
  continue en arrière-plan), listés avec les autres dans **Aide → Paramètres → Raccourcis clavier**.
- Un journal d’erreurs, `logs\modding-manager.log` dans le dossier des données de l’application : les erreurs
  imprévues de l’application et de sa fenêtre, et les actions qui ont échoué, avec la date et la version, sans aucun
  jeton ni nom de dossier personnel. **Paramètres → À propos → Ouvrir le journal** l’ouvre, et **Signaler un
  problème** peut en joindre les dernières lignes (coché par défaut).

### Améliorations

- La fenêtre occupe toute la place sur grand écran : les paramètres se répartissent sur des colonnes qui suivent la
  largeur de la fenêtre (jusqu’à quatre sur un écran 1440p) au lieu d’une boîte au milieu, les pages de l’aide sont
  mises en page en sections sur plusieurs colonnes, et le Studio, la Bibliothèque et les volets latéraux s’élargissent
  avec la fenêtre.

## [2.9.0] - 2026-12-12

### Ajouts

- **Paramètres → Soutien**, pour le propriétaire des applications WolfGang-PRoxa seulement (reconnu par son compte
  GitHub) : masque le bouton **Offrir un café**, dans cette application et dans les autres applications du
  développeur sur le même PC. Pour tous les autres, le bouton reste.

## [2.8.0] - 2026-12-12

<!-- 10ad44e a73b083 e1dbee1 1a8cf98 c53bd11 4e65340 f6cf895 ac95d50 -->

### Ajouts

- L’application est désormais en anglais par défaut, et en français : toute la fenêtre, le Studio, les notifications,
  les menus et les messages d’erreur. Au premier lancement, une nouvelle installation demande la langue (le français
  est proposé quand Windows est en français) ; une installation existante reste en français sans rien demander. La
  langue se change à tout moment dans **Paramètres → Langue**, sans redémarrer.
- Aide intégrée en anglais et en français, dans la langue de l’application ; changer de langue garde la même page
  ouverte. Les **Nouveautés** et les notes d’une mise à jour disponible s’affichent aussi dans la langue de
  l’application.
- L’installeur et le désinstalleur sont en anglais ou en français, selon la langue de Windows.
- `mpm` et la connexion à Claude Code en anglais et en français : les messages suivent la langue de l’application, et
  Claude y répond dans cette langue. `mpm organize` et `mpm publish` remplacent `mpm ranger` et `mpm publier`, qui
  fonctionnent toujours.

### Améliorations

- Signalement d’un problème : les titres de l’issue créée sont en anglais, quelle que soit la langue de l’application.
- Les notes des releases sur GitHub commencent par l’anglais, suivi du français.

### Corrections

- Test avec des joueurs : une erreur réseau d’un mod juste avant la connexion ne fait plus relancer puis abandonner
  un joueur qui vient de rejoindre le serveur.

## [2.7.0] - 2026-11-28

### Ajouts

- Calendrier des mises à jour automatiques de chaque modpack, entièrement réglable dans ses **Réglages** : tous les
  N jours, toutes les N semaines aux jours choisis ou tous les N mois, à l’heure voulue, sur une période ; un passage
  se retire d’un jour ou s’ajoute à un jour et une heure précis, directement sur le mois affiché. Un modpack à la
  demande peut aussi recevoir des passages ajoutés un par un. Les anciens rythmes deviennent des calendriers (chaque
  lundi, un lundi sur deux, le 1er du mois, à 4 h).
- **Calendrier** dans **Mes contenus** : tous les passages prévus de tous les modpacks, mois par mois, avec le dernier
  passage de chacun. Un passage se déplace en le glissant sur un autre jour ; un clic sur un jour permet de déplacer,
  retirer, rétablir ou ajouter un passage, et chaque calendrier s’y règle aussi. Commande `maintenance calendar`, et
  `maintenance configure` règle le calendrier.

### Améliorations

- La tâche planifiée passe aux heures des calendriers des modpacks, qu’elle suit d’elle-même : plus d’heure unique à
  régler dans **Paramètres → Mises à jour automatiques**. Un modpack dont le tour vient pendant un passage est passé
  dans la foulée.
- Supprimer une version (ou un modpack, ou des releases restées sur GitHub) ne bloque plus l’application : une fois
  la suppression confirmée, la fenêtre se ferme et la suppression continue en arrière-plan, suivie dans l’encart en
  bas à droite comme une publication. Son résultat arrive en notification ; un échec reste affiché jusqu’à ce qu’il
  soit fermé.
- Mises à jour automatiques : un modpack laissé de côté parce qu’un essai attend ta décision est rappelé dans la
  notification du passage, au lieu d’être sauté sans prévenir.

### Corrections

- Test avec des joueurs : un mod marqué « Client » sur CurseForge alors que le serveur en a besoin (The Man From The
  Fog, par exemple) faisait refuser les joueurs. Le test est refait une fois avec ce mod sur le serveur.
- Test avec des joueurs : un joueur dont la connexion échoue pendant que le serveur accueille l’autre ne reste plus
  10 minutes sur l’écran de déconnexion avant d’échouer : son jeu est relancé une fois.

## [2.6.0] - 2026-11-21

### Ajouts

- Mise à jour automatique des modpacks : une nouvelle version d’un modpack installé s’installe d’elle-même, fenêtre
  ouverte ou fermée, en gardant mondes et réglages comme avec **Mettre à jour**. Jamais pendant une partie lancée avec
  ce modpack, et CurseForge n’est pas ouvert pour autant ; une notification annonce la nouvelle version. Un joueur
  revenu exprès à une version précédente la garde. Activée par défaut, elle se désactive dans **Paramètres →
  Démarrage et mises à jour**.
- Fréquence des vérifications réglable dans **Paramètres → Démarrage et mises à jour**, de chaque minute à toutes les
  6 heures : les modpacks publiés (toutes les 5 minutes par défaut, au lieu de 30) et les nouvelles versions de
  l’application (toutes les 10 minutes par défaut, au lieu de 6 heures en arrière-plan).

### Améliorations

- Vérifications plus légères : l’application lit d’abord le flux des releases de GitHub, qui ne compte pas dans la
  limite de 60 lectures par heure, et ne relit la liste complète que s’il a changé (ou toutes les 30 minutes). Des
  vérifications fréquentes n’atteignent donc pas cette limite.

## [2.5.0] - 2026-11-17

### Ajouts

- Mises à jour des mods : un fichier que son auteur réserve au téléchargement depuis CurseForge n’est plus laissé de
  côté. L’application le prend sur le site de CurseForge, comme depuis un navigateur, dans une fenêtre cachée, et ne
  le garde que si son empreinte est celle publiée. Les mises à jour automatiques en profitent aussi.

### Corrections

- Mises à jour automatiques : une mise à jour qui a passé les tests mais n’a pas pu être reportée dans le profil
  (CurseForge qui ne se ferme pas, relancé aussitôt par Overwolf) reste à valider, avec la raison, au lieu de compter
  comme un échec.
- Mises à jour automatiques : une mise à jour qui a besoin d’un mod impossible à télécharger n’est plus appliquée à
  l’essai, où elle empêchait le jeu de démarrer ; elle reste à faire dans CurseForge.
- Mises à jour automatiques : quand la partie de test échoue aussi sur le profil d’origine, les mises à jour ne sont
  plus tenues pour responsables : seul le serveur les départage, et la publication automatique attend une validation.
- Test avec des joueurs : les profils sous Forge 47.4.28 (et toute version dont CurseForge n’a pas encore préparé le
  jeu) ne plantent plus avant de rejoindre la partie (« Modules minecraft and _1._20._1 export package… »).
- Claude dans la boucle : une analyse d’échec qui n’aboutit pas (Claude Code introuvable, connexion expirée, délai
  dépassé…) affiche **Analyse impossible** avec la raison, notée aussi dans le journal, au lieu de disparaître sans
  trace.
- Studio : l’entrée **Tous mes modpacks** devient **Tous mes contenus**, et le titre **Mes modpacks** devient **Mes
  contenus** : ils montrent aussi les mods, packs de ressources, shaders et plugins.
- Paramètres : les colonnes sont équilibrées et finissent à la même hauteur, au lieu de laisser les dernières sections
  s’empiler dans la première. Seul le contenu défile : la barre de défilement ne déborde plus sur les angles arrondis
  de la fenêtre, et le titre reste visible.

## [2.4.1] - 2026-11-16

### Corrections

- L’icône de l’application dans la zone de notification (et dans le menu des icônes cachées) montre de nouveau son
  logo, au lieu de l’icône générique de Windows qui la rendait méconnaissable.

## [2.4.0] - 2026-11-13

### Ajouts

- **Paramètres → Fenêtre à l’ouverture** : la fenêtre s’ouvre en grand (par défaut) ou à la taille et à la position
  choisies sur un plan des écrans, au lancement comme quand on la rouvre depuis l’arrière-plan.

### Améliorations

- Fermer la fenêtre ne quitte plus l’application : elle continue en arrière-plan, avec son icône dans la zone de
  notification (en bas à droite de l’écran), et se rouvre aussitôt d’un clic sur cette icône, depuis le menu Démarrer
  ou son raccourci. Pour la quitter : clic droit sur l’icône, puis **Quitter Modding Manager**.
- Lancée avec Windows, l’application démarre désormais en arrière-plan, sans fenêtre. **Paramètres → Démarrage et
  mises à jour → Ouvrir la fenêtre au démarrage** rétablit l’ouverture réduite dans la barre des tâches.
- Comme elle ne se ferme plus, l’application vérifie aussi ses mises à jour toutes les 6 heures et au réveil du PC :
  une nouvelle version s’installe d’elle-même pendant qu’elle tourne en arrière-plan, sans jamais interrompre une
  fenêtre ouverte ni une opération en cours. Le réglage devient **Se mettre à jour automatiquement**.

### Corrections

- Studio : un modpack réglé sur une fréquence de mises à jour n’annonce plus de « prochaine » date tant que la tâche
  planifiée de Windows n’existe pas, puisque rien ne se lancerait. Sa carte dit **Pas de tâche planifiée : rien ne se
  lancera seul**, avec **Activer la tâche**, qui ouvre le réglage dans les paramètres. La fenêtre de réglages du
  modpack et `mpm maintenance status` le signalent aussi.

## [2.3.2] - 2026-11-11

### Améliorations

- Studio : les versions d’un mod qui ne diffèrent que par ce qui suit un `+` (`1.0.0+26.3-fabric`,
  `1.0.0+1.21.5-forge`…, une par jar et par version de Minecraft) sont rangées sur une seule ligne, « Version 1.0.0 »,
  avec tous leurs jars. Ses pastilles comptent les versions déjà en ligne, **Notes** écrit les mêmes notes pour toutes,
  et un seul bouton publie sur CurseForge ou Modrinth celles qui n’y sont pas encore, l’une après l’autre. Chaque jar
  reste une version à part sur Modrinth, et elles se publient dans n’importe quel ordre.

- Les mises à jour de l’application ne téléchargent plus que les parties de l’installeur qui ont changé, souvent
  quelques mégaoctets au lieu de l’installeur entier. L’application garde pour cela l’installeur de la version
  installée. Cela vaut à partir de la mise à jour qui suivra celle-ci : celle-ci est encore téléchargée en entier.

### Corrections

- Studio : un mod NeoForge pour Minecraft 1.20.4 ou plus ancien (fichier `mods.toml` qui dépend de NeoForge, seul ou à
  côté de `neoforge.mods.toml`) n’est plus pris pour un mod Forge : il est publié sous NeoForge seulement sur
  CurseForge et Modrinth.

## [2.3.1] - 2026-11-04

### Améliorations

- Studio : une fois **Publier** cliqué, vers GitHub, CurseForge, Modrinth ou Hangar, la fenêtre se ferme et l’envoi
  continue en arrière-plan. L’application reste utilisable pendant ce temps : un encart en bas à droite suit l’envoi
  dans toutes les vues (**Détails** et **Arrêter** pour GitHub), et une notification annonce la fin. Un échec reste
  affiché jusqu’à ce qu’il soit fermé.
- Fermer l’application pendant une publication demande d’abord une confirmation, au lieu de l’interrompre aussitôt.

## [2.3.0] - 2026-10-26

### Ajouts

- L’application se lance au démarrage de Windows, réduite dans la barre des tâches. Un clic sur son icône l’ouvre en
  grand. Désactivable dans **Paramètres → Démarrage et mises à jour → Lancer avec Windows**.
- Une nouvelle version de l’application s’installe d’elle-même à son démarrage, puis l’application redémarre.
  Désactivable dans **Paramètres → Démarrage et mises à jour → Se mettre à jour au démarrage** : la mise à jour reste
  alors proposée en haut de la fenêtre.

## [2.2.1] - 2026-10-26

### Améliorations

- Studio : le dossier qui contient modpacks, mods, packs de ressources, shaders et plugins s’appelle désormais le
  **dossier des contenus**, et le dossier proposé par défaut devient `C:\Users\<nom>\Modding Manager` (au lieu de
  `Modpacks`). Un dossier déjà choisi ne change pas ; il se renomme ou se remplace dans **Paramètres → Dossier des
  contenus**.

## [2.2.0] - 2026-10-26

### Corrections

- Studio : un pack de ressources ou un shader s’envoie de nouveau sur CurseForge. L’envoi échouait avec « Invalid game
  version ID » : l’application le marquait `Client`, ce que CurseForge refuse sur ces projets.

## [2.1.0] - 2026-10-26

### Ajouts

- Studio : les mods, packs de ressources, shaders, plugins et modpacks sans profil se rangent dans des **groupes**,
  des sous-dossiers repliables de la colonne de gauche. Le groupe se donne dans **Infos et image** (champ **Groupe**),
  ou par la commande `packs group`. Rien ne bouge sur le disque ni chez les joueurs.

### Corrections

- Studio : un modpack, un contenu ou une version dont le nom a un accent ou un tiret long (« Lumière »,
  « MA3D – Plants ») se supprime de nouveau : sa mise à la corbeille échouait avec « introuvable ».

## [2.0.0] - 2026-10-24

<!-- moteur des mods, décrit avec leur interface : b49e265 -->

### Ajouts

- Studio : les **mods** du publieur se publient comme ses modpacks. **Nouveau contenu** part du dossier où le projet
  du mod dépose ses jars, qui reste lié : ses nouvelles versions s’y repèrent et s’importent en un clic. Chaque
  version devient une release GitHub, et s’envoie sur CurseForge avec sa version de Minecraft, son chargeur et ses
  dépendances. Aussi depuis le terminal et Claude Code (commandes `content`).
- Studio : les **plugins** de serveur (Paper, Spigot, Bukkit, Purpur, Folia) se publient aussi, depuis le dossier où
  leur projet dépose ses jars, sur GitHub, Modrinth et **Hangar** (clé dans Paramètres → **Compte Hangar** ;
  commandes `hangar`).
- Bibliothèque : les **mods**, **packs de ressources** et **shaders** publiés s’affichent sous les modpacks. Ils
  s’ajoutent en un clic aux profils installés par l’application, où ils restent quand le modpack se met à jour ; une
  autre version s’installe ou se retire depuis leur fiche.
- Studio : les **packs de ressources** et les **shaders** se publient aussi, depuis le dossier du pack en cours de
  création (zippé à chaque version) ou depuis des zips. Les versions de Minecraft d’un pack de ressources sont lues
  dans son `pack.mcmeta` ; celles d’un shader se donnent à la main.
- Studio : les mods se publient aussi sur **Modrinth**, avec un jeton enregistré dans Paramètres → **Compte Modrinth**
  (commandes `modrinth`).
- Paramètres → **Apparence** : six styles de couleurs au choix (dont **Neige**, un style clair, et **Contraste
  élevé**), et des styles personnalisés à créer soi-même : couleurs du fond, du texte et de l’accent, angles, police
  des titres, animations et effets de flou, avec un aperçu.
- La taille de l’interface se règle de 80 % à 150 %, dans Paramètres → Apparence ou avec `Ctrl` + `+`, `Ctrl` + `-` et
  `Ctrl` + `0`.

### Améliorations

- L’application s’appelle désormais **Modding Manager** : elle gère maintenant aussi les mods, les packs de
  ressources, les shaders et les plugins. La mise à jour reprend tout d’elle-même, sans rien demander : réglages,
  connexions, résultats des tests, modpacks installés, raccourci du bureau et épingles, et pour un publieur, les mises
  à jour automatiques et la connexion à Claude Code (voir
  [Passage à la 2.0.0](docs/fr/app-updates.md#passage-à-la-200)). Son dépôt devient
  `WolfGang-PRoxa/minecraft-modding-manager` (l’ancienne adresse redirige vers lui).
- Paramètres : la fenêtre est plus large et range ses sections côte à côte, en deux colonnes, ou trois pour un
  publieur sur un grand écran. Il n’y a plus besoin de la faire défiler pour tout voir.

## [1.9.3] - 2026-10-20

<!-- relais du mainteneur, sans effet dans l’application : aa93f74 2f35a2d 2d8faaf -->

### Corrections

- Studio, mises à jour automatiques : une mise à jour en attente dont l’essai a été gardé ou abandonné ailleurs
  (mises à jour du profil, terminal, Claude) ne reste plus affichée sur la carte du modpack. Avant, sa section ne
  pouvait plus être retirée : **Abandonner** et **Valider quand même** échouaient faute d’essai.

## [1.9.2] - 2026-10-20

<!-- relais du mainteneur, sans effet dans l’application : b983e05 -->

### Ajouts

- Un avertissement rappelle, au moment de suivre un autre dépôt que celui par défaut, qu’un modpack contient du code
  qui s’exécute pendant une partie : ne suivre que le dépôt d’une personne de confiance.

### Sécurité

- Un modpack dont l’empreinte n’est pas connue n’est plus installé, et une mise à jour de l’application dont GitHub
  ne donne pas l’empreinte n’est plus téléchargée : rien ne prouverait que le fichier reçu est celui publié.
- Les boutons **Ouvrir** n’ouvrent plus que des dossiers, jamais un fichier ou un programme.
- La fenêtre de l’application refuse caméra, micro, position et autres permissions (seule la copie dans le
  presse-papiers reste permise), et n’exécute plus aucun script écrit dans la page.
- Studio : les installeurs de Forge et de NeoForge des tests de serveur sont comparés à l’empreinte publiée par leur
  site, et un mod sans empreinte sur CurseForge n’est plus mis à jour par l’application.
- Mise à jour du SDK MCP utilisé par la connexion à Claude Code.

## [1.9.1] - 2026-10-20

### Améliorations

- L’aide est réécrite sur un ton neutre, sans tutoiement, et plusieurs pages sont précisées (tests d’une version
  avant publication, raccourci recréé après le passage à la 1.9.0).
- La présentation du projet sur GitHub existe désormais en anglais (affichée par défaut) et en français.

## [1.9.0] - 2026-10-20

### Améliorations

- L’application prend partout le nom **Modpack Manager** : exécutable `Modpack Manager.exe`, installée dans
  `Programs\minecraft-modpack-manager`, données dans `%APPDATA%\Modpack Manager`, dépôt
  `WolfGang-PRoxa/minecraft-modpack-manager`. La mise à jour reprend tout d’elle-même : l’ancienne application est
  retirée, tes réglages, ta connexion GitHub et tes modpacks installés sont gardés, et tes raccourcis, tes épingles de
  la barre des tâches, la tâche planifiée et la connexion à Claude Code lancent la nouvelle (voir
  [Passage à la 1.9.0](docs/fr/app-updates.md#passage-à-la-200)).
- La page **Confidentialité et sécurité** de l’aide liste tous les services que l’application contacte, et quand.

## [1.8.3] - 2026-10-19

### Ajouts

- Bouton **Offrir un café**, en haut à droite : la page Buy Me a Coffee du développeur, pour soutenir le projet.

### Améliorations

- Menus déroulants aux couleurs de l’application : liste arrondie, choix en cours coché, au clavier comme à la
  souris. Les cases à cocher et les boutons radio suivent le même style.

## [1.8.2] - 2026-10-19

### Améliorations

- Studio : les versions laissent aussi de côté le cache de Distant Horizons des serveurs visités (souvent plusieurs
  Go), les données d’Essential (compte, amis), les enregistrements et réglages du micro de Simple Voice Chat, et les
  données de JEI par monde.

### Corrections

- Studio : **Garder l’essai** ferme bien CurseForge quand il tourne dans Overwolf (il restait ouvert, verrouillait des
  fichiers du profil et pouvait réécrire sa liste de mods). Le report est désormais tout ou rien : si un fichier reste
  utilisé par un autre programme, ton profil est remis exactement comme avant, au lieu de rester à moitié mis à jour.
- Studio : un modpack publié seulement sur CurseForge n’est plus limité à 2 Go : cette limite est celle de GitHub.

## [1.8.1] - 2026-10-19

### Améliorations

- Studio : sur la ligne d’une version, le nom du zip n’est plus coupé. Les pastilles (GitHub, CurseForge, tests)
  passent sous le nom, et les boutons dessous quand la fenêtre est étroite. La pastille d’une version en ligne sur le
  site devient **Publiée sur CurseForge**, pour ne plus la confondre avec **Version sur CurseForge** (la version est
  dans tes profils).

## [1.8.0] - 2026-10-19

### Ajouts

- Studio : **partie de test avec de vrais joueurs**. Dans les tests d’un profil, le serveur de test démarre, puis 1 à 4
  vrais jeux Minecraft le rejoignent avec tous les mods du profil (ceux du jeu compris) : ils se dispersent dans le
  monde, de nuit, et l’on vérifie qu’aucun ne plante ni n’est déconnecté. Les joueurs n’ont pas de compte : ce sont des
  jeux hors ligne qui ne se connectent qu’au serveur de test, sur ton PC. **Tout tester** enchaîne fichiers, serveur et
  partie. En commandes : `tests players`, `tests all`.
- Studio : la vérification des fichiers contrôle aussi les **versions demandées** par chaque mod (de Minecraft, du
  chargeur et des autres mods) et les **incompatibilités déclarées**, comme le fera le jeu au démarrage.
- Studio : les erreurs des journaux du serveur et du jeu sont relevées, même quand ils démarrent.
- Studio : chaque version porte le bilan de ses derniers tests (**Testée**, **Testée en partie**, **Tests en échec**,
  **Pas testée**), rappelé à la publication sur GitHub et sur CurseForge.

### Améliorations

- Mises à jour automatiques : l’essai passe la partie avec des joueurs, et ses journaux sont comparés à ceux de ton
  profil. Une erreur qui n’apparaît qu’avec les mises à jour est signalée et retient la publication automatique.

### Corrections

- Vérification des fichiers : les mods embarqués par un mod Forge dans `META-INF/jars` sont reconnus (fausses
  dépendances manquantes, comme ESL pour Create: New Age) ; un jar multi-chargeurs est lu avec la description du
  chargeur du profil ; un mod fait pour un autre chargeur est signalé comme ignoré par le jeu, plus comme une erreur.

## [1.7.0] - 2026-10-19

### Ajouts

- Studio : la ligne **Publié sur CurseForge** d’un modpack lié à son projet dit combien de versions y sont déjà, et
  laquelle est la dernière (« 28 versions, dernière : V27 »). Un clic ouvre la liste de toutes ses versions, y compris
  celles mises en ligne depuis le site : numéro, date, type, versions de Minecraft, état de modération, lien vers la
  page de chaque fichier. Sur les lignes des versions, la pastille **Sur CurseForge** apparaît aussi pour les numéros
  déjà en ligne depuis le site. La commande `curseforge versions` donne la même liste.

### Corrections

- Studio : une version dont le numéro est déjà sur CurseForge (mise en ligne depuis le site), ou plus ancienne que la
  dernière qui s’y trouve, ne propose plus **Publier sur CurseForge**, et son envoi est refusé.

## [1.6.0] - 2026-10-11

### Ajouts

- Studio : **mises à jour automatiques**. Chaque modpack a sa fréquence (chaque semaine, toutes les deux semaines,
  chaque mois, à la demande ou jamais) : à son tour, ses mods sont mis à jour sur une copie de son profil, testés
  (fichiers puis serveur), et la nouvelle version attend ta validation sur sa carte, ou se publie seule si tu le
  permets. Mods figés, versions bêta au choix. Une tâche planifiée de Windows fait les passages chaque jour, en
  réveillant le PC si tu veux, puis une notification résume ce qui a changé. Claude Code peut analyser les échecs.
  En commandes : `maintenance run`, `maintenance validate`, `maintenance schedule`…

## [1.5.0] - 2026-10-11

### Ajouts

- Studio : **publication sur CurseForge**. Lie un modpack à son projet CurseForge (la numérotation continue après tes
  versions déjà publiées), puis publie sa dernière version en un clic : export au format de CurseForge, nom affiché
  `<nom>_V<N>.zip`, notes de version, puis suivi de la modération sur la carte. Un modpack peut être publié sur GitHub,
  sur CurseForge, ou les deux. En commandes : `curseforge link`, `curseforge publish`, `curseforge versions`…
- Studio : **tests avant publication**, dans le détail d’un profil ou de son essai. **Vérifier les fichiers** trouve
  en quelques secondes les mods en double, les dépendances manquantes et les mods faits pour un autre chargeur ;
  **Tester sur un serveur** démarre un vrai serveur Minecraft avec les mods du profil et dit s’il démarre, ou pourquoi
  il plante. Les mêmes tests en commandes : `tests check` et `tests server`.

## [1.4.0] - 2026-10-11

### Ajouts

- Studio : **mises à jour des mods**. Dans le détail d’un profil, l’application cherche sur CurseForge les nouvelles
  versions de ses mods, packs de textures et shaders (même version de Minecraft, même chargeur, dépendances
  manquantes comprises). Celles que tu choisis sont appliquées à une **copie d’essai** du profil, à tester dans
  CurseForge ; tu la gardes (ses mises à jour passent dans ton profil, tes mondes, réglages et mods désactivés restent
  les tiens) ou tu l’abandonnes. Ton profil n’est jamais modifié sans ton accord.
- Les mêmes opérations en commandes, pour toi et pour Claude : `updates check`, `updates changelog`, `updates apply`,
  `updates promote`, `updates discard`.

### Corrections

- Un modpack installé reçoit sa propre identité CurseForge, partout dans le profil : il ne peut plus être confondu
  avec le profil du publieur d’où vient la version. Les versions créées ensuite ne contiennent plus l’identité du
  profil du publieur.

## [1.3.0] - 2026-10-11

### Ajouts

- Publieurs : **Paramètres → Compte CurseForge** enregistre ta clé de l’API CurseForge et ton jeton d’auteur,
  vérifiés par CurseForge puis chiffrés par Windows. Ils prépareront la mise à jour des mods et la mise en ligne sur
  CurseForge.
- Studio : tes **profils CurseForge**, rangés dans les mêmes dossiers que dans CurseForge, chacun face au modpack qui
  en vient. Une pastille dit s’il est à jour ou s’il a changé depuis la dernière version, et un clic propose la suite :
  créer la version suivante, ou créer un modpack depuis un profil (avec sa v1) en une fois.

## [1.2.0] - 2026-10-11

### Ajouts

- Publieurs : **Claude Code** peut gérer tes modpacks. Connecte-le dans **Paramètres → Claude Code et terminal** :
  à ta demande, il crée une version depuis ton profil CurseForge, règle le modpack, écrit les notes et publie, en te
  montrant avant ce qui changera sur GitHub.
- Publieurs : toutes les opérations du Studio existent aussi en commandes, dans un terminal (`mpm.cmd`, à côté de
  l’application).

### Améliorations

- Le Studio, le terminal et Claude ne peuvent plus se gêner : une seule opération d’écriture tourne à la fois, et la
  mise à jour de l’application attend qu’elle soit finie.
- Chaque opération du Studio (création de version, réglages, publication, suppression) est notée dans un journal,
  avec son auteur et son résultat.

## [1.1.0] - 2026-10-11

### Améliorations

- Modpack Downloader devient **Modpack Manager**, avec un nouveau logo : dans l’application, sur l’icône du
  programme et de ses raccourcis, et dans les fenêtres de l’installeur. La mise à jour garde tout : réglages,
  connexion GitHub, modpacks installés, raccourcis et épingles de la barre des tâches.

## [1.0.5] - 2026-10-03

### Ajouts

- Studio : **Réglages des versions** de chaque modpack. Choisis les fichiers que tu ne publies jamais (tes options du
  jeu, tes shaders, un mod personnel…), les mods que les joueurs reçoivent désactivés, et si les configurations qu’ils
  ont modifiées sont gardées à chaque mise à jour.
- Studio : un zip qui contient des fichiers exclus le signale avant d’être publié, et **Retirer du zip** les enlève.
- Les mods qu’un publieur propose en option sont installés désactivés : active ceux que tu veux dans CurseForge.
- Une fenêtre **Mise à jour**, distincte de celle de l’installation, indique ta version et la nouvelle (par exemple
  `1.0.4 → 1.0.5`).
- Lancé pendant que l’application est ouverte, l’installeur prévient qu’il va la fermer (**Fermer et continuer** ou
  **Annuler**), puis la rouvre à la fin.

### Améliorations

- La mise à jour d’un modpack garde les mods que tu as activés ou désactivés dans CurseForge, et, si le publieur l’a
  choisi, les fichiers de configuration que tu as modifiés.
- Les fenêtres de l’installeur et du désinstalleur prennent le style de l’application : fond sombre, logo, couleurs,
  boutons et barre de progression.
- Relancé alors que l’application est déjà installée, l’installeur affiche une page claire (**Ouvrir l’application**,
  **Réinstaller** ou **Annuler**) au lieu d’une boîte Oui / Non / Annuler. De même quand une version plus récente est
  installée.
- La désinstallation demande confirmation dans une fenêtre du même style, puis se ferme d’elle-même.

## [1.0.4] - 2026-10-03

### Ajouts

- **Aide intégrée** : toute la documentation de l’application (installer et jouer, publier avec le Studio,
  paramètres, dépannage…) s’ouvre avec le bouton **Aide** de la barre de titre ou la touche `F1`, avec une recherche
  dans toutes les pages.
- Page **Nouveautés** : l’historique des versions de l’application, consultable à tout moment depuis l’aide ou
  **Paramètres → À propos**.
- Après une mise à jour de l’application, la notification propose **Voir les nouveautés**, qui met en avant les
  changements depuis ta version précédente.
- La barre de mise à jour présente ce qu’apporte la nouvelle version avant de l’installer (bouton **Nouveautés**).

### Corrections

- Studio : le message qui refuse un export CurseForge cite le bon bouton, « Créer la v… depuis CurseForge ».

## [1.0.3] - 2026-10-02

### Ajouts

- Studio : suppression d’une version (son zip part à la corbeille et sa release est retirée de GitHub tout de suite)
  ou d’un modpack entier, après une confirmation qui dit ce qui va changer pour les joueurs. Les releases dont le zip
  a disparu peuvent aussi être retirées sans attendre la publication. <!-- 1f4d1c4 -->
- Studio : bouton **Contenu** sur chaque version et chaque zip à ranger, pour voir ses mods (nom donné par
  CurseForge, auteur, lien vers leur page) et parcourir ses fichiers, avec un aperçu des configurations et des
  images. <!-- 335bee1 -->
- La fenêtre s’ouvre en grand, la barre des tâches restant visible ; `F11` passe en plein écran et en fait sortir.
  <!-- 8f35361 -->

### Améliorations

- La pastille « dans ton CurseForge » devient « Version sur CurseForge : v2 » (« Versions » s’il y en a plusieurs).
  <!-- 3e5ccb0 -->

### Corrections

- Un modpack installé ou mis à jour pendant que CurseForge était ouvert n’y apparaissait pas, ou affichait « 404 » :
  l’application le signale et propose **Relancer CurseForge**, qui rouvre CurseForge avec tous ses profils. Le même
  bouton est dans **Paramètres → CurseForge**. <!-- 58d0a17 -->
- Une image de modpack carrée ou en portrait était rognée : elle est maintenant affichée en entier dans son cadre.
  <!-- cbda3b3 -->
- Après une mise à jour de l’application, le raccourci du bureau pouvait perdre son icône. <!-- bbf0122 -->

## [1.0.2] - 2026-10-02

### Ajouts

- **Signaler un problème** : un formulaire, ouvert par le bouton en forme d’insecte de la barre de titre ou depuis
  **Paramètres → À propos**, pour décrire un problème ou proposer une idée. Avec un compte GitHub connecté, le
  signalement devient directement une issue du dépôt ; sinon, la page GitHub s’ouvre déjà remplie. <!-- 71316b4 -->
- Chaque signalement est suivi : le mainteneur est prévenu aussitôt et peut faire préparer une correction, publiée
  après sa validation. <!-- c678c5f -->

### Corrections

- Le bouton qui annule une installation est annoncé « Annuler l’installation », avec l’apostrophe typographique du
  reste de l’interface. <!-- 38fe174 -->

## [1.0.1] - 2026-10-02

### Ajouts

- L’application indique les versions de modpack déjà présentes dans ton CurseForge (« v2 dans ton CurseForge »),
  même si ce n’est pas la dernière et même pour un profil qu’elle n’a pas installé : elle le reconnaît à ses mods.
  Elle ne modifie jamais un tel profil : **Installer** en crée un à part. <!-- 86621eb -->
- Studio : chaque modpack indique quelle version se trouve dans ton CurseForge et si elle est en ligne. Les versions
  déjà publiées sont complétées à la publication suivante pour être reconnues chez les joueurs (seul leur
  `modpack.json` est renvoyé). <!-- 86621eb -->

## [1.0.0] - 2026-10-02

Première version publique.

### Ajouts

- **Bibliothèque** : les modpacks publiés sur le dépôt suivi, avec leurs notes et l’historique de leurs versions.
  Installation en un clic, directement comme profil CurseForge, avec vérification de l’empreinte de chaque
  téléchargement.
- Mise à jour d’un modpack sur place : mondes, options, captures d’écran, packs de ressources et réglages du profil
  (mémoire, arguments Java) sont conservés.
- Détection de CurseForge (Overwolf ou application autonome) et de son dossier `Instances`, modifiable dans les
  paramètres ; CurseForge s’ouvre après une installation.
- Fonctionnement hors ligne avec la dernière liste connue, et relecture de GitHub toutes les 30 minutes tant que
  l’application reste ouverte.
- Rôles **récepteur** et **publieur**, choisis au premier lancement et modifiables dans les paramètres. Un
  récepteur peut suivre les modpacks d’un autre dépôt public.
- **Studio** pour les publieurs : un dossier par modpack, numérotation des zips déposés, notes de version, image de
  couverture, zip créé directement depuis une instance CurseForge, et publication qui met les releases GitHub en
  accord avec le dossier. Les mêmes opérations existent en ligne de commande.
- Connexion GitHub du publieur, chiffrée par Windows et partagée avec la ligne de commande, avec repli sur une
  session GitHub CLI ou la variable `GITHUB_TOKEN`.
- Raccourci sur le bureau, ou à l’emplacement de ton choix, proposé au premier lancement.
- L’installeur reconnaît une application déjà installée : il propose de l’ouvrir plutôt que de la réinstaller, et
  prévient avant un retour à une version plus ancienne.
- Mises à jour de l’application proposées en haut de la fenêtre, quelle que soit la vue : téléchargement vérifié,
  installation et redémarrage automatiques.

[Non publié]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.10.0...HEAD
[2.10.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.9.0...app-v2.10.0
[2.9.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.8.0...app-v2.9.0
[2.8.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.7.0...app-v2.8.0
[2.7.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.6.0...app-v2.7.0
[2.6.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.5.0...app-v2.6.0
[2.5.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.4.1...app-v2.5.0
[2.4.1]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.4.0...app-v2.4.1
[2.4.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.3.2...app-v2.4.0
[2.3.2]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.3.1...app-v2.3.2
[2.3.1]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.3.0...app-v2.3.1
[2.3.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.2.1...app-v2.3.0
[2.2.1]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.2.0...app-v2.2.1
[2.2.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.1.0...app-v2.2.0
[2.1.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v2.0.0...app-v2.1.0
[2.0.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.9.3...app-v2.0.0
[1.9.3]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.9.2...app-v1.9.3
[1.9.2]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.9.1...app-v1.9.2
[1.9.1]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.9.0...app-v1.9.1
[1.9.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.8.3...app-v1.9.0
[1.8.3]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.8.2...app-v1.8.3
[1.8.2]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.8.1...app-v1.8.2
[1.8.1]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.8.0...app-v1.8.1
[1.8.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.7.0...app-v1.8.0
[1.7.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.6.0...app-v1.7.0
[1.6.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.5.0...app-v1.6.0
[1.5.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.4.0...app-v1.5.0
[1.4.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.3.0...app-v1.4.0
[1.3.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.2.0...app-v1.3.0
[1.2.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.1.0...app-v1.2.0
[1.1.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.0.5...app-v1.1.0
[1.0.5]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.0.4...app-v1.0.5
[1.0.4]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.0.3...app-v1.0.4
[1.0.3]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.0.2...app-v1.0.3
[1.0.2]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.0.1...app-v1.0.2
[1.0.1]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/compare/app-v1.0.0...app-v1.0.1
[1.0.0]: https://github.com/WolfGang-PRoxa/minecraft-modding-manager/releases/tag/app-v1.0.0
