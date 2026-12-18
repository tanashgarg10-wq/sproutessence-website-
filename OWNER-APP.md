# SproutEssence Orders — operations and deployment

## What changed

The public shop and `/owner` use the same existing Sites D1 `orders` records. The shop remains public; every owner API requires Sites' verified ChatGPT identity, an explicit active membership and a valid device session. The configured bootstrap owner is the existing Site owner's ChatGPT email. Staff can only be added explicitly by that owner. No public registration grants access.

The previous checkout could report success using memory or a browser-only order when D1 failed. That fallback is removed. A successful checkout now atomically saves the order, a unique checkout request, a protected receipt, audit information, reminder state and an initial notification outbox event. Server catalogue prices and pack sizes determine totals. Checkout failures retain the cart; retries with the same request reuse the saved order. Existing orders are preserved. Old browser-only confirmations cannot be recovered from the server.

Owner features: counts and filters; server search and date filtering; pages of 30 orders; urgency sorting; independent acknowledgement, fulfilment, payment and message status; direct completion/cancellation with confirmation; owner reopening; delivery deadlines in IST; private notes; customer contact corrections; notification inbox; device and staff management; quiet hours and reminder settings. Payment status is never changed by fulfilment actions. All owner changes use version checks and audit records.

## Installation and actual platform limits

This deliverable is an installable progressive web app, not an App Store binary. Open `https://sproutessence.com/owner`.

- iPhone/iPad: iOS/iPadOS 16.4 or later; Safari → Share → Add to Home Screen; launch that icon, sign in, then Settings → Enable notifications.
- Android: Chrome → menu → Install app/Add to Home screen; launch it, sign in and enable notifications.
- Each phone registers separately. Use the same owner account for shared preferences. Permission must be requested by tapping the button. Denied permission must be changed in OS/browser settings.
- Connection, Focus/Do Not Disturb, battery restrictions, force-stop and browser settings can delay or block notifications. Reopen after a force-stop and use Send test notification. No exact-time or guaranteed-delivery promise is made.
- The service worker shows a visible system notification for each accepted push, as required by Apple; a foreground app refreshes its inbox without creating a second toast/sound. Provider acceptance is tracked; it is not proof of device delivery or reading.
- The offline screen is explicit. Customer records and authenticated pages are not cached on disk by the PWA. Already displayed data can remain in memory with an offline warning; no offline mutation is reported as saved.
- Native iOS store delivery requires a macOS/Xcode build, signing and an Apple Developer account (currently US$99/year). Google Play currently has a US$25 registration fee and may require account testing/verification. Those native packages and store listings are not part of this PWA build. A PWA needs neither store membership.

