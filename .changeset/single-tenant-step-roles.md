---
'@bieberkit/workflows': patch
---

In a project with `tenancy.mode: 'single'`, a workflow step now has the roles and the settings of a request. It ran with the default tenant as the tenant of the request, where a person has no roles.

What a project may have to change:

- `context.tenantId` of a step is now empty, as `ctx.tenantId` of a route is. A step that needs a value must handle that.
- A step reads and writes settings as a request does, not as settings of the default tenant.
- A step that drew sequence numbers with `context.tenantId` now uses the counter of the routes, which does not continue from the one that the step used. Check for duplicate numbers before the upgrade.
