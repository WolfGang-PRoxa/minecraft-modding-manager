# Le Studio

Le Studio est la vue du publieur. Il montre les profils CurseForge, rangés comme dans CurseForge, chacun face au
modpack qui en vient : celui qui a changé depuis sa dernière version se repère d’un coup d’œil. C’est là que se
créent les versions des modpacks ; le Studio les numérote et met les releases GitHub en accord avec le dossier, en
quelques clics. Il est réservé au rôle de publieur (voir [Devenir publieur](publisher.md)) et s’ouvre avec l’onglet
**Studio** de la barre de titre.

## Le principe : le dossier fait foi

Le dossier des contenus, sur le PC du publieur, est la référence. GitHub en est le miroir : à chaque publication, le
Studio compare les deux et propose exactement les changements qui mettent GitHub en accord avec le dossier.

| Sur le PC                                      | Sur GitHub, à la publication                                 |
| ---------------------------------------------- | ------------------------------------------------------------ |
| Nouveau zip rangé (`Mon_Pack-v3.zip`)          | Nouvelle release `pack-<id>-v3` (zip, `modpack.json`, image) |
| Zip, image, nom, description ou notes modifiés | Release mise à jour                                          |
| Zip supprimé                                   | Release **supprimée**, avec son tag                          |
| Dossier du modpack supprimé                    | Toutes ses releases **supprimées**                           |

Deux exceptions protègent ce qui est publié :

- un modpack **en erreur** (fichier `pack.json` illisible, deux zips pour le même numéro…) n’est jamais touché sur
  GitHub tant que l’erreur n’est pas corrigée ;
- les releases de l’application elle-même (`app-v…`) ne sont jamais touchées.

## Choisir le dossier des contenus

À la première ouverture, l’écran **Bienvenue dans le Studio** propose :

- **Utiliser `C:\Users\<nom>\Modding Manager`** : le dossier par défaut, créé s’il n’existe pas (jusqu’à la 2.2.0,
  c’était `C:\Users\<nom>\Modpacks` ; un dossier déjà choisi reste en place) ;
- **Choisir un autre dossier…** : n’importe quel dossier, sur n’importe quel disque.

