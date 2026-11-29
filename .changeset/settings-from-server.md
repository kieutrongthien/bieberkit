---
'@bieberkit/core': minor
'@bieberkit/plugin-settings': minor
---

A setting can name a variable of the server (`env`). The variable holds while nobody has stored a value, so a project that sets it keeps what it has, and a reset in the admin goes back to it. A number can declare `min` and `max`. `readSetting(services, def)` reads a setting with or without the settings plugin. The views of the settings say `env`, `fromServer`, `min` and `max`.
