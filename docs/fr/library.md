# La bibliothèque

La Bibliothèque liste les modpacks publiés sur le dépôt suivi. Elle les installe dans CurseForge, les met à jour, et
indique ceux qui sont déjà présents sur le PC.

## Ce que montre la bibliothèque

**Le grand bandeau** présente le modpack mis à jour le plus récemment : la date de sa dernière sortie, son nom, sa
version, sa description et ses caractéristiques (version de Minecraft, mod loader, nombre de mods, taille). Sur un
grand écran, un encart **Nouveautés de la vN** reprend le début de ses notes de version ; **Tout lire** ouvre le
panneau de détails.

**Autres modpacks** liste les suivants, du plus récemment mis à jour au plus ancien. Chaque carte montre l’image du
modpack, son numéro de version, sa date de publication, le début de sa description, ses caractéristiques, le bouton
d’installation et un bouton **Détails** (ⓘ).

Des bandeaux s’affichent en haut de la liste quand c’est utile :

- **CurseForge n’est pas installé** : il est nécessaire pour jouer (voir [CurseForge](curseforge.md)) ;
- **Liste non actualisée** : GitHub n’a pas pu être joint, la liste affichée est la dernière connue (voir
  [Actualiser la liste](#actualiser-la-liste)) ;
- **Ajouter un raccourci ?** : proposé tant qu’aucune réponse n’a été donnée (voir
  [Installation](installation.md#le-raccourci-sur-le-bureau)).

## Les pastilles

Les pastilles posées sur un modpack résument ce qui en est déjà installé :

| Pastille                        | Signification                                                                                                                                                                                                                                               |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Version sur CurseForge : v2** | CurseForge contient la v2 de ce modpack. Elle est verte si c’est la dernière version, bleue sinon. Avec plusieurs profils, toutes les versions sont citées (« Versions sur CurseForge : v1 et v3 »). Le survol de la pastille montre les profils concernés. |
| **Mise à jour disponible**      | Le profil installé par l’application a une version plus ancienne que la dernière publiée.                                                                                                                                                                   |
| **v2 installée**                | L’application a installé la v2, mais cette version n’est plus publiée sur GitHub.                                                                                                                                                                           |

Dans l’historique des versions, d’autres pastilles marquent la **Dernière** version, une version **Bêta** (publiée
comme préversion sur GitHub) et chaque **Version sur CurseForge**.

## Installer un modpack

1. Cliquer sur **Installer**, sur la carte du modpack ou dans son panneau de détails.
2. Le bouton devient une barre de progression : **Préparation…**, **Téléchargement** (avec le pourcentage et le
   débit), **Vérification…**, **Extraction**, puis **Ajout à CurseForge…**
3. Une notification confirme l’installation, et CurseForge s’ouvre (sauf si ce réglage est désactivé) : le modpack
   est dans l’onglet Minecraft.

La croix au bout de la barre annule l’installation pendant la préparation, le téléchargement et l’extraction ; la
dernière étape ne s’interrompt pas, pour ne jamais laisser un profil à moitié en place. Une seule installation se
fait à la fois.

Ce qui se passe pendant l’installation :

- le zip est téléchargé dans un dossier temporaire, puis son **empreinte SHA-256** est comparée à celle publiée avec
  la version : un fichier abîmé ou modifié est refusé ;
- son contenu est extrait dans un dossier de travail situé sur le même disque que les instances, puis déplacé d’un
  bloc dans le dossier `Instances` de CurseForge : CurseForge ne voit jamais un modpack à moitié extrait ;
- le profil prend le nom du modpack (« Hardcore Endgame (2) » si un dossier porte déjà ce nom), et les chemins de
  son fichier `minecraftinstance.json` sont adaptés au PC ;
- l’image du modpack devient l’image du profil dans CurseForge ;
- les mods que le publieur propose en option sont installés **désactivés** : CurseForge les affiche dans le profil,
  et chacun s’active d’un clic ;
- un petit fichier `.modding-manager.json` est ajouté au profil : c’est ce qui permet à l’application de le
  reconnaître et de le mettre à jour plus tard.

> [!TIP]
> Si CurseForge était déjà ouvert, il peut ne pas afficher le nouveau modpack tout de suite : la notification reste
> alors affichée et propose **Relancer CurseForge**. Voir
> [Quand CurseForge était déjà ouvert](curseforge.md#quand-curseforge-était-déjà-ouvert).

## Mettre à jour un modpack

Quand une nouvelle version d’un modpack installé est publiée, la pastille **Mise à jour disponible** apparaît et le
bouton devient **Mettre à jour**. La mise à jour se fait **sur place**, dans le même profil CurseForge : les mondes
et les réglages sont conservés.

| Ce qui est conservé tel quel                                                                                                                                                                                                                                                         | Ce qui est fusionné                                                                                                                                                                                                                                                                                                              | Ce qui est remplacé                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Options du jeu (`options.txt`, `optionsof.txt`, `optionsshaders.txt`), serveurs (`servers.dat`), historique des commandes, journaux (`logs`, `crash-reports`), cartes JourneyMap et Xaero’s, dossier `local`, et l’état des mods activés ou désactivés par le joueur dans CurseForge | **Les mondes** (`saves`), captures d’écran, schémas et sauvegardes (`backups`) : rien n’est perdu, la version du joueur l’emporte en cas de doublon. Packs de ressources et de shaders : les ajouts du joueur restent, ceux du modpack l’emportent en cas de doublon. Configurations, si le publieur l’a choisi : voir plus bas. | Tout le reste de ce que fournit le modpack : mods, configurations, scripts… |

Les réglages du profil sont conservés eux aussi : mémoire allouée, arguments Java, nombre de parties, date de
dernière partie et image du profil. Les fichiers et dossiers ajoutés à la main à la racine du profil restent en
place ; ceux que l’ancienne version du modpack fournissait et que la nouvelle n’a plus sont retirés.

**Les mods activés ou désactivés** : un mod activé ou désactivé par le joueur dans CurseForge garde ce choix dans la
nouvelle version, même quand son fichier change. Un mod dont l’état n’a pas été changé suit le choix du publieur.

**Les configurations** : si le publieur a choisi de garder les configurations modifiées par les joueurs, un fichier
du dossier `config` modifié par le joueur est gardé tel quel ; les autres suivent la nouvelle version. La
notification de mise à jour dit combien de fichiers ont été gardés. Sinon, le dossier `config` est remplacé comme
les autres (voir [Garder les configurations des joueurs](version-settings.md#garder-les-configurations-des-joueurs)).

> [!WARNING]
> Un dossier fourni par le modpack, comme `mods`, est remplacé **en entier** par celui de la nouvelle version : un
> mod ajouté à la main dans `mods` ne survit pas à la mise à jour (un mod ajouté depuis la Bibliothèque, si : voir
> [Mods, packs de ressources et shaders](#mods-packs-de-ressources-et-shaders)), pas plus qu’une configuration modifiée quand le
> publieur n’a pas choisi de les garder. Mieux vaut garder une copie de ce qui a été changé, ou demander au
> publieur de l’intégrer au modpack.

La mise à jour est sûre : l’ancienne version est mise de côté en un seul déplacement avant que la nouvelle prenne sa
place. Si quelque chose échoue, rien n’est supprimé et le message indique le dossier où se trouvent les fichiers.

> [!IMPORTANT]
> Fermer Minecraft avant de mettre à jour un modpack : l’application refuse de toucher à un profil pendant qu’une
> partie tourne avec lui.

### Mise à jour automatique

Avec **Paramètres → Démarrage et mises à jour → Mettre à jour les modpacks automatiquement** (activé par défaut), une
nouvelle version d’un modpack installé s’installe d’elle-même dès que l’application la trouve, sans clic : toutes les
5 minutes par défaut (de chaque minute à toutes les 6 heures, selon **Vérifier les modpacks publiés**), que la fenêtre
soit ouverte ou fermée. La mise à jour est la même qu’avec le bouton **Mettre à jour** : mondes, réglages et choix du
joueur sont conservés.

- Pendant une partie lancée avec ce modpack, la mise à jour attend que le jeu soit fermé.
- Fenêtre ouverte, la progression s’affiche sur la carte du modpack, et une notification annonce la nouvelle version.
  Fenêtre fermée, une notification Windows l’annonce ; un clic dessus ouvre l’application.
- CurseForge ne relit ses profils qu’à son démarrage : s’il était ouvert, la notification propose **Relancer
  CurseForge** pour qu’il affiche la nouvelle version. L’application ne l’ouvre jamais d’elle-même pour une mise à jour
  automatique.
- Une mise à jour qui échoue est annoncée une fois, puis retentée une heure plus tard. Annulée (bouton de la barre de
  progression), elle attend aussi une heure.
- Un joueur qui revient à une version précédente (voir [Installer une autre version](#installer-une-autre-version))
  la garde : seule une version publiée ensuite s’installe d’elle-même.
- Seuls les profils installés par l’application sont mis à jour, jamais un profil créé dans CurseForge ou à la main.

## Installer une autre version

Dans le panneau de détails du modpack, la section **Historique des versions** liste toutes les versions publiées.
Un clic sur une version l’affiche, puis **Installer la vN** l’installe.

L’application gère **un profil par modpack** : si le modpack est déjà installé par l’application, son profil passe à
la version choisie, en conservant les données du joueur comme pour une mise à jour. C’est utile pour revenir à une
version précédente. Quand une version plus récente sort, la pastille **Mise à jour disponible** réapparaît.

## Mods, packs de ressources et shaders

Sous les modpacks, la Bibliothèque montre aussi les **mods**, **packs de ressources** et **shaders** publiés dans le
même dépôt, chacun dans sa section. Chaque carte donne son nom, sa dernière version, ses versions de Minecraft et,
pour un mod, son chargeur (Fabric, Forge…) ; **Dans N profils** indique où il est déjà ajouté.

Un clic ouvre sa fiche : description, choix de la version, notes de la version, et la liste des **profils installés
par l’application**. Seulement ceux-là : un profil créé dans CurseForge ou à la main n’est jamais modifié. Pour
chaque profil :

- **Ajouter** télécharge le fichier de la version choisie, vérifie son empreinte, puis le pose dans le dossier qui
  convient (`mods`, `resourcepacks` ou `shaderpacks`). Un mod est chargé au prochain lancement du profil ; un pack de
  ressources ou un shader se choisit ensuite dans les options du jeu (un shader demande Iris ou OptiFine) ;
- **Installer cette version** remplace la version déjà ajoutée par celle choisie ;
- **Retirer** supprime le fichier du profil.

Un profil qui ne convient pas est signalé, sans bouton : version de Minecraft différente, ou autre chargeur de mods
(un profil Quilt accepte les mods Fabric). L’ajout est aussi refusé quand un fichier du même nom est déjà dans le
profil sans venir de la Bibliothèque (fourni par le modpack, ou posé à la main).

Les ajouts sont notés dans le marqueur du profil (voir [Dans un profil installé](files.md#dans-un-profil-installé)) :
quand le modpack se met à jour, ils sont remis dans la nouvelle version, sauf si celle-ci fournit elle-même un
fichier du même nom.

## Le panneau de détails

Le panneau s’ouvre avec **Détails et versions** (grand bandeau), le bouton **Détails** d’une carte, ou un clic sur
l’image d’une carte. Il présente :

- l’image, les pastilles, le nom et la description du modpack ;
- le bouton d’installation de la version affichée, **Ouvrir le dossier** (le dossier du profil, s’il est installé)
  et **GitHub** (la page de la release) ;
- les caractéristiques de la version : numéro, version de Minecraft, mod loader, nombre de mods, taille, date de
  publication ;
- les profils CurseForge qui contiennent une version de ce modpack, et leur emplacement ;
- les **notes de la version** affichée ;
- l’**historique des versions**.

`Échap` ou un clic à côté du panneau le referme.

## Les profils créés à la main

L’application reconnaît aussi les profils qu’elle n’a pas installés : un zip importé à la main dans CurseForge, ou
le profil d’origine du publieur. Elle compare leurs mods (le nom et la taille de chaque fichier `.jar` du dossier
`mods`) à ceux de chaque version publiée : un profil qui a exactement les mêmes mods qu’une version **est** cette
version, et la pastille **Version sur CurseForge** l’indique.

Un tel profil n’est jamais modifié par l’application : **Installer** crée un profil à part, que l’application gérera
ensuite. Le profil existant reste intact.

> [!NOTE]
> La reconnaissance se fait sur les mods seulement : un profil dont seules les configurations ont changé est toujours
> reconnu comme la même version.

## Actualiser la liste

La liste se met à jour toute seule :

- au lancement de l’application ;
- régulièrement tant que l’application tourne, fenêtre ouverte ou fermée : toutes les 5 minutes par défaut, de
  chaque minute à toutes les 6 heures selon **Paramètres → Démarrage et mises à jour → Vérifier les modpacks
  publiés**, et au réveil du PC ;
- après une publication depuis le Studio.

Le bouton **Actualiser** (les deux flèches de la barre de titre) relit GitHub tout de suite. Les profils CurseForge,
eux, sont relus à chaque retour sur la fenêtre : un profil supprimé dans CurseForge disparaît aussitôt de
l’application.

**Hors ligne**, l’application affiche la dernière liste connue, avec le bandeau **Liste non actualisée** et un bouton
**Réessayer**. L’installation d’un modpack demande, elle, une connexion.

> [!NOTE]
> Sans compte, GitHub autorise 60 lectures de son API par heure depuis une même adresse IP. Une vérification régulière
> lit donc d’abord le flux des releases du dépôt (`releases.atom`, hors de cette limite), et l’API seulement quand il a
> changé, quand une release vient d’être publiée et attend encore ses fichiers, ou toutes les 30 minutes. Si la limite
> est atteinte (plusieurs PC derrière la même box qui actualisent souvent…), l’application indique l’heure à laquelle
> réessayer.

## Suivre les modpacks d’un autre publieur

Par défaut, la Bibliothèque affiche les modpacks du dépôt `WolfGang-PRoxa/minecraft-modding-manager`. Pour suivre
ceux d’un autre publieur :

1. Ouvrir **Paramètres → Utilisation**.
2. À la ligne **Modpacks de**, cliquer sur **Changer**.
3. Saisir le dépôt du publieur, sous la forme `propriétaire/dépôt` ou en collant son adresse `github.com`.
4. Cliquer sur **Enregistrer** : l’application vérifie que le dépôt existe et qu’il est public, puis recharge la
   liste.

> [!WARNING]
> Un modpack contient des mods, c’est-à-dire du code qui s’exécute sur le PC pendant une partie. L’application vérifie
> que les fichiers reçus sont bien ceux que le publieur a mis en ligne, pas ce qu’ils font : suivre un dépôt, c’est
> faire confiance à son auteur. Un avertissement le rappelle dès qu’un autre dépôt que celui par défaut est saisi.

**Revenir à WolfGang-PRoxa/minecraft-modding-manager** rétablit le dépôt par défaut. Les modpacks déjà installés
restent dans CurseForge quel que soit le dépôt suivi.
