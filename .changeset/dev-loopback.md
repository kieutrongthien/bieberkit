---
'@bieberkit/core': minor
'@bieberkit/server': minor
---

`bieberkit dev` now answers this machine alone: the API on `localhost` and the metrics on `127.0.0.1`. Before, both listened on every address, so anyone on the same network reached the development server. The `web`, `worker` and `scheduler` roles of production are unchanged.

**If you reach dev from outside the machine**, such as from a phone, a container or a remote host, set `APP_HOST=0.0.0.0`.
