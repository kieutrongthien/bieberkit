---
'@bieberkit/server': patch
---

The web role now makes the CSRF protection of SEC-03 and serves `GET /api/v1/csrf`. It was written and tested in `@bieberkit/http` but never started, so the route answered 404 and the refusal `HTTP_CSRF_FAILED`, which tells a caller to ask it for a token, led nowhere. The secret is derived from `APP_KEY`.
