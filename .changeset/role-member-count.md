---
'@bieberkit/plugin-roles': patch
---

The list of roles (`GET /api/v1/roles/roles`) gives `memberCount` for each role, as the detail did.

For a project that exists: the generated client changes. Run `bieberkit generate` and commit it (a development server does this as it starts), or `bieberkit check` fails with `BK_GENERATED_STALE`.
