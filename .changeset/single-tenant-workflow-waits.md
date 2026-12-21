---
'@bieberkit/workflows': patch
---

In a project with `tenancy.mode: 'single'`, `waitForEvent` and `waitForTransition` now resume. The event of a request names no tenant, and it did not wake the runs of the default tenant. A run that is waiting after the upgrade needs the event again, because its earlier one has passed.
