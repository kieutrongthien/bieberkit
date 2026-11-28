/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/sender.ts
 * @description Sends the bytes of a file to the storage and says how far it is, which `fetch` cannot (UI-31).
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

/** A `fetch` for one upload that calls `progress` with the share that was sent, from 0 to 100. */
export function sendingWith(progress: (percent: number) => void): typeof fetch {
  return (input, init) =>
    new Promise<Response>((resolve, reject) => {
      const request = new XMLHttpRequest();
      const address = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      request.open(init?.method ?? 'PUT', address);
      // The bytes go to the storage with the headers that were signed, and with no cookie.
      request.withCredentials = false;
      for (const [name, value] of Object.entries(Object(init?.headers))) request.setRequestHeader(name, String(value));
      request.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) progress(Math.floor((event.loaded / event.total) * 100));
      });
      request.addEventListener('load', () =>
        // A response without a body, whatever the storage sent: only whether it took the bytes counts.
        resolve(new Response(null, { status: request.status >= 200 && request.status < 600 ? request.status : 502 })),
      );
      request.addEventListener('error', () => reject(new TypeError('The storage did not answer.')));
      request.addEventListener('abort', () => reject(new TypeError('The upload was stopped.')));
      const body: unknown = init?.body;
      request.send(body instanceof Blob ? body : null);
    });
}
