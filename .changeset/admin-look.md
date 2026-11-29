---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
'@bieberkit/tokens': minor
'@bieberkit/plugin-settings': minor
---

The name, logo and language of the settings now change the admin: before, nothing read them. Two settings are added, the main color and light or dark, and the five are in the group `appearance`. Only a stored value changes anything, so a project keeps the look of its config until an administrator sets one; a language is used for a person who has chosen none. A part of the admin may say how it looks with the new slot `look`, `useRefreshLook()` asks again, and `themeWith` of `@bieberkit/tokens` puts a color and a mode into a theme. `initialLocale` takes the language that the admin is set to.

For a project that exists: if you stored a value in `settings.site.name`, `.logo` or `.locale`, the admin shows it from now on.
