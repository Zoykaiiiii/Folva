# Whop pour Folva (paiement réel)

Quatre offres, sans frais initiaux ni essai. Mensuel (30 jours) : Pro à 7,99 € TTC et Worker à 14,99 € TTC. Annuel (365 jours, 12 mois à -20 %) : Pro à 76,70 € TTC et Worker à 143,90 € TTC. Le prix affiché par Folva vient de `public.plans`. Avant chaque checkout, le serveur vérifie que la variante Whop a exactement ce prix, en euros, **TVA incluse**. Sinon il refuse le paiement (`offer_unavailable`).

Le navigateur envoie seulement le plan (`pro` ou `worker`) et la durée (`an` ou `mois`). Le compte Whop, la variante et le prix viennent du serveur. Seul le webhook signé par Whop donne des droits, en écrivant dans `public.abonnements`.

## Mise en place

1. **Base** : appliquer la migration `20261214150000_whop_reel.sql` sur le projet de production (vérifier ensuite avec `verifier-migrations.sql`).
2. **Whop** ([tableau développeur](https://whop.com/dashboard/developer)) : créer une clé Company/Account API avec la lecture des plans, des produits et des membres, la lecture du solde, la création de checkouts et de webhooks. Créer deux variantes récurrentes de 30 jours, en EUR, **TVA incluse**, frais initiaux 0 €, sans essai : Pro 7,99 € et Worker 14,99 €, puis deux variantes de 365 jours : Pro 76,70 € et Worker 143,90 €. `GET https://api.whop.com/api/v1/accounts/me` doit donner l'identifiant `biz_…`, le statut `active` et `capabilities.accept_card_payments = active`.
3. **Fonction** : `supabase functions deploy whop --project-ref <ref-de-production>`. Webhook : `https://<ref>.supabase.co/functions/v1/whop/webhook`.
4. **Webhook Whop** : `POST https://api.whop.com/api/v1/webhooks` avec le corps ci-dessous, depuis le terminal uniquement. Garder la valeur `webhook_secret` de la réponse.
   ```json
   {
     "resource_id": "biz_…",
     "url": "https://<ref>.supabase.co/functions/v1/whop/webhook",
     "api_version_date": "2026-11-20",
     "events": ["payment.succeeded", "membership.updated"]
   }
   ```
5. **Secrets** : renseigner les huit variables de [whop.env.example](whop.env.example) dans Supabase > Edge Functions > Secrets. `WHOP_DASHBOARD_URL` reçoit l'adresse complète du tableau jusqu'à `/espace`, sans paramètres.
6. **Ouvrir la vente** : passer `const WHOP_ON = false;` à `true` dans `site/dashboard.html` et `VENTE.ouverte` dans `prototype/components/landing/achat.ts`, ensemble. Ouverte le 24 déc. 2026 par décision de Damien, alors que `site/legal.html` a encore des champs « À remplir » : à compléter en premier. Tant que c'est `false`, les boutons disent « Le paiement n'est pas encore ouvert » et rien n'est débité.

## Test réel avant d'annoncer

Avec ton propre compte : acheter Pro (7,99 €). Vérifier dans Whop que `payment.succeeded` a été livré, puis que le compte passe Pro dans Folva. Rembourser depuis Whop et terminer l'accès : le compte repasse Gratuit au `membership.updated`. Refaire le même test avec Worker.

## Limites connues

- Abonnement annuel : les CGV promettent un email entre trois mois et un mois avant l'échéance (article L215-1). Rien ne l'envoie encore.
- Quand un prix change dans `public.plans`, changer aussi les variantes Whop le même jour, sinon le paiement est refusé.
- Passer de Pro à Worker (ou l'inverse) n'est pas automatique : la carte affiche « Pour changer de plan, écris-nous ».
- La résiliation se fait dans l'espace Whop du client. Il manque un lien « Gérer mon abonnement » dans Folva.

## Tests automatisés

`tests/whop.check.ts` crée deux comptes sur un Supabase **local** et simule uniquement l'API et les notifications Whop (Pro, Worker, signature, répétitions, fin des droits).

```sh
WHOP_TEST_SUPABASE_URL=… WHOP_TEST_SUPABASE_PUBLISHABLE_KEY=… WHOP_TEST_SUPABASE_SECRET_KEY=… \
  deno test --allow-env --allow-net tests/whop.check.ts
NODE_PATH=~/pw/node_modules node tests/paywall.check.cjs
```
