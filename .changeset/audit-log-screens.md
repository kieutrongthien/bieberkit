---
'@bieberkit/plugin-audit-log': minor
'@bieberkit/plugin-settings': patch
'@bieberkit/plugin-media': patch
'@bieberkit/plugin-notifications': patch
---

The audit log reads as sentences, under the day that each entry happened. It is asked about by person, kind of action, kind of record and period; ids are under "More filters". The detail shows what changed, with codes and raw data in "Technical details". There is one export with a choice of format, holds are said in words, and the history tab of a record reads the same way. Each plugin names the actions that it records, in English, Vietnamese and Chinese.

For a project that exists: an action of your own reads as a sentence made from its code. Write `<your-plugin>.codes.audit.<action>` in your messages to say it in your own words. Tests of your own that find things on these screens by a text may need the new texts.
