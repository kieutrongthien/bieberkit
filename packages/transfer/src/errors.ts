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

export const tooManyRows = (most: number): HttpError =>
  new HttpError(
    'TRANSFER_TOO_MANY_ROWS',
    413,
    `A transfer holds at most ${String(most)} rows.`,
    'Split the file, or narrow the filters.',
  );

export const fileTooLarge = (message: string, fix = 'Split the file into smaller ones, or send CSV.'): HttpError =>
  new HttpError('TRANSFER_FILE_TOO_LARGE', 413, message, fix);

export const fileUnreadable = (message: string, fix = 'Save the file again as CSV UTF-8 or XLSX.'): HttpError =>
  new HttpError('TRANSFER_FILE_UNREADABLE', 422, message, fix);

export const cellTooLong = (most: number): HttpError =>
  new HttpError(
    'TRANSFER_CELL_TOO_LONG',
    422,
    `A value is longer than the ${String(most)} characters that a cell of a spreadsheet holds.`,
    'Export as CSV, which keeps the whole value.',
  );

export const xlsxUnavailable = (reader: string): HttpError =>
  new HttpError(
    'TRANSFER_XLSX_UNAVAILABLE',
    501,
    'This installation cannot read XLSX files.',
    `Add the package "${reader}" to the application, or send CSV.`,
  );

export const transferState = (): HttpError =>
  new HttpError(
    'TRANSFER_STATE',
    409,
    'This transfer is not at the step for that.',
    'Wait for the step before, or start again.',
  );

export const mappingInvalid = (message: string): HttpError =>
  new HttpError('TRANSFER_MAPPING_INVALID', 422, message, 'Map every column that is required, each once.');

export const tooManyOpen = (most: number): HttpError =>
  new HttpError(
    'TRANSFER_TOO_MANY_OPEN',
    409,
    `You have ${String(most)} imports that are not done.`,
    'Finish or cancel one of your imports.',
  );

export const importForbidden = (): HttpError =>
  new HttpError(
    'TRANSFER_FORBIDDEN',
    403,
    'You may not import this.',
    'Ask an administrator for the permission to create this data.',
  );

export const unauthenticated = (): HttpError =>
  new HttpError('HTTP_UNAUTHENTICATED', 401, 'Sign in to do this.', 'Send a valid session or API key.');
