/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/index.ts
 * @description Public entry point of @bieberkit/admin-antd.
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

// The public API of @bieberkit/admin-antd: the shell that a project builds its admin from, and what the admin part of a plugin uses.

export { startAdmin } from './app/start.tsx';
export type { AdminComponent, AdminPart, StartOptions } from './app/start.tsx';

// What the screens of a plugin use (UI-38).
export {
  useAdminAddress,
  useAdminClient,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useCodeLabel,
  useWrittenCodeLabel,
  useLanguage,
  useMeta,
  useNotice,
  useSession,
  usePluginText as useText,
} from './lib/hooks.ts';
export { useRefreshLook } from './lib/look.ts';
export { useRealtimeUp, useSignals } from './lib/realtime.tsx';
export { useContentBlocks } from './lib/content-blocks.ts';
export type { AdminLanguage, AdminNotice, NavigateOptions, Text } from './lib/hooks.ts';
export { AdminLink } from './components/AdminLink.tsx';
export { DataList } from './components/DataList.tsx';
export type { DataColumn, RowAction } from './components/DataList.tsx';
export { TableSettings } from './components/TableSettings.tsx';
export type { SettingColumn } from './components/TableSettings.tsx';
export { SavedViews } from './components/SavedViews.tsx';
export { ExportButton } from './components/ExportButton.tsx';
export { ImportButton } from './components/ImportButton.tsx';
export type { ImportButtonProps } from './components/ImportButton.tsx';
export type { ExportSource } from './components/ExportDialog.tsx';
export { SelectionBar } from './components/SelectionBar.tsx';
export { BulkResult } from './components/BulkResult.tsx';
export { useTableLayout } from './lib/useTableState.ts';
export type { Density, TableLayout } from './lib/table.ts';
export type { TableView } from './lib/views.ts';
export { useSelection } from './lib/useSelection.ts';
export type { Selection } from './lib/useSelection.ts';
export { runForEach } from './lib/bulk.ts';
export type { BulkOutcomes } from './lib/bulk.ts';
export { PageHeader } from './components/PageHeader.tsx';
export type { BackLink } from './components/PageHeader.tsx';
export { EmptyState } from './components/EmptyState.tsx';
export { StatusBadge } from './components/StatusBadge.tsx';
export type { StatusTone } from './components/StatusBadge.tsx';
export { LanguageInput } from './components/LanguageInput.tsx';
export { PersonCell } from './components/PersonCell.tsx';
export { FilterBar } from './components/FilterBar.tsx';
export type { FilterChoice, FilterSearch } from './components/FilterBar.tsx';
export { FormSection } from './components/FormSection.tsx';
export { SaveBar } from './components/SaveBar.tsx';
export { FileDrop } from './components/FileDrop.tsx';
export { Technical } from './components/Technical.tsx';
export type { TechnicalItem } from './components/Technical.tsx';
export { When } from './components/When.tsx';
export type { CodeKind } from './lib/codes.ts';
export { useConfirm } from './lib/useConfirm.ts';
export type { Question } from './lib/useConfirm.ts';
export { Pager } from './components/Pager.tsx';
export { Refusal, refusalOf } from './components/Refusal.tsx';
export type { RefusalText } from './components/Refusal.tsx';
export { useAction } from './lib/useAction.ts';
export type { Action } from './lib/useAction.ts';
export { useCursorList } from './lib/useCursorList.ts';
export type { CursorList } from './lib/useCursorList.ts';
export { AuthLinks, AuthShell, CodeInput } from './components/AuthShell.tsx';
export { GateShell } from './components/GateShell.tsx';
export { FolderArt, Icon } from './components/icons.tsx';
export type {
  FieldProps,
  GateProps,
  NoticeProps,
  RecordTabProps,
  ListActionProps,
  ScreenProps,
  SignInProps,
} from './slots/slot-props.ts';

/** npm name of this package. */
export const packageName: string = '@bieberkit/admin-antd';
