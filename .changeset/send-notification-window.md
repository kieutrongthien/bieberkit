---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
'@bieberkit/plugin-notifications': minor
---

Sending a notification is a window that a button of "Sent notifications" opens. The page `/send-notification` and its entry in the menu are gone. A person who may send and may not read that list has the button in the inbox.

The admin has an eleventh slot, `listActions`: buttons at the top of the generic list of an entity, or of every list with `*`. A button is given `entity` and `changed()`, which reads the list again (`ListActionProps`).

For a project that exists: take `/send-notification` out of `admin.menu` if you named it, and out of links of your own.
