/**
 * BieberKit
 *
 * @file        packages/documents/src/errors.ts
 * @description The answers of the routes of documents, each with a stable code and the fix for it (MOD-17, DOC-02).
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

export const unknownDocument = (name: string): HttpError =>
  new HttpError(
    'DOCUMENT_UNKNOWN',
    404,
    `"${name}" is not a document.`,
    'Ask GET /api/v1/documents/definitions for the documents that you may print.',
  );

export const documentNotFound = (): HttpError =>
  new HttpError(
    'DOCUMENT_NOT_FOUND',
    404,
    'There is no such document.',
    'Check the id. A document is read by the person who asked for it, in the same tenant.',
  );

export const documentForbidden = (): HttpError =>
  new HttpError(
    'DOCUMENT_FORBIDDEN',
    403,
    'You may not print this.',
    'Ask an administrator for the permission to print this document.',
  );

export const tooManyRenders = (most: number): HttpError =>
  new HttpError(
    'DOCUMENT_TOO_MANY',
    429,
    `A person has at most ${String(most)} documents that are not done.`,
    'Wait for one to end, or cancel one.',
  );

export const unauthenticated = (): HttpError =>
  new HttpError('HTTP_UNAUTHENTICATED', 401, 'Sign in to do this.', 'Send a valid session or API key.');
