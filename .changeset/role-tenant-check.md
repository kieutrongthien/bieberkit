---
'@bieberkit/plugin-roles': patch
'@bieberkit/plugin-users': patch
'@bieberkit/plugin-notifications': patch
---

Security, for `shared-schema` projects: a request that names a tenant now reaches only what is of that tenant (DATA-19, ADR 0042). A project with one tenant that sends no `X-Tenant` is not affected.

- `roles`: `PATCH /api/v1/roles/roles/:id` looks for the role in the tenant. Before, a role of another tenant, or of none, could be renamed and its rules changed.
- `users`: an account is changed only when all of its roles are of the tenant (`403 USERS_SHARED_ACCOUNT`); the groups route checks the tenant; a new person needs a role of the tenant (`422 USERS_ROLE_REQUIRED`, before it answered 404 after making the account).
- `notifications`: recipients named by id must be of the tenant (`422 NOTIFICATIONS_RECIPIENT_UNKNOWN`); the support list, get, delete and bulk delete reach no row from a tenant.
