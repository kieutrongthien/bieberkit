---
'@bieberkit/plugin-media': patch
'@bieberkit/admin-antd': patch
---

A file that is sent from the admin keeps a name that people can read (MED-01): `Báo cáo quý.pdf` is `Bao cao quy.pdf` and not `Ba_o_ca_o_quy_.pdf`, words are apart by a space, and a long name keeps its extension. The long title of a page in the header of a phone ends in "…" inside the header (UI-16).
