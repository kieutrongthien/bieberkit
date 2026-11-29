<!--
  BieberKit

  @file        plugins/users/README.md
  @description Overview of the @bieberkit/plugin-users plugin.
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

# @bieberkit/plugin-users

The users of the application: a list, an invitation with a password, and the administrator account of the seed.

- In the admin it gives the people at `/users` (the list, adding and inviting, a person with their roles, groups, sessions and permissions), the sign in, the pages of a forgotten and of a new password, the second factor, and the tabs of one's own account, through its export `./admin` (UI-34). React and Ant Design are optional peers, so a server installs it without them.
- In a request that names a tenant, an account is changed only when its roles are of that tenant (`USERS_SHARED_ACCOUNT`), and a new person needs a role of it (`USERS_ROLE_REQUIRED`), ADR 0042.
- A first-party plugin of the `blank` template (spec section 12). It is a dependency of the project and is never copied into it (PLG-01).
- Status: in progress (M1.8). The design is in [the specification](../../docs/spec/SPEC.md) and in [docs/modules/plugins.md](../../docs/modules/plugins.md).
- Options: how long an invitation lasts and how many invitations of an import are sent each minute are settings of the group `users`. Until an administrator stores one, its variable (`USERS_INVITE_TTL_DAYS`, `USERS_IMPORT_INVITES_PER_MINUTE`) holds.

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
