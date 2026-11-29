---
'@bieberkit/plugin-users': minor
'@bieberkit/plugin-audit-log': minor
'@bieberkit/plugin-notifications': minor
---

More options are settings that an administrator can set: how long an invitation lasts and how many invitations of an import are sent each minute (group `users`), the most entries of one export of the audit log (group `audit-log`), and how long read notifications are kept and whether notifications may go by email at all (group `notifications`). The variables that set them before hold until a value is stored, so a project that exists changes nothing. The window that sends a notification says when mail is turned off.
