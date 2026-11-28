---
'@bieberkit/transfer': patch
'@bieberkit/data': patch
'@bieberkit/http': patch
'@bieberkit/auth': patch
'@bieberkit/plugin-users': patch
'@bieberkit/admin-core': patch
'@bieberkit/admin-antd': patch
---

Why a row of an import failed is said in the language of the admin: English, Vietnamese or Chinese, in the list of problems and in the file of the failed rows, which also names the columns in that language. The admin sends its language with the check of a file (`POST /api/v1/transfers/imports/:id/check` takes `language`). The answers of the API are otherwise unchanged, and stay in English.

- A transfer of your own says its refusals with `import.messages`, by language and by the code of the error. Without a sentence, a refusal keeps its own words.
- `ValidationIssue` has `params`, the values of the rule that failed, and `ValidationFailed` keeps its `issues` on the server.

Nothing to change in a project that exists. If a test of yours compares the issues of a validator exactly, they now have `params`.
