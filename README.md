# Coyote Web

Application Web progressive mobile de navigation et d'aide à la conduite, indépendante des services propriétaires Coyote.

## Dépôt
- PWA : GitHub Pages
- Backend prévu : Supabase (PostgreSQL/PostGIS, Auth, Realtime, Edge Functions)
- Cartographie : OpenStreetMap / Leaflet

## État
La version publiée actuellement reste le tableau de bord GPS V1 (vitesse GPS, cap, position et seuil sonore manuel).

La fondation V2 est ajoutée dans ce dépôt :
- `supabase/migrations/` : schéma PostGIS, signalements communautaires, votes, trajets, RLS et RPC de proximité.
- `supabase/functions/road-speed-limit/` : prototype de recherche de limitation OSM autour d'une position GPS.
- `docs/V2_ROADMAP.md` : périmètre et étapes.
- `docs/SUPABASE_SETUP.md` : installation du backend.

## Mise en route du backend
Voir [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md). Il faut créer ton propre projet Supabase et fournir son URL et sa clé publishable. Aucune clé secrète ne doit être placée dans le dépôt ou dans le navigateur.

## Limites actuelles
La V2 n'est pas encore intégrée à l'interface et n'est pas un équivalent opérationnel de Coyote. La recherche de vitesse OSM est approximative et peut être indisponible ou incomplète. Les alertes communautaires, la synthèse vocale complète et l'enregistrement des trajets restent à intégrer.

En France, le projet est conçu pour diffuser des alertes de danger conformes à la réglementation, sans localisation précise des radars. Les panneaux et règles de circulation priment toujours sur toute estimation cartographique.

Sur iPhone, Chrome/PWA ne garantit pas le suivi GPS permanent en arrière-plan ou écran verrouillé.
