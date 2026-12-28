# Coyote Web — prototype GPS

Prototype de tableau de bord Web mobile : vitesse GPS, position sur carte, cap, précision et alerte sonore locale sur une limite choisie.

## Fonctionnalités
- Géolocalisation via `navigator.geolocation.watchPosition`.
- Vitesse calculée à partir des données GPS du téléphone.
- Carte OpenStreetMap avec position et cercle de précision (Leaflet).
- Cap lorsque le navigateur fournit les données de boussole.
- Limite de vitesse réglable et signal sonore local en cas de dépassement.
- Manifest PWA et service worker pour mettre en cache la coque de l'application.

## Limites importantes
Ce dépôt est une réécriture Web indépendante, pas une conversion exécutable de l'APK Android. L'APK original s'appuie sur des composants natifs et des services propriétaires (authentification, données cartographiques, bases distantes, alerting et contenu géographique). Ces services ne sont pas transposés par ce prototype.

Les limites de vitesse ne sont **pas détectées automatiquement** : l'utilisateur choisit une valeur. Les alertes ne sont **pas des alertes communautaires ou officielles Coyote**. Aucun compte, abonnement ou serveur Coyote n'est utilisé.

Sur iPhone, la géolocalisation nécessite HTTPS et une autorisation explicite. iOS/Chrome peut suspendre le suivi lorsque la page passe en arrière-plan ou que l'écran est verrouillé. La PWA ne garantit donc pas un guidage permanent écran éteint.

La carte utilise les tuiles OpenStreetMap et nécessite une connexion Internet. Respecter la politique d'utilisation des tuiles OpenStreetMap.

## Déploiement GitHub Pages
Dans GitHub : Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/(root)`.
Après activation de Pages, le site sera disponible à l'adresse `https://cbt135.github.io/coyote/`.

## Installation sur iPhone
Ouvrir l'URL publiée, autoriser la localisation, puis utiliser le menu de partage du navigateur → Ajouter à l'écran d'accueil. Les possibilités d'installation PWA sur iOS dépendent de la version du système.
