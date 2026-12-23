---
'@bieberkit/plugin-notifications': patch
---

A notification is refused with `NOTIFICATIONS_RECIPIENT_UNKNOWN` (422) when a recipient is not a user that exists, instead of being written for nobody and answered as sent. The send dialog refuses a typed name that is not the id of a user. The job that expands a large role skips a holder whose account is gone.
