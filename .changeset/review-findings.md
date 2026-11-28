---
'bieberkit': patch
'create-bieberkit': patch
'@bieberkit/admin-antd': patch
'@bieberkit/plugin-media': patch
---

Fixes found while reviewing a new project.

- `bieberkit test` runs the tests of the plugins of the project too, and passes in a project with no test yet. Before, a made plugin's tests never ran, and a new project failed with "No test files found".
- `create` (after it installs) and `make:plugin` run `bieberkit generate`. Before, `bieberkit check` failed on a new project, because the committed client had not been generated.
- `bieberkit dev` tells Vite the installed admin parts before the first page. Before, the first load answered `504` for many files and loaded itself again.
- The generic list and form of the admin name themselves in the `h1` of the page, and no longer use the deprecated `direction` of Ant Design's `Space`.
- The media screen lists the types that may be sent by their short names.
- `bieberkit check` no longer reads `data/` and `storage/` at the root of a project. The web role keeps copies of the built admin in `data/admin-assets`, so after `build` and `dev` the check failed with a header error for each file. A new project ignores that folder in git; add `data/admin-assets` to the `.gitignore` of an existing one.