Sources checked September 2026: [WebKit iOS Web Push](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), [Apple visible-push requirement](https://webkit.org/blog/16535/meet-declarative-web-push/), [Web Push protocol](https://web.dev/articles/push-notifications-web-push-protocol), [Apple enrollment](https://developer.apple.com/help/account/membership/program-enrollment), [Google Play registration](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en).

## Deployment state and activation steps

The main app uses Sites hosting. D1 migrations in `drizzle/` are schema-only and preserve the three existing tables. Never rewrite a migration after it has been applied. The local Wrangler DB is separate and named `sproutessence-local`; do not use the main `wrangler.jsonc` to deploy over Sites.

Server environment values are configured through Sites. `.env.local` is ignored and is only a private local copy for development and scheduler activation. Never commit it or copy credentials into the UI. Keep ORDER_TOKEN_SECRET and the VAPID key pair stable: changing the former affects receipt replay tokens, and changing the latter requires device resubscription. `.env.example` lists all configuration keys without secrets.

**Background scheduler activation is a separate required deployment.** Sites' available hosting interface does not expose Cron Triggers. The implementation in `scheduler/worker.ts` is a minimal Cloudflare Worker that calls the authenticated job endpoint each minute; durable state remains in the Site's D1. No orders or customer details are copied to this helper. It is independent of Meta.

1. Sign in to the business's Cloudflare account with `npx wrangler login`.
2. Run `node scripts/deploy-reminder-scheduler.mjs`. It uploads the matching private CRON_SECRET without printing it, then deploys the helper with its one-minute Cron Trigger.
3. Allow up to 15 minutes for a new Cron configuration to propagate. Owner Settings must show **Background reminders: Running**, with a recent check-in. A secret being configured is not proof the scheduler is running.
4. Register each actual phone and use Send test notification. Verify locked-screen receipt and the correct order opening after login. These physical-phone checks require the owner.

The helper makes approximately 1,440 requests/day and can usually fit Cloudflare Workers' free tier (100,000 requests/day; CPU limits apply). Existing Sites plan/usage terms still apply. No paid automation platform or per-message SMS service is needed for Web Push. Cloudflare paid Workers pricing begins at the account's current published plan; check before any upgrade. [Cron docs](https://developers.cloudflare.com/workers/configuration/cron-triggers/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).

Initial push is dispatched after the order transaction using the Worker's background execution context. Its persistent outbox survives interruptions; the scheduler recovers queued jobs. Before the external scheduler is active, prompt sends may work but delayed retries and closed-app reminders are not fully operational. Settings exposes this limitation rather than claiming readiness.

## Reminder semantics

Defaults: first unacknowledged reminder after 15 minutes; second at 30 minutes from placement; subsequent reminders no more than hourly. Quiet hours 22:00–08:00 IST. Initial new-order alerts may bypass quiet hours, configurable. Acknowledged orders use a delivery lead time or a four-hour no-deadline fallback. A once-daily pending summary defaults to 09:00 IST. Settings apply when the next reminder is calculated; current quiet hours are always checked before sending.

Reminder counts, audit entries and grouped outbox events are committed together. A database lease prevents overlapping scheduler work; each push job is atomically claimed. Before sending, jobs recheck order state, acknowledgement, snooze, reminder generation, account membership, device session and preferences. Completion/cancellation stops relevant future reminders. Pending jobs for changed generations are suppressed. A provider-accepted message may already be in transit when an order is changed or a device is removed; it cannot be recalled. The service worker strips old-device customer previews after logout/registration change.

Push rejections 429/5xx retry at most four attempts with backoff; expired subscriptions are removed. Ambiguous network/crash results are marked unknown, avoiding blind replay. In-app records persist independently. Job failures are visible in Settings.

## WhatsApp preparation — disabled until approved

No live WhatsApp or email confirmations are claimed or sent by this build. Meta approval and credentials are still pending. The three business WhatsApp recipient numbers and business email discussed earlier have not been activated as external message destinations; owner notifications in this build use the private app and registered devices.

To enable the official Meta adapter later, set server-only WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_WABA_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN, a supported WHATSAPP_GRAPH_VERSION, WHATSAPP_CONFIRMATION_TEMPLATE and WHATSAPP_TEMPLATE_LANGUAGE. Use a production system-user token with the appropriate messaging permission. Only then set WHATSAPP_ENABLED=true and redeploy. Do not send credentials in customer chat or store them in browser code.

The configured approved utility template must have body variables in this exact order: customer name, order number, current total. It must make clear that delivery charges/timing and payment are confirmed separately. Configure `/api/whatsapp/webhook` on the Meta app, subscribe `messages`, and subscribe the app to the WABA. GET verifies the configured token; POST verifies HMAC-SHA256 over raw bytes with the app secret, validates the WABA/phone number, stores events and tolerates duplicates/out-of-order status evidence.

Optional unchecked checkout consent records text version/time/source. Phone correction clears previous consent unless an owner records new permission. Queued sends to the old number are cancelled. Internal notes never appear in template parameters. Templates and account identifiers are configured server-side and displayed as safe configuration summaries.

Only new consenting orders queue automatically after enablement. Historical messages require a reviewed action from the order screen. Submitted means API acceptance; sent/delivered/read require webhook evidence. Failed and unknown are independent of fulfilment. A confirmed failed attempt can be explicitly retried; unknown sends require investigation rather than automatic retries. Manually handled issues retain the automated status. No status is fabricated.

Meta announced Direct Send utility support in June 2026; this build deliberately does not enable it without verified eligibility/payload requirements for the actual account. [Meta official Cloud API collection](https://www.postman.com/meta/whatsapp-business-platform/documentation/wlk6lh4/whatsapp-cloud-api), [Direct Send announcement](https://developers.meta.com/resources/videos/whatsapp-direct-send-api/), [WhatsApp policy](https://whatsappbusiness.com/policy/).

## Validation and limitations

Run `npm test`, `npx tsc --noEmit`, `npm run build`, and `npm run build:sites`. Tests use an isolated in-memory SQLite database and mocked provider calls; they never send customer messages or seed production. They cover rollback, duplicate checkout, concurrent order updates, payment preservation, reminder transactions, quiet hours, status evidence, invalid signatures and unauthorized access. Local preview data must remain in the local DB only.

Activities show the latest 100 records per order; message history shows the latest 50 attempts and 100 status events. Database records remain preserved. Order history and inbox are paginated. Delivery deadlines and historical payment/completion details that were never captured are labelled unavailable rather than inferred. A customer's previous browser-only order cannot be recovered automatically.

The final pasted brief ended mid-sentence after “Keep test data clearly separate from”. This implementation interprets that as requiring isolated local/in-memory testing and no fake production orders.
