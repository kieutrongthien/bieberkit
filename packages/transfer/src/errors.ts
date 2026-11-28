/**
 * BieberKit
 *
 * @file        packages/transfer/src/errors.ts
 * @description The refusals of an export, as problems of the API with a stable code (MOD-17).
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

import { HttpError } from '@bieberkit/http';

export const unknownTransfer = (name: string): HttpError =>
  new HttpError(
    'TRANSFER_UNKNOWN',
    404,
    `"${name}" is not a kind of data that can be exported.`,
    'Ask GET /api/v1/transfers/definitions for what you may use.',
  );

export const transferNotFound = (): HttpError =>
  new HttpError(
    'TRANSFER_NOT_FOUND',
    404,
    'There is no such transfer.',
    'Check the id. A transfer is read by the person who asked for it, in the same tenant.',
  );

export const transferForbidden = (): HttpError =>
  new HttpError(
    'TRANSFER_FORBIDDEN',
    403,
    'You may not export this.',
    'Ask an administrator for the permission to read this data.',
  );

export const unauthenticated = (): HttpError =>
  new HttpError('HTTP_UNAUTHENTICATED', 401, 'Sign in to do this.', 'Send a valid session or API key.');
