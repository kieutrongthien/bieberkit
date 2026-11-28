---
'@bieberkit/data': minor
'@bieberkit/server': minor
---

A project with `tenancy.mode: 'single'` has one default tenant (CFG-11, ADR 0041). An entity with `tenant: true`, such as the files of `media`, works there without `X-Tenant`; before, every such request was `400 DATA_TENANT_REQUIRED`.

- No migration: the tables of every project already have the tenant columns.
- `@bieberkit/data/orm` exports `DEFAULT_TENANT` and `setDefaultTenant()`.
- Roles, settings and the audit log are unchanged: the default tenant is not the tenant of the request.
