---
'@bieberkit/storage': minor
'@bieberkit/plugin-media': minor
'@bieberkit/site-kit': minor
---

Image variants (SEO-08, ADR 0043).

- Set `MEDIA_IMAGE_WIDTHS` and add `sharp` to the server: the worker copies each uploaded PNG, JPEG, WebP or AVIF in the widths that are narrower than it. `GET /api/v1/media/media/:id/url?width=` serves a copy that was made.
- A media file has `width`, `height` and `variants`.
- `@bieberkit/storage` has the `ImageTransformer` contract and the adapter `@bieberkit/storage/images-sharp`; `sharp` is an optional peer.
- `@bieberkit/site-kit` has `responsiveImage()` for `srcset`, `width`, `height` and lazy loading.

**Upgrading:** `bk_media` has three new nullable columns. Run `bieberkit migrate:make` and `bieberkit migrate`.
