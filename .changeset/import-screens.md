---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
'@bieberkit/plugin-users': minor
---

**Import** on the people and on every generic list whose rows a person may create (IO-02, IO-03, UI-40). A window in four steps: the file (CSV or Excel, with an empty one to fill), the columns with a suggested mapping and what happens to a record that exists, the dry run with the rows that would fail and why, and the run with its progress. Closing it keeps the import on the server, and opening it again goes on. `@bieberkit/admin-core` adds `readImportRights`, `sendImport`, `checkImport`, `runImport`, `readImport`, `openImport`, `removeImport`, `importStep`, `missingColumns`, `importFileProblem`, `importProblem` and `templateAddress`; a plugin screen shows `<ImportButton definition="…" name="…" onImported={…} />` of `@bieberkit/admin-antd`.

Nothing in a project has to change.
