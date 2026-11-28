---
'@bieberkit/data': patch
---

An optional relation between two tenant entities (`f.belongsTo(...).optional()`) works. Its foreign key holds the tenant, and the ORM had the database empty both columns when the record that was pointed at was deleted: MySQL did not make the table, and PostgreSQL and SQLite answered 500. The key now has the rule `no action`: while a record is pointed at, deleting it answers 409 `HTTP_CONFLICT`. Empty the links first. `orm.properties` with `deleteRule: 'set null'` on such a relation is refused; `cascade` is allowed. A record that is only marked as deleted is not affected, and a relation with a key of one column keeps `set null` (ADR 0046).

What a project that exists does (PostgreSQL and SQLite; MySQL never made such a table):

- Run `bieberkit migrate:make` and keep the migration. A development server also changes the tables as it starts.
- PostgreSQL: each such key is dropped and added again. No row changes.
- SQLite: each table with such a relation is made again and its rows copied. The migration reports `drop-table` and `rename`, so run `bieberkit migrate --allow-destructive`, after a backup. No row is lost: the migrator runs it with foreign keys off and checks them before it commits.
