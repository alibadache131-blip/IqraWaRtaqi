# « اقرأ وارتقِ » — de ce dossier à Google Play, étape par étape

Le code est déjà sur GitHub : https://github.com/alibadache131-blip/IqraWaRtaqi
Chaque envoi sur `main` compile l'application et publie une version téléchargeable (APK) dans *Releases*.

## Contenu du dossier de publication
- `IqraWaRtaqi-PlayStore.aab` : **le fichier à envoyer dans la Play Console**, déjà signé avec votre clé d'importation.
- `store/` : icône 512, bannière 1024×500, 8 captures 1080×1920.
- `FICHE_GOOGLE_PLAY.md` : nom, descriptions, réponses aux questionnaires.
- `A_GARDER_SECRET/` : votre clé d'importation (`iqra-upload.jks`) et son mot de passe. **Gardez-la précieusement (Google Drive + clé USB) et ne la publiez jamais.** Sans elle, vous ne pourrez plus envoyer de mises à jour.

## Étape 1 — Compte Google Play Console
1. play.google.com/console › compte **Personnel** (25 $ une seule fois) › vérification d'identité et du téléphone.
2. Un compte personnel récent doit faire un **test fermé : 12 testeurs minimum, inscrits 14 jours d'affilée**, avant de pouvoir publier en production. Prévoyez ~3 semaines. (Vérifiez la règle exacte dans la Console au moment de l'inscription : Google l'affiche dans le tableau de bord.)
3. Le même compte servira pour « صلاتي » et « اقرأ وارتقِ » : les mêmes proches peuvent tester les deux applications.

## Étape 2 — Créer l'application
*Créer une application* › nom `اقرأ وارتقِ – حفظ القرآن` › langue par défaut **Arabe** › Application › Gratuite.
Remplir *Tableau de bord › Configurer votre application* avec `FICHE_GOOGLE_PLAY.md` (confidentialité, accès, annonces, classification, public cible, sécurité des données, fiche Play Store : icône, bannière, captures, textes).

## Étape 3 — Test fermé (14 jours)
1. *Tester › Tests fermés › Créer un canal* › liste d'e-mails Gmail de **15 à 20 proches**.
2. *Créer une version* › accepter la **signature d'application gérée par Google** › importer `IqraWaRtaqi-PlayStore.aab` › notes de version (dans la fiche) › *Envoyer pour examen*.
3. Envoyer le lien d'inscription : chacun clique « Devenir testeur », installe depuis Google Play et **ouvre l'app plusieurs fois** pendant les 14 jours.

## Étape 4 — Production
Après 14 jours : *Demander l'accès à la production* (questionnaire sur le test) → *Production › Créer une version* avec le même AAB → publication.

## Mises à jour futures (une seule configuration à faire)
Pour que GitHub signe lui-même les prochains AAB avec votre clé :
dépôt › *Settings › Secrets and variables › Actions › New repository secret*, créer :
| Nom du secret | Valeur |
|---|---|
| `IQRA_KEYSTORE_BASE64` | tout le contenu de `A_GARDER_SECRET/iqra-upload.jks.base64.txt` |
| `IQRA_STORE_PASSWORD` | le mot de passe de `A_GARDER_SECRET/MOT_DE_PASSE.txt` |
| `IQRA_KEY_ALIAS` | `iqra` |
| `IQRA_KEY_PASSWORD` | le même mot de passe |

Ensuite, à chaque mise à jour : augmenter `versionCode` et `versionName` dans `app/build.gradle`, envoyer sur GitHub, récupérer l'AAB dans *Actions › dernière exécution › Artifacts › IqraWaRtaqi-aab-GooglePlay*, puis *Production › Créer une version*.
(Vous pouvez aussi simplement me le demander : je prépare la mise à jour et l'AAB signé.)

## Exigences techniques déjà respectées
- `targetSdk 36` (Android 16), affichage bord à bord, bouton Retour prédictif.
- Autorisations : Internet (récitations) et vibration uniquement. Aucune donnée collectée.
