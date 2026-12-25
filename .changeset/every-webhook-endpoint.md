---
'@bieberkit/plugin-webhooks': minor
---

The list of webhook endpoints has pages (WH-01). Before, it stopped at 100 and did not say that there were more. `GET /api/v1/webhooks/endpoints` takes `pageSize` (1 to 100, 100 when it is left out) and `cursor`, and answers `meta.nextCursor`; the service has `endpoints({ limit, cursor })`, and the screen of the admin shows every endpoint. `WebhooksService.list()` still answers the first 100 and is deprecated.
