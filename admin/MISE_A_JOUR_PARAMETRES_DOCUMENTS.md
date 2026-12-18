# Mise à jour StagePro — Paramètres et espace documentaire

Cette version ajoute :
- Une page Paramètres accessible depuis le menu de chaque rôle : langue préférée, mode clair/sombre, couleur d’accent, affichage compact, notifications et section sécurité.
- Enregistrement local des préférences dans le navigateur.
- Un accès direct aux paramètres depuis le tableau de bord administrateur.
- Une interface d’administration des dossiers avec recherche, filtres, compteurs et date/type du fichier.
- Copie des cinq modèles Word officiels dans `frontend/public/modeles` pour les liens de téléchargement déjà définis.

## Limites à connaître
- Le choix de langue est mémorisé, mais la traduction intégrale de toutes les pages n’est pas encore branchée sur un système i18n.
- Le formulaire de mot de passe explique que l’API doit être connectée : il ne change pas le mot de passe côté serveur.
- Le mode sombre est appliqué aux principaux composants communs ; certaines pages spécifiques peuvent nécessiter un ajustement visuel.
- Le backend actuel remplace le document courant lors d’un nouveau dépôt. Pour respecter totalement l’historique des versions demandé dans la spécification, une migration PostgreSQL et une table de versions doivent être ajoutées avant mise en production.
- Le backend valide le type MIME et limite les fichiers à 10 Mo. Une vérification réelle du contenu (signature magique), antivirus et stockage objet privé restent recommandés avant déploiement.
- La validation admin actuelle accepte ou demande une correction via les statuts déjà présents. Les événements détaillés d’historique et l’export Excel automatique ne sont pas ajoutés par cette mise à jour.

Lancer le frontend depuis `StagePro-Universite/frontend` :
`npm.cmd install`
`npm.cmd run dev`

## Mise à jour : barre du haut façon Facebook + menu latéral ☰

- Barre du haut : bouton ☰, titre, cloche de notifications (avec compteur) et menu du compte.
- Le compte affiche la **photo** si elle existe, sinon la **première lettre de l'e-mail** en majuscule. Le nom vient du compte connecté (`user.nom`, sinon la partie avant `@` de l'e-mail).
- Clic sur la photo ou le nom : Profil · Paramètres · Sécurité · Déconnexion.
- Le menu latéral est **caché par défaut** pour tous les rôles et toutes les pages ; il s'ouvre avec ☰ (Échap, clic à l'extérieur ou ✕ pour fermer). Tableau de bord, documents et paramètres y sont regroupés.
- Photo de profil : ajout/suppression depuis la page Profil. Elle est gardée **sur l'appareil** (`localStorage`) car le back-end n'a pas encore de colonne photo ; si l'API renvoie `user.photo`, elle sera utilisée.
- La déconnexion ne vide plus tout le `localStorage` (les préférences et la photo sont conservées).
