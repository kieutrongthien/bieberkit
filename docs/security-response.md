<!--
  BieberKit

  @file        docs/security-response.md
  @description Maintainer runbook for a vulnerability report (SEC-20), and the record of the tabletop exercise of 2026-12-22 that found what the process lacked.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# Responding to a vulnerability report

Maintainer runbook for the process that `SECURITY.md` promises (SEC-20): a first response within 7 days, a fix or a plan agreed with the reporter, and coordinated disclosure within 90 days of the report. For a vulnerability in a dependency, use the security fast path of [releasing.md](releasing.md) instead.

## Steps

1. **Receive.** A report arrives as a private advisory in the **Security** tab of the repository (or by the email in `SECURITY.md`). Do not copy it to an issue, a pull request, a chat or a commit message. Write the date it arrived: the 7 and the 90 days count from it.
2. **Acknowledge, by day 7.** Answer in the advisory: that you have it, who owns it, and what you will do next. A report that you cannot reproduce still gets this answer, with the question that you need.
3. **Reproduce and rate.** Reproduce it on the current line with a test. Rate it with CVSS 4.0 and say which package and versions it touches. A problem that is only in a development tool (`bieberkit mcp`, the CLI) or only in a build step is rated on that, and says so.
4. **Fix in private.** Use the temporary private fork that the advisory gives, so that the fix is not public before the advisory is. The fix has a test that fails without it, and a changeset that names the package and says "security" without the details.
5. **Check the other lines.** The supported lines are in `SECURITY.md`. A fix that applies to a previous line is made there too.
6. **Release.** Only the maintainer releases, from a protected tag, through the pipeline of [releasing.md](releasing.md) (SEC-15, SEC-16, SEC-21). Never publish by hand to be faster.
7. **Publish the advisory,** with the CVE that GitHub assigns, the affected and the fixed versions, the credit that the reporter chose, and a line for a person who cannot upgrade yet. Do this on the day of the release, and at 90 days at the latest, with the reporter's agreement to a later date if the fix needs it.
8. **Record.** Add the test and the lesson to the repository: a rule of `bieberkit check` or a test of the family that failed (for example the permission matrix for an authorization hole), when one would have caught it.

## Before the first report arrives

- Private vulnerability reporting is on for the repository (Settings, Code security). The maintainer checks this once; it cannot be seen from the code.
- The maintainer has a second account or a colleague who sends a test report, and follows the steps above with it. That is the exercise that M3.1 asks for, and it is not done yet.

## Tabletop of 2026-12-22

An agent walked a synthetic report through the steps with the repository open, to find what the process lacked before a real one arrives. It touched no channel: no report was sent, and nobody was written to.

**The report.** "The signed URLs of the local disk (ADR 0044) can be used for a path outside the disk when the key has `..`." Package `@bieberkit/storage`, current line.

**What the walk found.**

| Step | What was missing                                                                                                                  | What was done                                                                           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1    | `SECURITY.md` says what to send, and nothing says what the maintainer does with it                                                | This runbook                                                                            |
| 3    | No rating scale, and no word on a tool that does not run in production                                                            | CVSS 4.0, and the rule for development tools, in step 3                                 |
| 4    | No way to fix in private, and no rule for the changeset text                                                                      | The private fork of the advisory, and "security" without the details, in step 4         |
| 5    | `SECURITY.md` has the supported lines but a 0.x release has no "previous major"                                                   | Open: the maintainer says which 0.x lines get fixes                                     |
| 6    | The release runbook has the fast path for a dependency, and none for our own fix                                                  | Step 6 points at the normal pipeline, which already has a protected tag and an approval |
| 7    | No statement on CVE and credit                                                                                                    | Step 7                                                                                  |
| none | `SECURITY.md` says "BieberKit has no published release yet", and the repository has tags of releases `0.2.0-beta` to `0.6.1-beta` | Open: the maintainer says if the line is true for npm, and changes it                   |
| none | The email in `SECURITY.md` is a personal address                                                                                  | Open: the maintainer decides whether a project address should replace it                |

**What it did not test.** That the Security tab accepts a report and that it reaches the maintainer. Only a report that goes through the real channel shows it. The item of M3.1, "`SECURITY.md` process exercised once with a test report (SEC-20)", stays open until it is done.
