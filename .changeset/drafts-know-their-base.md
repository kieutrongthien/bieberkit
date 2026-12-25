---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': patch
---

A restored draft of the generic form keeps what others saved since (UI-17). The draft holds what the form started from, so only what the person typed is put on top of the record as it is now, and a field that both changed is named. Before, a draft put every old value back over the newer ones. The lines of the form are in the draft too, except those of a collection with a personal or encrypted field. In `@bieberkit/admin-core`, `saveDraft` takes this as an optional last argument (`DraftRecord`), and `loadDraftRecord` reads it.
