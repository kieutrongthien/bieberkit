---
'@bieberkit/admin-antd': patch
'@bieberkit/admin-core': patch
'@bieberkit/plugin-audit-log': patch
'@bieberkit/plugin-media': patch
'@bieberkit/plugin-notifications': patch
'@bieberkit/plugin-roles': patch
'@bieberkit/plugin-settings': patch
'@bieberkit/plugin-users': patch
---

A pass over every screen in the three languages:

- Chinese buttons of two characters have no space inside, so a screen reader says the text that is seen.
- Vietnamese texts put the tone mark in one place ("Xóa", "Khóa", "Hủy", "Tùy"). The delete button of a list was written one way and named the other way.
- The columns, fields and levels of "Sent notifications" are said in each language.
- The audit log is "Nhật ký kiểm toán" everywhere in Vietnamese, and the second factor is "两步验证" everywhere in Chinese.
- The size of a file is written as the language writes a number ("25,0 MB" in Vietnamese).
- The second factor tab of "My account" has the layout of the other tabs.

For a project that exists: tests of your own that find these Vietnamese or Chinese texts need the new ones.
