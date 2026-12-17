/**
 * BieberKit
 *
 * @file        packages/http/src/stream.ts
 * @description The types of a streaming route: a long-lived GET that goes through the stages of the pipeline and then writes as long as it likes (RT-01, RT-04).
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

import type { Principal, RequestInfo } from './ports.ts';

export interface StreamWriter {
  /** Writes text. It answers `false` when the client is not reading and the data waits, and `false` for ever once the stream is closed. */
  write(chunk: string): boolean;
  /** Ends the stream. A second call does nothing. */
  end(): void;
  /** Settles when the stream is closed, whoever closed it. */
  readonly closed: Promise<void>;
}

export interface StreamContext {
  /** Who is calling, as the pipeline found out. A stream decides what a missing principal means. */
  readonly principal: Principal | undefined;
  readonly tenantId: string | undefined;
  readonly request: RequestInfo;
  readonly requestId: string;
  /** Aborts when the client goes away and when the server stops. */
  readonly signal: AbortSignal;
  /**
   * Sends the headers, at once, and gives the writer. A handler that throws before it opens gets the problem response of its error. It
   * is the answer of a `text/event-stream` with `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no`; `headers` adds to it.
   */
  open(headers?: Readonly<Record<string, string>>): StreamWriter;
}

export interface StreamDef {
  /** The exact path of a GET. A path under it is not this route. */
  readonly url: string;
  handler(context: StreamContext): void | Promise<void>;
}
