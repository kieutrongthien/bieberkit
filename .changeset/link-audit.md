---
'@bieberkit/auth': patch
---

The audit of a link names the account of the link. `auth.password.reset` and `auth.email.verified`, and `auth.session.created` of a magic link, took the account from the cookie of the browser: with another person signed in, the entry and the `userId` of the outbox event named that person, and with nobody signed in they named no one. A verification or magic link with a bad token, or a verification link that was used already, also wrote an entry although it did nothing. Now the actor, the record and `userId` are the account that Better Auth acted on, and a link that does nothing writes nothing.

Entries that were written before can name the wrong account. They are not changed. A project that boots with `@bieberkit/server` was affected by the password reset and the email verification; the magic link only where code turns it on with `createAuth`.
