---
'@bieberkit/plugin-notifications': minor
'@bieberkit/admin-antd': patch
---

The screens of notifications are rebuilt: the inbox shows the level, what is new and when it came, with a real empty state, and a delete asks first. The bell of the header shows the last five and leads to the inbox. Sending is in parts, with a preview of what the people get, and the category and the link under "More". Preferences are a table of switches, with each category said as a name.

For a project that exists: the bell opens a menu instead of going to the inbox at once. A category of your own is said as the words of its code; write `<your-plugin>.codes.value.<category>` to name it.
