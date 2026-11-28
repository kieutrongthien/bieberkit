---
'@bieberkit/admin-antd': minor
'@bieberkit/admin-core': minor
---

New shared parts for the pages of a plugin: `PageHeader` (it takes the place of the title of the shell, so a page has one heading), `EmptyState`, `StatusBadge`, `PersonCell`, `FilterBar`, `FormSection`, `SaveBar` (with the warning before leaving and the keys of save), `Technical`, `When` and `useConfirm`. `DataList` takes `rowActions`, `rowLabel`, `error` and `onRetry`; while it loads it has the shape of a list, a text as `empty` is drawn as an empty state, and a card of a phone leaves out a field that holds nothing. All are additions: a part that exists keeps building.
