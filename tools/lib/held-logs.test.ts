/**
 * BieberKit
 *
 * @file        tools/lib/held-logs.test.ts
 * @description Tests that the test setup holds back JSON log lines and shows them only for a failed test.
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

import { describe, expect, it } from 'vitest';
import { holdLogLines } from './held-logs.ts';

function fakeStream(): { stream: { write: (chunk: unknown) => boolean }; written: string[] } {
  const written: string[] = [];
  return {
    written,
    stream: {
      write: (chunk: unknown) => {
        written.push(String(chunk));
        return true;
      },
    },
  };
}

const LOG_LINE = '{"time":"2026-12-17T08:00:00.000Z","level":"info","msg":"request completed","role":"web"}\n';

describe('holdLogLines', () => {
  it('holds back a JSON log line instead of writing it', () => {
    const { stream, written } = fakeStream();
    const held = holdLogLines(stream);
    stream.write(LOG_LINE);
    expect(written).toEqual([]);
    expect(held.take()).toEqual([LOG_LINE]);
    held.restore();
  });

  it('writes any other output through', () => {
    const { stream, written } = fakeStream();
    const held = holdLogLines(stream);
    stream.write('Publish @bieberkit/core@0.0.1\n');
    stream.write('{"not":"a log line"}\n');
    expect(written).toEqual(['Publish @bieberkit/core@0.0.1\n', '{"not":"a log line"}\n']);
    expect(held.take()).toEqual([]);
    held.restore();
  });

  it('take empties the held lines, and flush writes them through', () => {
    const { stream, written } = fakeStream();
    const held = holdLogLines(stream);
    stream.write(LOG_LINE);
    held.flush();
    expect(written).toEqual([LOG_LINE]);
    expect(held.take()).toEqual([]);
    held.restore();
  });

  it('restore puts the original write back', () => {
    const { stream, written } = fakeStream();
    const original = stream.write;
    const held = holdLogLines(stream);
    held.restore();
    expect(stream.write).toBe(original);
    stream.write(LOG_LINE);
    expect(written).toEqual([LOG_LINE]);
  });
});
