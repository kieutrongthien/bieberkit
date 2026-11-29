---
'@bieberkit/core': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
'@bieberkit/plugin-settings': minor
---

A person with the new permission `settings.system` sees what the server runs on: its version and address, whether the database, cache, storage and mail answer, the installed plugins with their permissions, and every variable with its description. A secret is never sent: the report says only whether it is set. A button sends a test mail to the person who asks, five times in ten minutes at most. The report is not given inside a tenant. The server registers the framework service `system`; `createTestApp` takes `system` to stand for it.

For a project that exists: the built-in role `admin` has the permission already. Give it to another role if that role should see the page.
