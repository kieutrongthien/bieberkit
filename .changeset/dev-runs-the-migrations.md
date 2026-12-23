---
'@bieberkit/data': minor
'@bieberkit/server': minor
'bieberkit': minor
---

`bieberkit dev` makes the tables with the migrations of the project and with nothing else (ADR 0069), so `dev` and `migrate` no longer disagree about a database. With no migration it writes and applies `initial`, and with entities that differ from the snapshot it stops with `BK_DEV_MIGRATION_PENDING` and says to run `bieberkit migrate:make`. A database that an earlier `dev` made, with every table of the entities, takes `initial` as run. New: `migrateDevelopment`, `projectHeader` (moved from the CLI), and `Migrator.hasMigrations()` and `Migrator.drifted()`. `migrate:make` and the migration that `dev` writes both have the header of the project. `add` names the migration of the tables of the plugin.

To update a project that runs `dev`: after changing an entity run `bieberkit migrate:make <name>` before `bieberkit dev`. A development database that has only some of the tables is rebuilt once.
