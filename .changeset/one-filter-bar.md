---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
---

The generic list has one bar to search and filter it, the `FilterBar` of the other screens (UI-03, UI-11). An entity with `searchable` fields has a search box, which `/` takes the focus to. The fields that offer a choice stand in the bar, and every other condition is under "More filters": a date is taken from a picker, "is one of" picks its choices and its records by name, a tag names the record that a relation points at, a condition takes the place of the one with the same field and operator, and a day of a date and time is the whole day of the person. The saved views are one button.

`SavedView` takes `q`. `@bieberkit/admin-core` exports `withFilters`, `dayFilters` and `MAX_SEARCH`. A choice of `FilterBar` takes `control`, its search takes `maxLength` and `inputRef`, and the bar takes `filtered` and `onClear`. The messages `list.views`, `list.viewName`, `list.viewSave`, `list.viewDelete` and `list.viewSaved` are deprecated: the texts of `table.view…` take their place.
