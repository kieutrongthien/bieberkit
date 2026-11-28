---
'@bieberkit/admin-antd': minor
'@bieberkit/admin-core': minor
---

An advanced table for the pages of a plugin, all additions. `DataList` takes `layout`, `sort` with `onSort` (a column says what the API sorts it by in `sortKey`; on a phone the sort is a select), and `selection`; its header stays in view, and a column can be `hidden` until a person shows it. Beside it: `TableSettings` and `useTableLayout` (show, hide and move columns, two densities, kept for each person), `SavedViews`, `useSelection` (a choice of rows across pages), `SelectionBar`, `runForEach` with `BulkResult`, and `useExport` with `ExportButton` (CSV of the matching or the chosen rows, escaped against formulas and readable by a spreadsheet in every language). `Pager` takes `pageSize` and `onPageSize`.
