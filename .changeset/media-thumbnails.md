---
'@bieberkit/plugin-media': minor
---

`GET /api/v1/media/media/thumbnails?ids=…` (at most 100, `media.read`) gives the address of the thumbnail of each ready picture among the ids: its smallest copy, or itself. A grid of pictures is one call. A private one is audited as a download when downloads are.

For a project that exists: the generated client changes; run `bieberkit generate`.
