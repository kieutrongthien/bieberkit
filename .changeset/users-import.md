---
'@bieberkit/auth': minor
'@bieberkit/plugin-users': minor
---

The people can be imported (IO-06): name, email, roles by their names and groups, with the rules of the user screens and no password. A new person waits for their invitation, which the job `users.send-invitations` sends at most `USERS_IMPORT_INVITES_PER_MINUTE` (30) a minute. `UserService` gains `findByEmail`, `merge` (a change that only adds), `sendPendingInvitations` and `NewUser.inviteLater` with `within`.

**A project that exists** gets the table `bk_auth_pending_invitations` from the migrate role at its next deploy, and needs a running scheduler for the invitations of an import to leave.
