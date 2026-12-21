---
'@bieberkit/server': minor
'@bieberkit/http': patch
---

<!--
  BieberKit

  @file        .changeset/request-limits.md
  @description Changeset: every request is limited per address and per person or key, and the doctor warns about TRUST_PROXY in production (SEC-10).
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

Every request of a project is now limited per address (1200 a minute) and per person or API key (600 a minute), on the counters of the auth limiter, whether or not the project has a site. Before, only a project with `SITE_URL` had the limit per address, and the limit per person was never on (section 13.4, SEC-10). The service principal of the site is not limited as a person.

`bieberkit doctor` warns in production when `TRUST_PROXY` is off: behind a load balancer every visitor would share one address and one limit. A project behind a proxy must set `TRUST_PROXY` to the number of proxies before it takes this release.
