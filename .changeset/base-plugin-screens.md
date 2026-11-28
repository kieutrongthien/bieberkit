---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
'@bieberkit/plugin-users': minor
'@bieberkit/plugin-roles': minor
'@bieberkit/plugin-settings': minor
'@bieberkit/plugin-notifications': minor
'@bieberkit/plugin-media': minor
'@bieberkit/plugin-audit-log': minor
'create-bieberkit': minor
---

The screens of the base plugins (UI-27 to UI-32): each plugin ships its own, through its export `./admin`. A project gets them by upgrading and building its admin again.

- `@bieberkit/admin-antd` and `@bieberkit/admin-core` give what the screens share: `<DataList>`, `useCursorList()` with `<Pager>`, `useAction()`, `<Refusal>`, `useAdminSearch()`, `listOf()` and `queryOf()`.
- `roles`, `settings` and `notifications` gain the export `./admin`, with React, Ant Design and the admin packages as optional peers.
- `media` has one new route, `GET /api/v1/media/limits` (`media.upload`), and `MediaService` has `limits()`.
- Fixed: the file and image fields called `/api/v1/media` instead of `/api/v1/media/media`, so an upload from the admin was always `404`.
- Not fixed: in a project with `tenancy.mode: 'single'` the media routes still answer `DATA_TENANT_REQUIRED`.
