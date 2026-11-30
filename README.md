# PausePay (recréation v1.1.0)

Application Android (Expo / React Native) qui bloque les applications de votre
choix grâce à un **service d'accessibilité**, avec un système de **crédits
fictifs** : tant que le mode blocage est actif, vous gagnez des crédits, et vous
pouvez en dépenser pour débloquer une application bloquée pendant 5 minutes.

Recréée depuis les APK 1.0.x (Google Drive) et la conversation Manus associée,
puis améliorée (voir « Nouveautés v1.1.0 »).

## Fonctionnement

- **Module natif local `modules/pausepay-usage`** (Expo local module) :
  - `PausePayAccessibilityService` : service d'accessibilité qui surveille
    `TYPE_WINDOW_STATE_CHANGED`, enregistre le temps d'usage de chaque
    application et, si l'application au premier plan est bloquée (et non
    débloquée temporairement), ouvre l'écran plein écran
    `BlockOverlayActivity` puis renvoie l'utilisateur en arrière
    (`GLOBAL_ACTION_BACK`).
  - `BlockOverlayActivity` : écran de pause « application bloquée », avec le
    solde de crédits et le bouton « Payer 10 crédits pour 5 min ».
  - `UsagePrefs` : persistance native (SharedPreferences) du mode blocage, de
    la liste des applications bloquées, des crédits fictifs, des déblocages
    temporaires et du temps d'usage du jour.
- **Interface React Native** (`App.tsx`, `src/`) :
  - premier démarrage : activation du service d'accessibilité (ouverture des
    réglages + vérification automatique), puis **sélecteur d'applications avec
    recherche et icônes** ;
  - écran d'accueil : solde de crédits, interrupteur « Mode blocage », liste des
    applications bloquées avec leur usage du jour et le bouton de déblocage
    payant, statistiques d'usage.

## Prérequis

- Node.js 22+, un compte EAS (`eas login`) pour les builds cloud, ou Android
  Studio + JDK 17 pour un build local.

## Commandes

```bash
npm install
npm test            # tests unitaires (jest)
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npx expo prebuild   # génère android/ (modules/ est auto-lié)
npm run android     # build local + run sur appareil/émulateur
npm run build:android  # build APK via EAS
```

## Nouveautés v1.1.0 (par rapport aux APK 1.0.x)

- **Mode blocage corrigé** : vérification de l'application au premier plan dès
  la connexion du service (`rootInActiveWindow`) et dès l'activation du mode
  blocage, anti-rebond (2 s) pour éviter les boucles d'overlay, filtrage de
  notre propre package, et retour arrière global après l'overlay.
- **Sélecteur d'applications amélioré** : champ de recherche (insensible à la
  casse et aux accents, recherche aussi dans le nom du package) et affichage
  des **icônes des applications** à côté de leur nom.
- Crédits fictifs persistés côté natif (ils continuent de tourner même si
  l'app JS est fermée), déblocage temporaire « 10 crédits = 5 min » disponible
  directement depuis l'écran de blocage.
- **Planning horaire de blocage** : jours de la semaine + plage horaire
  (22:00 → 07:00 par défaut, plages de nuit gérées) ; le blocage s'active
  automatiquement dans la plage, indépendamment du bouton « Mode blocage ».
- **Statistiques hebdomadaires** : temps d'usage des 7 derniers jours (barres)
  et top 3 des applications les plus utilisées, suivis côté natif.
- **Thème clair / sombre** avec bascule dans l'en-tête, persisté localement.
- Temps d'usage du jour par application, affiché dans la liste.
- Tests unitaires (crédits, recherche, planning, formatage), `tsc --noEmit` et eslint.

## CI (GitHub Actions)

`.github/workflows/ci.yml` exécute à chaque push/PR : `eslint`, `tsc --noEmit`,
`jest`, puis un **build APK via EAS** (`eas build --platform android --profile
production`). Le build EAS ne se lance que si le secret **`EXPO_TOKEN`** est
configuré dans les réglages du dépôt (Settings → Secrets and variables →
Actions) : crée un token « Access Token » sur ton compte Expo
(expo.dev → Access Tokens) et ajoute-le comme secret `EXPO_TOKEN`.

## Note sur les permissions

`QUERY_ALL_PACKAGES` est déclaré pour lister toutes les applications
installées dans le sélecteur (installation par APK hors store). Le service
d'accessibilité ne lit que le nom du package au premier plan ; aucune donnée
n'est envoyée sur Internet.
