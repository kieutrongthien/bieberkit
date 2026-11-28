---
'@bieberkit/admin-antd': minor
'@bieberkit/admin-core': patch
'@bieberkit/plugin-users': minor
'@bieberkit/plugin-audit-log': patch
'@bieberkit/plugin-media': patch
'@bieberkit/plugin-notifications': patch
---

The generic list and form use the page frame of the admin: fields, choices and moves are said by name, a value is written as a person reads it, a delete names the record, and a change of a form is saved from a bar. The home page greets the person, offers to add what they may add, and shows blocks of the `users`, `audit-log` and `media` plugins in place of tiles of the menu. A new password says whether each rule is met as it is typed, a wrong current password is said at its field, and "My account" is in sections. The list of `notifications.Notification` is "Sent notifications". `SaveBar` takes `bare`.

For a project that exists:

- Columns and labels of your entities read as the words of their keys ("Created at", "Account" for `accountId`). Write `<your-plugin>.codes.field.<module.Entity>.<key>` and `<your-plugin>.codes.value.<choice>` to say them in your own words and languages.
- Tests of your own that find fields, choices or moves by their keys with an exact match need the new names. A search that is not exact still finds most of them.
- An edit form has no Save button until something changes; the bar has it. The way back is the link above the title.
