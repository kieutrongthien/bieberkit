---
'@bieberkit/plugin-roles': minor
'@bieberkit/plugin-settings': minor
---

The screens of Roles and Settings are rebuilt on the page frame of the admin.

- Roles: the list shows the areas that each role opens and how many hold it. Permissions are shown by name, with a search and "all of this module". A built-in role reads as text. A change is saved from a bar that shows while there is one.
- Settings: every group is on one page, with one save for all changes. A setting that is refused keeps its reason and what was typed, and the others are saved. Reset shows only for a changed value. Keys are in "Technical details". The import takes a dropped file and names each setting.

For a project that exists: tests of its own that find things on these two screens by a text may need the new texts. `?tab=<group>` of the settings page now scrolls to the group.
