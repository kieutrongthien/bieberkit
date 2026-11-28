---
'bieberkit': patch
---

`make:plugin` installs with `--no-frozen-lockfile`. It adds the plugin as a dependency and installs; where `CI` is set, pnpm kept the lockfile frozen, so that install always failed.
