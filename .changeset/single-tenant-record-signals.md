---
'@bieberkit/http': patch
---

In a project with `tenancy.mode: 'single'`, record signals reach the browser again, so admin lists refresh. The right to a signal was asked in the default tenant, where a person has no roles. It is now asked in the tenant that the request of the stream named, as for any route.
