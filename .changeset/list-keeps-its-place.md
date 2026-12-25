---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
---

The generic list keeps its place (UI-03, UI-12, UI-19). The page and its size are in the address, so Back from a record and a save return to the same page with the same filters. A filter can be undone with Back. Rows can be chosen on more than one page. A delete of the last row of a page shows the page before. A list that cannot be read again keeps its rows, with the error above them. The pager offers no page that the API refuses, and says to filter when there are more than 10,000 rows. The list draws its rows with `DataList`, as the other screens do; on a phone it can be sorted by the columns that it shows.

`SavedView` takes `page` and `pageSize`, `@bieberkit/admin-core` exports `lastPage` and `MAX_DEPTH`, and `DataList` takes `errorTitle`. The message `list.selectRow` is deprecated: `table.chooseRow` takes its place.
