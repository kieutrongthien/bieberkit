---
'@bieberkit/http': patch
---

`http.fetch` no longer sends credentials past the origin that was called (SEC-06). A redirect from https to http on the same host kept `authorization`, so it went in clear text, and a redirect to another host kept `cookie` and `proxy-authorization`. The three headers are now left out when a redirect changes the scheme, the host or the port.
