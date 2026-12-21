<!--
  blank

  @file        AGENTS.md
  @description Instructions for the people and the agents that work on this project.
  @author      Example Author <example@example.com>
  @copyright   Copyright (c) 2026 Example Author
  @license     UNLICENSED
-->

# blank

Built on BieberKit. The commands run from the root of the project:

- `pnpm dev` starts the services of `compose.yaml` and the server in watch mode.
- `pnpm check` runs the rules of the framework (`bieberkit check`): headers, env access, boundaries, SQL, transactions, migrations.
- `bieberkit routes`, `bieberkit openapi` and `bieberkit client:generate` show and generate the API.
- `bieberkit make:module`, `make:entity` and `make:job` start new code from the official recipes.
- `bieberkit make:plugin bieberkit-plugin-<name>` makes a plugin in `plugins/`, with its backend and its page in the admin.

Where code goes. Every module (`apps/server/src/modules/<name>/`) and every plugin (`plugins/<name>/src/`) has the same shape, and `bieberkit check layout` says when a file is out of place:

- `module.ts` (a module) or `index.ts` (a plugin) declares and publishes. It holds no logic.
- `entities/` one file for each entity. `services/` business logic and transactions. `routes/` custom routes. `actions/` actions of an entity.
- `jobs/` background work. `events/` event names, payloads and subscriptions. `workflows/` many steps. `settings/` declared settings.
- Routes, actions, jobs and subscriptions call services. A service never calls them.
- A plugin keeps its screens in `admin/`: `index.ts` declares the slots, `admin/pages/` whole screens, `admin/tabs/` tabs,
  `admin/fields/` controls of fields, `admin/components/` smaller pieces, `admin/lib/` what has no user interface, `admin/messages/` the texts.
- Screens of the project itself go in `apps/admin/src`.
- A folder is made when it has a file. A test lies next to what it tests.

Rules:

- Every file starts with the header of its project: `bieberkit check headers`.
- Read the environment only through the validated config of `@bieberkit/core`, never the global environment object.
- Files marked `@generated` are never edited by hand: change their source and run `bieberkit generate`.
- Plugins are dependencies, never copied into the project.

## Fix small problems without being asked

A small problem that you meet while working is yours to fix: a bug, a warning of the linter, the console or the browser, a deprecated API, a failing or flaky check (also one that your change did not cause), a setting that has no effect, a misleading message, a wrong or stale line of the documentation. Do not leave it as a note, and do not ask first.

- It is small when the fix is clear and needs none of these: a change to authentication, authorization or what a tenant can reach, a file that deploys the project or runs its CI, a new dependency, a breaking change of an API or of stored data, or a choice between designs. A problem that needs one of these is not small: report it with the fix that you recommend and why.
- Reproduce it first, with a test or a run. If you cannot, say what you saw and what you could not show.
- Fix it with a test, in a commit of its own. In the report, list it apart from the task that was asked.
- A problem inside a BieberKit package is not fixed in `node_modules`: report it, with the steps that show it.
- This changes nothing about merging, pushing, releasing, deploying or the other actions that are hard to take back.
