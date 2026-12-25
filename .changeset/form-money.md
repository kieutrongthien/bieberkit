---
'@bieberkit/admin-antd': patch
---

The generic form has a control for a `money` field: it shows the amount with the currency beside it, and sends `{ amount, currency }` (UI-11). Before, the field looked empty and a save of an amount was refused with 400. A list and a detail write the amount in the way of the language, such as `₫1,500,000`.
