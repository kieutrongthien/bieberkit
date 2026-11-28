<!--
  BieberKit

  @file        plugins/roles/README.md
  @description Overview of the @bieberkit/plugin-roles plugin.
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

# @bieberkit/plugin-roles

Roles and their permissions: the list, the permission catalogue, create, change, assign, and the base roles of the seed.

- In the admin it gives the roles at `/roles`: permissions by module, members, giving and taking a role, copy, and delete with reassignment, through its export `./admin` (UI-34). React and Ant Design are optional peers, so a server installs it without them.
- A first-party plugin of the `blank` template (spec section 12). It is a dependency of the project and is never copied into it (PLG-01).
- Status: in progress (M1.8). The design is in [the specification](../../docs/spec/SPEC.md) and in [docs/modules/plugins.md](../../docs/modules/plugins.md).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
