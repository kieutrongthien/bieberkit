---
'@bieberkit/data': patch
---

**Data loss and wrong results, between tenant entities** (ADR 0048). A relation between two entities with `tenant: true` was run wrongly by the ORM in every condition but one, and no schema changes with this fix.

**Check your data if your project has such relations.** A native update, a native delete or a query builder with a condition on the id of a relation, such as `em.nativeDelete(Note, { desk: { id: { $ne: x } } })`, was run on `tenant_id`: it named **every row of the tenant**. Search your code and your jobs for `nativeDelete`, `nativeUpdate`, `bulkUpdate` and `createQueryBuilder` with a condition on a relation, and compare what they were to change with what is in the database and in a backup. The framework and its plugins run no such statement of their own.

Also fixed:

- `populate` and `collection.init()` of a `hasMany` gave an empty collection with no error. Code that took "no children" from it saw wrong data.
- `{ desk: { $nin: [id] } }` in a find answered every row. `{ desk: { $in } }`, `{ desk: entity }` answered no row. `{ desk: id }`, `$eq` and `$ne` threw.
- `filter[deskId][eq|ne|in|null]` of the API, the aggregate route with such a filter, and the scope of a role that names a relation answered 500.

Not covered: a condition given to `join` or `having` of a query builder, other than in the form `{ relation: { id } }`.
