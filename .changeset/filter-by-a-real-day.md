---
'@bieberkit/data': patch
---

A filter with a value that no column can hold is a 400 `DATA_QUERY_INVALID` (SEC-04): a day that does not exist, such as `filter[day][eq]=2026-02-31` or `yesterday`, an instant outside of the years 1 to 9999, and a number that is too large to be one. Before, PostgreSQL and MySQL answered most of them with an error, so the request was a 500, and SQLite answered an empty or a wrong list.
