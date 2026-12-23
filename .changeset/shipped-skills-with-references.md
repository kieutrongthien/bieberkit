---
'create-bieberkit': minor
---

A new project gets 14 skills, not five (ADR 0070). Each is a folder with a short `SKILL.md` and a `references/` folder, and ends with the paths of the docs that ship in `node_modules`. The new ones are `bieberkit-start-here` (which skill for which task), `bieberkit-permissions`, `bieberkit-services-and-events`, `bieberkit-add-job`, `bieberkit-migrations`, `bieberkit-api-and-client`, `bieberkit-plugins`, `bieberkit-settings-and-config` and `bieberkit-debug`; the five that existed were rewritten. They are written to `.agents/skills/` and mirrored to `.claude/skills/`, and the generated `AGENTS.md` says to start with `bieberkit-start-here`. The examples in the skills are compiled against the real packages and their tests are run.

A project that exists keeps its old skills: make a new project with the same version and copy `.agents/skills/` and `.claude/skills/` into it.
