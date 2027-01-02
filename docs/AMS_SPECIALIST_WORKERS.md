# AMS specialist workers

The Commander is Aspect Overmind. Eight specialist workers sit under it. They reuse existing AMS agents and automations instead of creating a second agent catalog.

| Specialist | Reused work |
| --- | --- |
| Engineering and Release | `/api/health`, Redis readiness, backend monitoring, Android verification flag |
| Google and Platform Compliance | Google/NextAuth config, owner allowlist, privacy and terms routes |
| Revenue and Funnel | Checkout launch gates, Fiverr operations, Marketing Audit catalog status |
| Growth and Competitive Intelligence | Live growth agents, analytics Redis store, optional Tavily research |
| Customer Experience and Support | Contact and Android beta routes, tester roster store |
| Finance and Unit Economics | Read-only Stripe reporting, credit/checkout pause flags |
| Creator Automation | Twitch pilot, YouTube owner connection, social publisher, Content Agent |
| Merch and Commerce | Shopify Admin identity read, Product Creator catalog status |

## Operator surfaces

- Dashboard: `/dashboard/commander`
- All workers: `GET /api/internal/commander`
- One worker: `GET /api/internal/commander/<id>`

These routes require the internal operator cookie or `AMS_INTERNAL_API_KEY`.

## Honest connection rules

- Dashboard connected means the worker finished its check and returned a report.
- External connected means the required account or key actually answered.
- Missing Shopify, Stripe, Twitch, YouTube, Tavily, or Redis is reported as **not connected**.
- Payments stay paused. These workers never open checkout.

## Payments

Do not set these to `true` until the business license is in place:

- `NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED`
- `NEXT_PUBLIC_AMS_QUICK_AUDIT_CHECKOUT_ENABLED`
- `NEXT_PUBLIC_AMS_CREDIT_TOPUP_CHECKOUT_ENABLED`
- `AMS_QUICK_AUDIT_PUBLIC_SALES_ENABLED`
