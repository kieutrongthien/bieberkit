---
'@bieberkit/auth': patch
---

A reset or invitation link is stored under the hash of its token (`reset-password:h:<SHA-256>`), in the database and in Valkey, so a copy of either holds no live link. A link made before the upgrade is still accepted until it ends, and the user service still takes it back. A test or a query of your own that reads `bk_auth_verifications` by `reset-password:<token>` must use the hash.
