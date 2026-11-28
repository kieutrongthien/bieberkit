---
'@bieberkit/tokens': minor
---

The default theme is light: `darkMode` is `light` when the config does not set it, where it was `auto`. **A project that sets no `darkMode` now opens light also where the system is dark; set `darkMode: 'auto'` to keep what it had.** `resolveMode` takes the choice of a person (`light`, `dark` or `system`), which wins over the default of the project, and `cssVariables` carries both palettes under `data-theme` in every mode.
