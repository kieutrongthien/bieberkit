<!--
  BieberKit

  @file        packages/admin-antd/api/index.api.md
  @description API report of @bieberkit/admin-antd: its public surface, checked in CI and reviewed in pull requests.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm api:update
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# API report: @bieberkit/admin-antd

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { Action, useAction } from "./lib/useAction.js";
import { AdminComponent } from "./slots/slots.js";
import { AdminLanguage, AdminNotice, NavigateOptions, Text, useAdminAddress, useAdminClient, useAdminNavigate, useAdminSearch, useCan, useCodeLabel, useLanguage, useMeta, useNotice, usePluginText, useSession, useWrittenCodeLabel } from "./lib/hooks.js";
import { AdminLink } from "./components/AdminLink.js";
import { AdminPart, StartOptions, startAdmin } from "./app/start.js";
import { AuthLinks, AuthShell, CodeInput } from "./components/AuthShell.js";
import { BackLink, PageHeader } from "./components/PageHeader.js";
import { BulkOutcomes, runForEach } from "./lib/bulk.js";
import { BulkResult } from "./components/BulkResult.js";
import { CodeKind } from "./lib/codes.js";
import { CursorList, useCursorList } from "./lib/useCursorList.js";
import { DataColumn, DataList, RowAction } from "./components/DataList.js";
import { Density, TableLayout } from "./lib/table.js";
import { EmptyState } from "./components/EmptyState.js";
import { ExportButton } from "./components/ExportButton.js";
import { ExportSource } from "./components/ExportDialog.js";
import { FieldProps, GateProps, ListActionProps, NoticeProps, RecordTabProps, ScreenProps, SignInProps } from "./slots/slot-props.js";
import { FileDrop } from "./components/FileDrop.js";
import { FilterBar, FilterChoice, FilterSearch } from "./components/FilterBar.js";
import { FolderArt, Icon } from "./components/icons.js";
import { FormSection } from "./components/FormSection.js";
import { GateShell } from "./components/GateShell.js";
import { ImportButton, ImportButtonProps } from "./components/ImportButton.js";
import { LanguageInput } from "./components/LanguageInput.js";
import { Pager } from "./components/Pager.js";
import { PersonCell } from "./components/PersonCell.js";
import { Question, useConfirm } from "./lib/useConfirm.js";
import { Refusal, RefusalText, refusalOf } from "./components/Refusal.js";
import { SaveBar } from "./components/SaveBar.js";
import { SavedViews } from "./components/SavedViews.js";
import { Selection, useSelection } from "./lib/useSelection.js";
import { SelectionBar } from "./components/SelectionBar.js";
import { SettingColumn, TableSettings } from "./components/TableSettings.js";
import { StatusBadge, StatusTone } from "./components/StatusBadge.js";
import { TableView } from "./lib/views.js";
import { Technical, TechnicalItem } from "./components/Technical.js";
import { When } from "./components/When.js";
import { useContentBlocks } from "./lib/content-blocks.js";
import { useRealtimeUp, useSignals } from "./lib/realtime.js";
import { useRefreshLook } from "./lib/look.js";
import { useTableLayout } from "./lib/useTableState.js";
export declare const packageName: string;
export { type Action, type AdminComponent, type AdminLanguage, AdminLink, type AdminNotice, type AdminPart, AuthLinks, AuthShell, type BackLink, type BulkOutcomes, BulkResult, CodeInput, type CodeKind, type CursorList, type DataColumn, DataList, type Density, EmptyState, ExportButton, type ExportSource, type FieldProps, FileDrop, FilterBar, type FilterChoice, type FilterSearch, FolderArt, FormSection, type GateProps, GateShell, Icon, ImportButton, type ImportButtonProps, LanguageInput, type ListActionProps, type NavigateOptions, type NoticeProps, PageHeader, Pager, PersonCell, type Question, type RecordTabProps, Refusal, type RefusalText, type RowAction, SaveBar, SavedViews, type ScreenProps, type Selection, SelectionBar, type SettingColumn, type SignInProps, type StartOptions, StatusBadge, type StatusTone, type TableLayout, TableSettings, type TableView, Technical, type TechnicalItem, type Text, When, refusalOf, runForEach, startAdmin, useAction, useAdminAddress, useAdminClient, useAdminNavigate, useAdminSearch, useCan, useCodeLabel, useConfirm, useContentBlocks, useCursorList, useLanguage, useMeta, useNotice, useRealtimeUp, useRefreshLook, useSelection, useSession, useSignals, useTableLayout, usePluginText as useText, useWrittenCodeLabel };
```
