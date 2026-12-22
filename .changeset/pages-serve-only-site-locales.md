---
'@bieberkit/core': minor
'@bieberkit/server': patch
'@bieberkit/testing': patch
'@bieberkit/plugin-pages': patch
---

A publication can only be written, previewed and published in a language that the site serves (`locales.supported`). Before, an editor could add any language, such as `vi` on a project that serves only `en`, and the preview answered "Preview unavailable" and the public address answered "not found". The framework gets a `locales` service, the pages plugin refuses another language with `PUBLICATION_LOCALE_UNSUPPORTED` and lists the right ones at `GET /api/v1/pages/locales`, and its editor offers only those. A project that serves more languages adds them to `locales.supported` in `bieberkit.config.ts` and to `apps/site/src/locales.ts`.
