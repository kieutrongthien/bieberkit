---
'create-bieberkit': patch
---

A new project has `read-excel-file` among the dependencies of its server, with which XLSX files are read (ADR 0045). A project that exists adds it with `pnpm add read-excel-file@9.3.20` in `apps/server` when it wants to import XLSX.
