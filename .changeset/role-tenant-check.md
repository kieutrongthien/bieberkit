---
'@bieberkit/plugin-roles': patch
---

Security: `PATCH /api/v1/roles/roles/:id` now looks for the role in the tenant of the request, as the other role routes do (DATA-19). Before, a person with `roles.manage` in one tenant could rename a role of another tenant, or a role of no tenant, and change its `requireMfa` and `ipRestricted`, if they knew its id. A project with one tenant and no `X-Tenant` is not affected.
