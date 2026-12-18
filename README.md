# SproutEssence

[sproutessence.com](https://sproutessence.com/) · [Shop](https://sproutessence.com/shop) · [Grow at home](https://sproutessence.com/grow-at-home)

SproutEssence is a microgreens storefront based in Noida. The catalogue covers nine fresh varieties, six mixes, a grow kit and two rack sizes. The store and the mobile owner dashboard share an order database.

<img src="public/images/brand/hero-microgreens.webp" width="680" alt="SproutEssence microgreens">

## From catalogue to order

1. [The catalogue](lib/catalog.ts) defines pack sizes, prices, availability and product photos. [Product pages](components/ProductDetails.tsx) and the [shop](components/ShopCatalogue.tsx) read from the same list.
2. [The cart](components/CartProvider.tsx) keeps the selection while the customer browses. On checkout, [the server](lib/orders.ts) checks the items against the catalogue and records the agreed prices.
3. A retry reuses the checkout request ID. If storage fails, the customer keeps the cart and can try again. A receipt cookie protects order details.
4. [The owner dashboard](components/OwnerApp.tsx) handles fulfilment, reminders and customer follow-up. Completing delivery and recording payment are separate actions.

## Run locally

Use Node.js 24 and npm. The storefront uses Next.js, React and TypeScript. OpenNext connects the deployed app to Cloudflare Workers and D1.

```sh
npm ci
npm test
npm run dev
```

Open [localhost:3000](http://localhost:3000) for the storefront. Use `npm run build` for a production build. For Worker development, apply the local migration with `npx wrangler d1 migrations apply DB --local` and run `npm run preview`. A working checkout needs a DB binding and a private `ORDER_TOKEN_SECRET`. Owner access also requires a trusted identity provider and configured owner membership.

## Maintenance

| Change | Files |
| --- | --- |
| Products and images | [Catalogue](lib/catalog.ts) and [photography](public/images/products) |
| Business and delivery details | [Business settings](lib/business.ts) |
| Order storage | [Database schema](db/schema.ts) and [migrations](drizzle) |
| Owner notifications | [Job processing](lib/owner/jobs.ts) and [scheduler](scheduler) |
| Verification | [Catalogue and order tests](tests) |

[Storefront notes](STOREFRONT.md) explain inventory and checkout rules. [Owner operations](OWNER-APP.md) covers access, device setup and notifications. Delivery charges require confirmation. The payment adapter and automatic WhatsApp messaging require separate provider setup.

This public copy of the ChatGPT Sites project includes the source, public images and deployment templates. Use [.env.example](.env.example) for variable names and supply secrets privately. The hosting project ID is unset. Configure your own project before running the Sites packaging step. Never expose the owner API behind a proxy that accepts user-supplied identity headers.

The source license is in [LICENSE](LICENSE). Product images, logos and brand assets retain their respective rights.
