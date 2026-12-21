/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/services/patterns.ts
 * @description The event patterns of an endpoint: which names are valid, and which events they match (WH-01).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

const NAME = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;

/** `*`, a full event name, or a name that ends in `.*` (`crm.deal.*`). */
export function isEventPattern(pattern: string): boolean {
  if (pattern === '*') return true;
  return NAME.test(pattern.endsWith('.*') ? pattern.slice(0, -2) : pattern);
}

/** True when the event is one of the patterns of an endpoint: `*` is every event, `x.*` the events that start with `x.`. */
export function matchesEvent(patterns: readonly string[], event: string): boolean {
  return patterns.some((pattern) => {
    if (pattern === '*') return true;
    if (!pattern.endsWith('.*')) return pattern === event;
    const prefix = pattern.slice(0, -1);
    return event.length > prefix.length && event.startsWith(prefix);
  });
}
