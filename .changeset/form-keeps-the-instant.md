---
'@bieberkit/admin-antd': patch
---

The generic form shows a `dateTime` field in the zone of the person, and a save of another field leaves it as it was (UI-11). Before, the form showed the time in UTC and read it back as local time, so each save moved the instant by the offset of the person: seven hours back in Vietnam. **Check the `dateTime` values that people outside of UTC saved in the generic form**: the audit log has the values before each save.
