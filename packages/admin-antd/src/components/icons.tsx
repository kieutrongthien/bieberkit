/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/icons.tsx
 * @description The icons of the admin, drawn as strokes so that no icon dependency is needed, and the drawing of an empty folder (UI-23, UI-24).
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

import type { JSX } from 'react';

const LAYERS = 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5';
const TAG = 'M3 12V4h8l10 10-8 8zM8.5 8.5h.01';
const BELL = 'M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4';

const PATHS: Readonly<Record<string, string>> = {
  users:
    'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
  roles: 'M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z',
  folder: 'M3 6h6l2 2h10v11H3z',
  media: 'M3 6h6l2 2h10v11H3z',
  bell: BELL,
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  columns: 'M4 5h16v14H4zM10 5v14M15 5v14',
  views: 'M6 4h12v17l-6-4-6 4z',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  upload: 'M12 15V4M7 8l5-5 5 5M5 20h14',
  back: 'M19 12H5M11 6l-6 6 6 6',
  chevron: 'M9 6l6 6-6 6',
  close: 'M6 6l12 12M18 6L6 18',
  more: 'M4 12a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0M10.8 12a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0M17.6 12a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0',
  inbox: 'M4 13l2.5-8h11L20 13v6H4zM4 13h4.5l1.5 3h4l1.5-3H20',
  send: 'M21 3L10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z',
  notifications: BELL,
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M18 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM12 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  'audit-log': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM15.5 15.5L21 21',
  article: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  layers: LAYERS,
  categories: LAYERS,
  tag: TAG,
  tags: TAG,
  list: 'M4 6h16M4 12h16M4 18h10',
  redirect: 'M4 18V10a3 3 0 0 1 3-3h13M16 3l4 4-4 4',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  pulse: 'M3 12h4l2.5-6 4 12 2.5-6h5',
  link: 'M10 14a4 4 0 0 1 0-5.7l2.3-2.3a4 4 0 0 1 5.7 5.7l-1.2 1.2M14 10a4 4 0 0 1 0 5.7l-2.3 2.3a4 4 0 0 1-5.7-5.7l1.2-1.2',
  flow: 'M5 5h5v5H5zM14 14h5v5h-5zM10 7.5h4a2 2 0 0 1 2 2V14',
  fields: 'M4 7h16M4 12h10M4 17h6M17 14v6M14 17h6',
  plain: 'M6 4h9l4 4v12H6zM15 4v4h4',
};

/** The first of the names that the admin draws, or a plain sheet. It is decoration: the text beside it names the entry. */
export function Icon(props: { readonly names: readonly string[]; readonly size?: number }): JSX.Element {
  const size = props.size ?? 18;
  const name = props.names.find((candidate) => Object.hasOwn(PATHS, candidate)) ?? 'plain';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** An empty folder: what the admin shows where there is nothing, and while it opens. */
export function FolderArt(props: { readonly className?: string }): JSX.Element {
  return (
    <svg className={props.className ?? 'bk-folder-art'} viewBox="0 0 64 48" aria-hidden="true" focusable="false">
      <path
        className="bk-folder-back"
        d="M2 8a4 4 0 0 1 4-4h18l6 6h28a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z"
      />
      <rect className="bk-folder-front" x="2" y="18" width="60" height="28" rx="4" />
      <rect className="bk-folder-mark" x="10" y="28" width="12" height="6" />
    </svg>
  );
}
