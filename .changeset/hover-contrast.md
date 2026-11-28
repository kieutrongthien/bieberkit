---
'@bieberkit/tokens': patch
---

The colors under the pointer and while pressed meet WCAG 2.2 AA. Ant Design derived them lighter than the color at rest in the light palette and darker in the dark one: the text of a hovered button read at 3.8:1, a hovered link at 2.2:1, and a pressed primary button in the dark at 3.3:1. `compileAntdTheme` now sets them, moved toward the text of the palette.
