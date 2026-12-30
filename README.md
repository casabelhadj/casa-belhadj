# CASA BELHADJ — boutique en ligne

Mobilier · Électroménager · Cuisine · Décoration, avec un seul panier pour tout.

Site statique (HTML, CSS, JavaScript) relié à **Firebase** (Firestore + Authentication).

## Pages
- **Boutique** : `index.html`
- **Administration** : `index.html#admin` (connexion avec un compte Firebase autorisé)

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | Page unique du site |
| `styles.css` | Design (minimaliste, couleurs claires) |
| `data.js` | Catalogue de départ, illustrations, photos par défaut |
| `app.js` | Boutique : catégories, articles, panier, commande |
| `admin.js` | Administration : tableau de bord, articles, commandes, clients, catégories, paramètres |
| `firebase.js` | Connexion à Firebase (configuration web publique + UID des administrateurs) |
| `firestore.rules` | Règles de sécurité à publier dans Firebase → Firestore → Règles |
| `images/` | Logo, photos des catégories et du diaporama |

## Lancer le site sur l'ordinateur
Le site doit être servi par un petit serveur web (pas ouvert en double-cliquant), par exemple :

```
python -m http.server 5173
```

puis ouvrir http://localhost:5173

## Administrateurs
Les comptes autorisés sont listés par leur UID dans `firebase.js` **et** dans `firestore.rules`.
Après une modification de `firestore.rules`, la recopier dans Firebase et cliquer sur **Publier**.

## Alerte de nouvelle commande

Chaque commande est envoyée au script Google du gérant (`notification.gs`, adresse `NOTIFY_URL` dans `data.js`).
Le script envoie un e-mail avec le client et les articles, puis tente une alerte ntfy (parfois refusée par ntfy).
Modifier `notification.gs` ici ne suffit pas : il faut aussi le recoller dans script.google.com, puis Déployer → Gérer les déploiements → Nouvelle version.
