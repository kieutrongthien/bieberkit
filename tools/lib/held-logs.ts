/**
 * BieberKit
 *
 * @file        tools/lib/held-logs.ts
 * @description Holds back the JSON log lines that code under test writes to a stream, so a run prints them only for a failed test.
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

export interface WritableLike {
  write: (chunk: string | Uint8Array, ...rest: never[]) => boolean;
}

export interface HeldLogs {
  /** The lines held since the last take or flush. Empties the list. */
  take(): string[];
  /** Writes the held lines through to the stream and empties the list. */
  flush(): void;
  /** Puts the original write of the stream back. */
  restore(): void;
}

// The default logger of @bieberkit/core writes one JSON object per line, and its first key is always `time` (OBS-01).
const LOG_LINE = /^\{"time":"[^"]+","level":"[a-z]+"/;

/** Replaces the write of a stream so that log lines are kept in memory and anything else passes through. */
export function holdLogLines(stream: WritableLike): HeldLogs {
  const original = stream.write;
  const write = original.bind(stream);
  let held: string[] = [];
  stream.write = (chunk: string | Uint8Array, ...rest: never[]): boolean => {
    if (typeof chunk === 'string' && LOG_LINE.test(chunk)) {
      held.push(chunk);
      return true;
    }
    return write(chunk, ...rest);
  };
  return {
    take() {
      const lines = held;
      held = [];
      return lines;
    },
    flush() {
      for (const line of this.take()) write(line);
    },
    restore() {
      stream.write = original;
    },
  };
}
