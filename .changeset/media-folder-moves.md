---
'@bieberkit/plugin-media': minor
---

- `PATCH /api/v1/media/folders/:id` moves a folder with `parentId` (`null` for the top), with a new `name` or not. It refuses a move into itself (`MEDIA_FOLDER_CYCLE`) or one that would be more than eight deep. `MediaService` has `moveFolder`.
- `GET /api/v1/media/media` takes `sort` (`newest`, `oldest`, `name`, `largest`) and `unfiled=true`.

For a project that exists: run `bieberkit generate`. No table changes. An implementation of `MediaService` of your own needs `moveFolder`.
