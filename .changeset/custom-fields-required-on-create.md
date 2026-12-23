---
'@bieberkit/plugin-custom-fields': patch
'@bieberkit/admin-antd': patch
---

A new form of the admin gives `customFields` the empty object, so the keys that are required are asked for even when nothing is typed. A problem of the API inside the value of a field, such as `body.customFields.region`, is shown on that field and no longer lost.
