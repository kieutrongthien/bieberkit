---
'@bieberkit/plugin-settings': minor
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
---

An administrator sets more of the look of the admin from the settings screen. Besides the name, logo, colour, language and appearance, the group "Appearance" now has a logo for the dark palette (`settings.site.logo-dark`), a favicon (`settings.site.favicon`) and the sentence of the sign in by language (`settings.site.tagline`, at most 120 characters for each of `en`, `vi` and `zh`). A picture is chosen from the computer and kept in the setting as a `data:` address of a PNG, JPEG, WebP or SVG file of about 43 KB at most, so it needs no storage; a path of the server or an `https:` address works too. `settings.site.logo` takes the same rule, which refuses a value that the admin could not draw. The look at `GET /api/v1/settings/look` carries the new values, and `Look` of `@bieberkit/admin-core` gets `logoDark`, `favicon` and `tagline`. A language without a sentence takes the one of `admin.brand.tagline`, then the one of BieberKit. The stored value of a setting may be up to 65,535 characters, with no migration.
