<!--
  BieberKit

  @file        packages/workflows/README.md
  @description Explains what the workflows package does and where its design is.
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

# @bieberkit/workflows

Persistent multi-step workflows: state saved after every step, retry with a backoff, compensation in reverse order, and waits for an event or a timer that hold no worker (WF-01 to WF-05).

- Status: draft. The tests come first and the engine waits for the maintainer. Design: [ADR 0063](../../docs/adr/0063-workflows.md) and [docs/modules/workflows.md](../../docs/modules/workflows.md).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
