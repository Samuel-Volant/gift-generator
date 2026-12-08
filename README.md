# GiftGenius

GiftGenius aide à choisir un cadeau à partir d’un portrait détaillé du destinataire. Une recherche regroupe les idées, les favoris et les rejets pour un destinataire et une occasion. Les portraits et les recherches sont enregistrés dans le navigateur. Les informations utilisées pour la génération sont envoyées au fournisseur configuré.

## Démarrage

1. Installez les dépendances avec `npm ci`.
2. Créez `.env.local` à partir de `.env.example`. Configurez `GEMINI_API_KEY`, `GROQ_API_KEY` ou les deux. Avec deux clés, la génération peut basculer entre fournisseurs.
3. Lancez `npm run dev` et ouvrez [GiftGenius en local](http://localhost:3000).

`GIFT_PRIMARY_PROVIDER` fixe le premier fournisseur. `GEMINI_MODEL` et `GROQ_MODEL` désignent les modèles configurés côté serveur. Les choix avancés du client peuvent changer l’ordre de préférence. Vérifiez la génération avec les clés et modèles du déploiement. Chaque tentative peut durer jusqu’à 11 secondes, avec au plus deux tentatives. Les montants des cartes sont des estimations. Un plafond impératif est contrôlé à partir de la borne haute estimée.

## Vérification

- `npm test` exécute les tests locaux sans appeler de modèle.
- `GIFT_EVAL_LOCAL=1 npm run eval:gifts` utilise les clés locales et envoie les portraits fictifs aux vrais fournisseurs. Pour tester une clé seule, ajoutez `GIFT_EVAL_PROVIDER=google` ou `GIFT_EVAL_PROVIDER=groq`. Chaque résultat contient les idées, le nombre de types représentés et la durée. L’évaluation vérifie automatiquement les plafonds, les exclusions explicites et les répétitions de titre.
- `GIFT_EVAL_URL=https://votre-site.example npm run eval:gifts` vérifie la génération via le déploiement sur un seul portrait. La tâche GitHub Actions correspondante peut s’exécuter manuellement ou lors d’un déploiement Production réussi. Définissez `GIFT_DEPLOYMENT_URL` dans les variables du dépôt pour changer la cible.

Pour comparer deux lots réels, attribuez à chaque idée un point par question à laquelle vous répondez oui.

- Les raisons s’appuient-elles sur un détail précis du portrait ?
- L’idée apporte-t-elle quelque chose au-delà d’une suggestion évidente pour ce centre d’intérêt ?
- La prochaine action permet-elle de trouver, préparer ou réserver concrètement le cadeau ?

Les journaux `[gift-generation]` indiquent le fournisseur, le résultat et la durée des tentatives. Les événements `[gift-request]` indiquent le résultat et la durée de la demande complète. Pour compter les premiers lots affichés et ceux ayant suscité au moins un favori, activez `GIFT_METRICS_ENABLED=1` et `NEXT_PUBLIC_GIFT_METRICS_ENABLED=1` dans le déploiement. Les événements `[gift-metrics]` ne contiennent ni titre, ni portrait, ni identifiant. Le rapport `first_lot_kept / first_lot_shown` est une indication agrégée, sensible au délai entre l’affichage et la mise en favori.
