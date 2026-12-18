# SproutEssence store

A premium, mobile-first e-commerce application for SproutEssence. The app uses Next.js, the Cloudflare OpenNext runtime, Sites D1 storage, and a provider-neutral payment architecture.

## The beginner-friendly editing map

Almost every day-to-day business change lives in one of two files:

- `lib/catalog.ts` — product names, prices, weights, descriptions, stock, featured products, Mix Box ingredients, images, Grow Kit copy, Grow Rack pricing and confirmed specifications.
- `lib/business.ts` — phone, WhatsApp, email, Instagram, location and delivery-rule configuration.

To change a product image, add an optimized image under `public/images/products/` and update that product's `image` path in `lib/catalog.ts`. Add supporting paths to its `gallery` array; the selectable product-page gallery updates automatically.

Fields such as rack dimensions, materials and electrical details intentionally remain absent until confirmed. Add them to `rackSpecifications` in `lib/catalog.ts` when the facts are available.

## Product stock states

Each catalogue item supports:

- `in-stock`
- `low-stock`
- `out-of-stock`
- `coming-soon`

Out-of-stock and coming-soon items cannot be ordered. Checkout validates the selected product, pack size, price and quantity on the server; the owner app does not manage or decrement inventory.

## Delivery rules

Edit `deliveryConfig` in `lib/business.ts`. It currently keeps delivery pending so the site never invents a fee. The object is ready for future PIN-code, local, distance or free-delivery-threshold logic.

## Orders and enquiries

Hosted Sites uses the D1 binding named `DB`, configured in `.openai/hosting.json`. Versioned Drizzle migrations create and update the schema during deployment. Orders store a product-and-price snapshot, customer and delivery details, totals, payment state and fulfilment state. Payment-card numbers, CVV values and UPI credentials are never collected.

Checkout confirms an order only after its permanent database transaction succeeds. Retries use an idempotency key, and storage failure preserves the cart without inventing a confirmation. Receipt access requires a private HttpOnly receipt cookie. The authenticated owner app at `/owner` reads the same authoritative records and keeps an audit trail, notification inbox and durable notification jobs.

See [OWNER-APP.md](OWNER-APP.md) for installation, authorisation, notification permissions, reminder-scheduler activation, Meta setup, testing and operational limitations. Background reminders require the separate scheduler to be connected; customer messaging remains disabled while Meta setup is pending.

## Payment provider setup

The provider-neutral interface is in `lib/payments.ts`. API routes live under `app/api/payments/`. When a provider is selected:

1. Implement a provider adapter for `createPayment`, `verifyPayment`, `processWebhook`, `getPaymentStatus` and `refundPayment`.
2. Return the adapter from `getPaymentAdapter()`.
3. Add secret values through Sites environment settings; do not commit them.
4. Keep `.env.example` limited to variable names.
5. Test valid, invalid and duplicate webhook events before public launch.

Until then, checkout confirms the price-validated order and tells the customer that a representative will contact them on WhatsApp. Automatic outbound WhatsApp messages require WhatsApp Business API credentials and a configured provider; the site does not claim a message was sent without them.

## Local development

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Verification

```bash
npm test
npm run build
npm run build:sites
```

Before public launch, finalize the editable legal policies, delivery rules, Grow Kit contents, Grow Rack technical specifications and real replacement photography where available.