Le dossier se change ensuite dans [Paramètres → Dossier des contenus](settings.md#dossier-des-contenus). S’il
devient introuvable (disque débranché, dossier déplacé), le Studio affiche **Dossier des contenus introuvable** et
demande où il se trouve.

Ce dossier contient **un sous-dossier par contenu** (modpack, mod, pack de ressources, shader ou plugin) :

```
Modding Manager/
  Hardcore_Endgame/
    Hardcore_Endgame-v1.zip     ← versions rangées (numérotées)
    Hardcore_Endgame-v2.zip
    ma-derniere-maj.zip         ← zip déposé, pas encore rangé
    cover.png                   ← image du modpack (facultative, 16:9)
    pack.json                   ← géré par le Studio : nom, description, notes, réglages
  Mon_Mod/                       ← un autre contenu (mod, pack de ressources…)
  .studio-cache.json            ← analyses des zips, gardées en cache
```

Un zip posé directement à la racine n’appartient à aucun modpack : le Studio le signale (**Zips hors de tout
modpack**) et l’ignore. Les dossiers dont le nom commence par un point sont ignorés.

## L’écran du Studio

À gauche, l’arborescence des [profils CurseForge](#les-profils-curseforge), avec en tête **Tous mes contenus**. À
droite, ce qui y est sélectionné : tous les contenus (modpacks, mods, packs de ressources, shaders et plugins), ou un
profil et son modpack. Les contenus d’une même section
peuvent y être réunis dans des [groupes](#ranger-dans-des-groupes).

En haut de la partie droite, **Mes contenus** et le chemin du dossier (un clic l’ouvre dans l’Explorateur), puis les
boutons :

- **Guide** ouvre cette page de l’aide ;
- **Nouveau modpack** crée le dossier d’un nouveau modpack ;
- **Nouveau contenu** crée un [mod](#les-mods), un [pack de ressources ou un shader](#les-packs-de-ressources-et-les-shaders), ou un [plugin](#les-plugins) ;
- **Ranger les zips** numérote les zips déposés (le nombre de zips à ranger est indiqué) ;
- **Publier sur GitHub** affiche les changements à publier, puis les applique (leur nombre est indiqué).

Dessous, des encarts résument la situation :

| Encart                                         | Signification                                                                                                          |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Tout est en ligne.**                         | GitHub correspond exactement au dossier. **Vérifier** relit GitHub.                                                    |
| **N changements à publier**                    | Nouvelles versions, mises à jour et suppressions en attente. **Voir et publier** ouvre l’aperçu.                       |
| **N zips à ranger**                            | Des zips déposés attendent leur numéro de version.                                                                     |
| **GitHub n’est pas connecté.**                 | Aucune connexion GitHub : **Connecter GitHub** ouvre les paramètres.                                                   |
| **GitHub injoignable.**                        | Pas de connexion internet, ou GitHub a refusé la demande. **Réessayer** relit GitHub.                                  |
| **Le dépôt … est privé**                       | Les joueurs ne voient rien : le dépôt doit être rendu public sur GitHub.                                               |
| **Ce compte GitHub ne peut pas publier sur …** | Le compte connecté n’a pas l’accès en écriture au dépôt.                                                               |
| **Zips hors de tout modpack**                  | Des zips sont à la racine du dossier : ils sont à déplacer dans le dossier de leur modpack.                            |
| **« … » sera retiré de GitHub.**               | Le dossier de ce modpack n’existe plus : ses releases seront supprimées. **Retirer maintenant** le fait tout de suite. |

Le Studio surveille le dossier : un zip copié, renommé ou supprimé dans l’Explorateur apparaît dans la seconde. La
première fois qu’il voit un zip, il l’analyse (contenu, empreinte) : une pastille **Analyse de …** s’affiche en bas
à gauche le temps du calcul, gardé ensuite en cache. Le bouton **Actualiser** de la barre de titre relit le dossier et
GitHub.

## La carte d’un modpack

Chaque modpack a sa carte :

- son **image** (un clic ouvre **Infos et image**), son **nom**, son **identifiant** (en petits caractères) et sa
  description ;
- une ligne qui indique **la version présente dans CurseForge** (voir plus bas) ;
- où il est publié (GitHub, [CurseForge](publishing.md#publier-sur-curseforge), ou les deux), et le rythme de ses
  [mises à jour automatiques](automatic-updates.md), avec la mise à jour prête à valider s’il y en a une ;
- les pastilles des [réglages des versions](version-settings.md) en service (fichiers exclus, mods désactivés,
  configurations gardées) : un clic ouvre le réglage ;
- les boutons **Infos et image**, **Réglages**, **Créer la vN depuis CurseForge**, **Ouvrir le dossier**, et la
  corbeille (**Supprimer le modpack**) ;
- en rouge, les **erreurs** qui empêchent sa publication ;
- puis une ligne par zip : les zips **à ranger** en premier, les **versions** de la plus récente à la plus ancienne,
  et les versions encore sur GitHub dont le zip a disparu.

Une ligne de version indique le nom du zip, sa taille, la version de Minecraft, le mod loader, le nombre de mods et
la date du fichier, ainsi que les avertissements de l’analyse (mondes inclus, fichiers inutiles, fichiers exclus
dans les réglages…). Dessous, ses pastilles (statut sur GitHub, sur CurseForge, tests) ; à droite, les boutons
**Contenu**, **Notes** (ou **Ajouter des notes**) et la corbeille.

Des fichiers peuvent être **glissés-déposés** sur une carte : les zips sont copiés dans le dossier du modpack, une
image remplace son image de couverture, et les autres fichiers sont ignorés.

## Les statuts

| Statut                     | Signification                                                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **En ligne**               | Publiée sur GitHub, identique au dossier.                                                                                                |
| **À publier**              | Pas encore sur GitHub : elle sera créée à la prochaine publication.                                                                      |
| **Modifiée**               | Sur GitHub, mais quelque chose a changé (zip, image, nom, description, notes ou réglages des versions). Le survol du statut montre quoi. |
| **Non publiable**          | Le zip est refusé, ou le modpack est en erreur.                                                                                          |
| **GitHub non vérifié**     | GitHub n’a pas encore pu être lu.                                                                                                        |
| **Sera retirée**           | Sa release est sur GitHub mais son zip n’est plus dans le dossier : elle sera supprimée.                                                 |
| **À ranger**               | Zip déposé, pas encore numéroté. La ligne indique le numéro qu’il recevra.                                                               |
| **Refusé**                 | Zip inutilisable (voir [Ce que doit contenir un zip](versions.md#ce-que-doit-contenir-un-zip)).                                          |
| **Version sur CurseForge** | Cette version est celle de l’un des profils CurseForge du PC.                                                                            |

## Les profils CurseForge

La colonne de gauche reprend les dossiers dans lesquels les profils sont rangés dans CurseForge, puis les profils
rangés dans aucun dossier (**Sans dossier**). Un clic sur un dossier le replie ; **Chercher un profil…** filtre par
nom de profil ou de modpack ; la flèche circulaire relit les profils (après un changement dans CurseForge).

Chaque profil indique sa version de Minecraft, son mod loader et, s’il en a un, le modpack qui en vient. Une pastille
résume son état :

| Pastille | Signification                                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------------------------- |
| Verte    | **À jour** : le profil a exactement les mods de la dernière version du modpack.                                       |
| Bleue    | **Changé** : ses mods ne sont ceux d’aucune version. Il a été modifié depuis la dernière : de quoi créer la suivante. |
| Orange   | Il a les mods d’une version **plus ancienne** que la dernière.                                                        |
| Grise    | Son modpack n’a encore **aucune version**.                                                                            |

`CF` marque un profil installé depuis un modpack publié sur CurseForge ; une flèche, un profil installé par
l’application depuis GitHub (la copie d’un joueur, jamais la source d’un modpack).

Un clic sur un profil affiche son détail, l’action qui convient à son état, puis la carte de son modpack :

- **Créer un modpack depuis ce profil** : demande son nom (celui du profil, par défaut), crée le modpack et zippe
  tout de suite sa v1 ; le profil en devient la source ;
- **Créer la vN depuis ce profil** : la version suivante, avec ce profil déjà choisi (voir
  [Créer la version depuis CurseForge](versions.md#créer-la-version-depuis-curseforge)) ;
- **Lier** : choisir le modpack qui vient de ce profil, s’il existe déjà ;
- **Confirmer** : le Studio a deviné ce lien (mêmes mods qu’une version, ou même nom) ; le confirmer le garde, même si
  le profil change ou est renommé ;
- **Délier** retire le lien ; **Sur CurseForge** ouvre la page du modpack d’un profil installé depuis CurseForge ;
  **Ouvrir le dossier** ouvre le dossier du profil.

Créer une version depuis un profil le lie au modpack : c’est toujours le profil de la dernière version qui fait foi.
Les modpacks dont le profil n’est pas (ou plus) dans CurseForge sont listés en bas, sous **Modpacks sans profil**.

> [!NOTE]
> L’application ne modifie jamais les profils ni les dossiers CurseForge : elle les lit seulement.

### Mettre à jour les mods

Le détail d’un profil a une partie **Mises à jour des mods**. Elle demande la clé de l’API CurseForge (voir
[Compte CurseForge](settings.md#compte-curseforge)).

1. **Chercher les mises à jour** interroge CurseForge : pour chaque mod, pack de textures et shader installé depuis
   CurseForge, la version la plus récente pour la même version de Minecraft et le même chargeur. Une mise à jour qui
   demande un mod absent du profil l’ajoute (**ajouté**, avec le mod qui le demande). **Bêtas comprises** accepte
   aussi les versions bêta. Les mods posés à la main dans `mods` sont signalés mais jamais mis à jour.
2. Décocher ce qui ne doit pas être mis à jour. Un fichier que son auteur réserve au téléchargement depuis
   CurseForge est pris sur le site de CurseForge, dans une fenêtre cachée, puis vérifié. Une mise à jour **à faire
   dans CurseForge** (page du projet inconnue) ne peut pas être cochée.
3. **Créer l’essai** crée à côté du profil une copie, `<profil> (essai)`, avec les mises à jour cochées. Le profil
   d’origine n’est pas touché.
4. **Relancer CurseForge** : l’essai y apparaît (dans le même dossier que le profil). Une partie dessus permet de
   vérifier que tout fonctionne.
5. **Garder l’essai** reporte dans le profil les mods, packs de textures et shaders mis à jour ; les mondes, les
   réglages et les mods désactivés du profil restent les siens. Fermer Minecraft avant : CurseForge (y compris dans
   Overwolf) est fermé le temps de l’écriture, puis rouvert. C’est tout ou rien : si un fichier reste utilisé par un
   autre programme, le profil est remis comme avant et l’opération peut être relancée. L’essai part à la corbeille.
   Il ne reste qu’à créer la nouvelle version du modpack.
   **Abandonner** met l’essai à la corbeille sans rien changer au profil.

Une seule copie d’essai à la fois par profil : il faut la garder ou l’abandonner avant d’en créer une autre. Dans la
colonne de gauche, un flacon marque le profil qui a un essai en cours, et l’essai lui-même.

### Tester un profil

Le détail d’un profil a une partie **Tests**, à lancer avant de garder un essai ou de publier une version. Pour un
essai, elle teste l’essai lui-même. **Tout tester** enchaîne les trois tests ci-dessous ; chacun se lance aussi seul.

- **Fichiers** lit les mods sans lancer le jeu, en quelques secondes, et vérifie ce que le chargeur vérifiera au
  démarrage : un mod présent deux fois, une dépendance obligatoire absente, une dépendance dans une version que le mod
  refuse (« demande Fabric API 0.130 ou plus »), un mod fait pour une autre version de Minecraft ou du chargeur, deux
  mods déclarés incompatibles, un mod fait pour un autre chargeur (un mod Fabric dans un profil Forge, que le jeu
  ignore). Il liste aussi les mods qui ne fonctionnent que dans le jeu. Dans le doute (version illisible), il ne
  signale rien.
- **Serveur seul** démarre un vrai serveur Minecraft avec les mods et les configurations du profil, sans fenêtre ni
  compte, jusqu’à ce qu’il soit prêt, puis l’arrête. Il trouve la plupart des incompatibilités entre mods. Compter une
  à deux minutes ; la première fois pour une version de Fabric, Forge ou NeoForge, le serveur est téléchargé (puis
  gardé dans `%LOCALAPPDATA%\Modding Manager\test-servers`). Les mods réservés au jeu (Sodium, Iris, Oculus…) sont
  laissés de côté. S’il plante, **Fin du journal du serveur** montre le rapport de plantage, avec les mods suspectés.
  Même quand il démarre, les erreurs de son journal (recette ou script en erreur, mod qui échoue à se charger…) sont
  relevées : un modpack en écrit souvent beaucoup sans gravité, elles servent surtout à comparer deux tests.
- **Partie avec des joueurs** démarre le serveur, puis de 1 à 4 vrais clients Minecraft (nombre à choisir à côté),
  qui le rejoignent avec tous les mods du profil, ceux du jeu compris. Une fois connectés, les joueurs sont dispersés
  loin les uns des autres, de nuit, pour charger du terrain neuf et faire apparaître des monstres ; au bout d’une
  minute et demie, le test vérifie qu’aucun jeu n’a planté et que personne n’a été déconnecté (mods différents entre
  le jeu et le serveur, par exemple). Compter deux à cinq minutes. Un joueur dont la connexion échoue (serveur encore
  occupé par un autre) est relancé une fois. Si le serveur refuse les joueurs parce qu’il lui manque un mod laissé de
  côté comme « réservé au jeu » (fichier marqué « Client » sur CurseForge alors que le serveur en a besoin), la partie
  est refaite une fois avec ce mod sur le serveur, et le résultat le signale.

> [!NOTE]
> Les joueurs du test (**Testeur1**, **Testeur2**…) n’ont pas de compte : ce sont des jeux lancés hors ligne, qui ne
> se connectent qu’au serveur de test, sur le même PC. Un seul compte Minecraft suffit donc : celui avec lequel
> CurseForge a installé le jeu. Le profil doit avoir été lancé une fois depuis CurseForge (pour que le jeu soit
> installé). Par défaut, ils jouent **en arrière-plan** : leurs fenêtres sont cachées dès qu’elles apparaissent (l’une
> d’elles peut s’entrevoir au lancement), et les jeux se ferment seuls. Désactiver **En arrière-plan**, à côté du
> nombre de joueurs, permet de les regarder : leurs fenêtres s’ouvrent alors derrière les autres. Le choix est gardé
> pour chaque modpack ; pour un profil sans modpack, il ne vaut que tant que le profil est affiché. Jouer en
> arrière-plan sollicite autant le PC qu’en fenêtre. Chaque joueur
> utilise jusqu’à 8 Go de mémoire : s’il en manque, la partie se fait avec moins de joueurs. Les shaders ne sont pas
> chargés, pour rester léger.

Le Java utilisé est celui que CurseForge a installé pour cette version de Minecraft, ou à défaut un Java installé sur
le PC. Le serveur de test accepte le [contrat d’utilisation de Minecraft](https://aka.ms/MinecraftEULA) pour son
utilisateur. Le résultat de chaque test reste affiché. **Arrêter le test** l’interrompt.

Les résultats valent pour les mods testés : une version qui a les mêmes mods qu’un profil testé est marquée sur sa
ligne **Testée**, **Testée en partie** (serveur seul), **Tests en échec**, ou, pour la dernière version, **Pas
testée**. La publication le rappelle pour toute version qui n’a pas passé la partie avec des joueurs.

### Sur la carte du modpack

Le Studio reconnaît aussi, parmi les profils, ceux qui contiennent une version des modpacks : il compare leurs mods
(nom et taille de chaque `.jar` du dossier `mods`) à ceux de chaque zip. La carte l’indique :

> Ton CurseForge contient la **v3** (profil « Hardcore Endgame »), en ligne sur GitHub.

Ce qui est déjà publié se voit ainsi d’un coup d’œil. Si un profil porte le nom du modpack mais qu’aucune version du
dossier n’a ses mods, le Studio le signale : le profil a sans doute été modifié depuis la dernière version, et
**Créer la vN depuis CurseForge** la publiera.

> [!NOTE]
> Seuls les mods comptent : après un changement de configuration seul, le profil est toujours reconnu comme la même
> version. Pour publier ce changement, il faut quand même créer une nouvelle version.

## Créer un modpack

**Nouveau modpack** demande le nom affiché du modpack (« Hardcore Endgame ») et crée son dossier
(`Hardcore_Endgame` : espaces remplacées par des soulignés, caractères interdits retirés) avec son fichier
`pack.json`. Un sous-dossier créé à la main dans l’Explorateur est aussi reconnu comme un nouveau modpack.

Il reste à y mettre une première version : voir [Préparer une version](versions.md).

## Les mods

Le Studio publie aussi les mods du publieur, à côté de ses modpacks. Un mod a son propre dossier dans le dossier des
modpacks, qui contient ses fichiers `.jar` ; il apparaît dans la colonne de gauche sous **Mods**, et sa carte se
distingue par la mention **Mod**.

**Nouveau contenu**, puis **Mod**, demande le dossier où le projet du mod dépose ses jars (`releases`, `build/libs`…). Le Studio y lit le
jar le plus récent (`fabric.mod.json`, `quilt.mod.json` ou `mods.toml`) : le mod prend son nom, son identifiant, sa
description et son icône, et sa version la plus récente est copiée. Le dossier du projet reste **lié** au mod : il
n’est jamais modifié, et ses nouvelles versions s’y repèrent toutes seules (« 2 versions à importer »). **Importer des
versions** les copie dans le Studio, une ou plusieurs à la fois. Une copie du dernier jar sous un autre nom
(`lma-latest.jar`) n’est comptée qu’une fois. Le lien se change ou se retire depuis la carte ; sans lien, les jars
se déposent à la main dans le dossier du mod.

Une **version** de mod est celle que déclare son jar (`1.2.0-26.3`), pas un numéro donné par le Studio. Plusieurs
jars de même version (un par chargeur ou par version de Minecraft) forment une seule version. Chaque ligne indique ses
fichiers, la version de Minecraft, le chargeur et le côté où le mod fonctionne (client, serveur ou les deux).

Un mod porté sur beaucoup de versions de Minecraft donne souvent à chaque jar sa propre version, avec des
métadonnées de build après un `+` (`1.0.0+26.3-fabric`, `1.0.0+1.21.5-forge`) : chaque jar devient alors une
version Modrinth à part, avec la seule version de Minecraft qu’il vise, et les lanceurs installent le bon. Le Studio
range ces versions sur **une seule ligne**, celle de la version `1.0.0`, avec les jars d’une version `1.0.0` sans `+`
s’il y en a. La ligne liste tous les jars (la corbeille d’un jar, au survol, supprime sa version), et ses pastilles
comptent les versions déjà en ligne (« Publiée sur CurseForge (35/38) ») tant qu’elles ne le sont pas toutes.
**Notes** y écrit les mêmes notes pour toutes ses versions. Une version d’un même groupe n’est jamais « plus
ancienne » qu’une autre : elles se publient dans n’importe quel ordre. Un jar
NeoForge pour Minecraft 1.20.4 ou plus ancien n’a souvent qu’un `mods.toml`, comme un jar Forge : sa dépendance à
NeoForge le fait reconnaître comme NeoForge.

À la publication, chaque version devient une release `mod-<id>-v<version>` avec ses jars, l’image du mod et un fichier
`content.json` qui la décrit. Les règles sont celles des modpacks : le dossier fait foi, une version supprimée du
dossier est retirée de GitHub. Les applications des joueurs n’affichent pas ces releases parmi les modpacks.

Pour CurseForge, le mod se lie à son projet par **Publier aussi sur CurseForge** (adresse
`curseforge.com/minecraft/mc-mods/…` ou numéro). Les fichiers déjà mis en ligne depuis le site sont reconnus à leur
nom. **Publier sur CurseForge**, sur la version la plus récente (pour un groupe : **Publier les 3 autres sur
CurseForge**, qui envoie ses versions pas encore en ligne l’une après l’autre, de la plus ancienne à la plus récente),
envoie chaque jar sous son nom (sans `.jar`), avec
sa version de Minecraft, son chargeur, `Client` et `Server` selon le côté du mod, ses notes, et ses dépendances
obligatoires qui sont aussi des projets CurseForge (Fabric API, Fabric Language Kotlin…). Une dépendance introuvable
est signalée, pour l’ajouter depuis le site. Il faut la clé de l’API et le jeton d’auteur
([Compte CurseForge](settings.md#compte-curseforge)).

Pour **Modrinth**, le projet se crée aussi une fois sur le site, puis **Publier aussi sur Modrinth** l’y lie (adresse
`modrinth.com/mod/…`, slug ou identifiant ; un projet d’un autre type, comme un modpack, est refusé). **Publier sur
Modrinth**, sur la version la plus récente (ou sur les versions d’un groupe qui n’y sont pas encore, comme pour
CurseForge), envoie ses jars sous le nom `<nom> <version>`, avec la version déclarée
comme numéro, ses versions de Minecraft, ses chargeurs, ses notes et ses dépendances obligatoires qui sont aussi des
projets Modrinth. La version est visible tout de suite si le projet est approuvé. Il faut le jeton Modrinth
([Compte Modrinth](settings.md#compte-modrinth)). Les modpacks ne se publient pas encore sur Modrinth.

## Les packs de ressources et les shaders

Les packs de ressources et les shaders du publieur se publient aussi, chacun dans son dossier, et apparaissent dans
la colonne de gauche sous **Packs de ressources** et **Shaders**. Leurs versions sont numérotées par le Studio, comme
celles d’un modpack : `Mon_Pack-v3.zip`.

**Nouveau contenu**, puis **Pack de ressources** ou **Shader**, part :

- **du dossier du pack en cours de création** (par exemple dans le dossier `resourcepacks` d’un profil), qui reste
  lié : il doit contenir `pack.mcmeta` (pack de ressources) ou un dossier `shaders/` (shader). Sa v1 en est zippée,
  et **Créer la v… depuis le dossier**, sur sa carte, zippe la suivante. Le dossier n’est jamais modifié ;
- **ou d’un zip**, copié comme v1. Les zips suivants se déposent dans son dossier, puis **Ranger les zips** les
  numérote.

Le nom vient du dossier ou du zip ; pour un pack de ressources, la description et l’image viennent de `pack.mcmeta` et
de `pack.png`.

**Versions de Minecraft** : un pack de ressources les déclare dans `pack.mcmeta` (`pack_format`, `supported_formats`,
ou `min_format` et `max_format`), traduites d’après la table des formats (de Minecraft 1.13 à 26.3). Un shader ne les
déclare pas : il faut les donner avec **Changer**, sur la ligne « Minecraft » de sa carte, avant de l’envoyer sur
CurseForge ou Modrinth, qui les exigent. Pour un pack de ressources, elles peuvent aussi y être remplacées.

À la publication, chaque version devient une release `rp-<id>-v<N>` (pack de ressources) ou `shader-<id>-v<N>`
(shader), avec son zip, l’image et `content.json`. Sur CurseForge, elle s’affiche sous le nom `<nom> v<N>`, pour ses
versions de Minecraft (sans `Client` ni `Server`, que CurseForge refuse sur ces projets) ; sur Modrinth, sous le même
nom, avec le chargeur `minecraft` (pack de ressources) ou `iris` et `optifine` (shader).

## Les plugins

Les plugins de serveur du publieur (Paper, Spigot, Bukkit…) se publient comme ses mods, et apparaissent dans la
colonne de gauche sous **Plugins**. **Nouveau contenu**, puis **Plugin**, demande le dossier où le projet du plugin
dépose ses jars (`target`, `build/libs`…), qui reste lié : le Studio y lit `plugin.yml` (ou `paper-plugin.yml`) du jar
le plus récent pour le nom, la version et la description, et ses nouvelles versions s’importent comme celles d’un mod.
Un jar dont la version n’a pas été remplie au build (`${project.version}`) est laissé de côté.

Un plugin déclare seulement son `api-version`, la plus ancienne version de Minecraft qu’il vise. Les versions où il
fonctionne se donnent avec **Changer**, sur la ligne « Minecraft » de sa carte : Modrinth et Hangar les exigent.
Le plugin vise Paper, Spigot, Bukkit et Purpur (avec `paper-plugin.yml` : Paper et Purpur seulement), et Folia s’il le
déclare (`folia-supported: true`).

À la publication, chaque version devient une release `plugin-<id>-v<version>` sur GitHub. Il se publie aussi :

- sur **Modrinth** (projet de type plugin), comme un mod ;
- sur **Hangar** (hangar.papermc.io), le site des plugins de Paper : **Publier aussi sur Hangar** le lie à son projet
  (adresse `hangar.papermc.io/<auteur>/<projet>` ou nom), puis **Publier sur Hangar**, sur la version la plus récente,
  envoie le jar pour Paper, avec ses versions de Minecraft et ses notes, dans le canal **Release** ou **Snapshot**. Il
  faut la clé d’API Hangar ([Compte Hangar](settings.md#compte-hangar)).

CurseForge (dev.bukkit.org) et SpigotMC ne sont pas pris en charge : SpigotMC n’a pas d’API d’envoi, le jar s’y met
en ligne à la main. Les plugins n’apparaissent pas dans la Bibliothèque des joueurs : ils vont sur un serveur, pas
dans un profil CurseForge.

## Ranger dans des groupes

Dans la colonne de gauche, les contenus d’une même section (**Mods**, **Packs de ressources**, **Shaders**,
**Plugins**, **Modpacks sans profil**) peuvent être réunis dans des **groupes** : des sous-dossiers repliables, placés
en tête de leur section et suivis des contenus qui n’ont pas de groupe. Par exemple, les packs de ressources d’un même
projet, publiés en plusieurs modules, tiennent sous un seul groupe.

Le groupe se donne avec **Infos et image**, sur la carte du contenu, champ **Groupe** : les groupes déjà utilisés dans la
section y sont proposés, et un champ vide retire le contenu de son groupe. Un clic sur un groupe le replie ou le
déplie, et le Studio s’en souvient ; un groupe qui contient le contenu sélectionné reste ouvert.

Un groupe sert seulement à ranger le Studio : les dossiers ne bougent pas sur le disque, et rien ne change dans les
publications ni chez les joueurs. Depuis le terminal ou Claude Code : `packs group` ([commandes](commands.md)).

## Le fichier pack.json

Chaque dossier de modpack contient un fichier `pack.json`, géré par le Studio :

| Champ                | Contenu                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                 | L’**identifiant** du modpack : lettres minuscules, chiffres et tirets (64 caractères au plus). Il est dérivé du nom à la création, et figure dans les tags GitHub (`pack-<id>-v3`) comme dans les profils des joueurs. **Il ne change jamais** : le modifier après une publication ferait apparaître un nouveau modpack chez les joueurs.                                       |
| `type`               | Ce que contient le dossier : absent pour un modpack, `mod` pour un [mod](#les-mods), `resourcepack` ou `shader` pour un [pack de ressources ou un shader](#les-packs-de-ressources-et-les-shaders), `plugin` pour un [plugin](#les-plugins).                                                                                                                                    |
| `group`              | Le [groupe](#ranger-dans-des-groupes) où il est rangé dans la colonne de gauche du Studio (64 caractères au plus). Absent s’il n’en a pas.                                                                                                                                                                                                                                      |
| `source`             | Mod ou plugin : le dossier où son projet dépose ses jars ; pack de ressources ou shader : le dossier du pack en cours de création. Absent s’il n’est pas lié.                                                                                                                                                                                                                   |
| `minecraftVersions`  | Pack de ressources, shader ou plugin : les versions de Minecraft visées, à la place de celles de son fichier. Absent sinon.                                                                                                                                                                                                                                                     |
| `modrinth`, `hangar` | Son projet Modrinth (mod, pack de ressources, shader, plugin) ou Hangar (plugin), et les versions envoyées par l’application. Absents s’il n’y en a pas.                                                                                                                                                                                                                        |
| `name`               | Le nom affiché aux joueurs.                                                                                                                                                                                                                                                                                                                                                     |
| `description`        | La description courte.                                                                                                                                                                                                                                                                                                                                                          |
| `lastVersion`        | Le plus grand numéro de version jamais attribué : un numéro n’est jamais réutilisé.                                                                                                                                                                                                                                                                                             |
| `notes`              | Les notes de chaque version, en Markdown, par numéro (par version déclarée pour un mod).                                                                                                                                                                                                                                                                                        |
| `exclude`            | Les [fichiers exclus](version-settings.md#exclure-des-fichiers) : des chemins depuis la racine de l’instance. Absent s’il n’y en a pas.                                                                                                                                                                                                                                         |
| `disabledMods`       | Les [mods désactivés chez les joueurs](version-settings.md#désactiver-des-mods-chez-les-joueurs) : pour chacun, son projet CurseForge (`addonId`, ou `null`), son fichier (`file`) et son nom (`name`). Absent s’il n’y en a pas.                                                                                                                                               |
| `keepPlayerConfigs`  | `true` pour [garder les configurations modifiées par les joueurs](version-settings.md#garder-les-configurations-des-joueurs). Absent sinon.                                                                                                                                                                                                                                     |
| `profile`            | Le profil CurseForge d’où viennent ses versions : `guid` et nom. Absent s’il n’est pas connu.                                                                                                                                                                                                                                                                                   |
| `github`             | `false` si le modpack n’est publié que sur CurseForge. Absent sinon.                                                                                                                                                                                                                                                                                                            |
| `curseforge`         | Son [projet CurseForge](publishing.md#publier-sur-curseforge) : numéro, page, fichiers joints à l’export, et le fichier CurseForge de chaque version publiée. Absent s’il n’en a pas.                                                                                                                                                                                           |
| `updates`            | Ses [mises à jour automatiques](automatic-updates.md#régler-un-modpack) : `frequency` (`scheduled`, `manual`, `never`), `schedule` (calendrier : `repeat`, `every`, `weekdays`, `monthDay`, `time`, `start`, `end`, `skipped`, `added`), `channel` (`release` ou `beta`), `pinned` (mods figés) et `autoPublish`. Absent tant qu’elles restent à la demande, sans rien d’autre. |
| `backgroundTests`    | `false` si les [parties de test](#tester-un-profil) du modpack ne se jouent pas en arrière-plan. Absent sinon.                                                                                                                                                                                                                                                                  |

Le fichier peut être modifié à la main, avec précaution : un fichier illisible, un identifiant invalide ou déjà
utilisé par un autre dossier bloquent la publication du modpack, avec un message qui dit quoi corriger.
