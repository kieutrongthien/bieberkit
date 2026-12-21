<!--
  BieberKit

  @file        packages/admin-antd/api/content-editor.api.md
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
import { Content, ContentDocument } from "@bieberkit/content";
import { JSX, ReactNode } from "react";
import { ReactRenderOptions } from "@bieberkit/content/react";
export interface PickedImage {
  readonly src: string;
  readonly alt: string;
}
export interface ImagePickerProps {
  readonly onPick: (image: PickedImage) => void;
  readonly onClose: () => void;
}
export type ImagePicker = (props: ImagePickerProps) => ReactNode;
export interface ContentEditorProps {
  readonly value?: unknown;
  readonly id?: string | undefined;
  readonly label?: string | undefined;
  readonly onChange?: ((value: ContentDocument) => void) | undefined;
  readonly disabled?: boolean;
  readonly onValidityChange?: (valid: boolean) => void;
  readonly content?: Content;
  readonly renderOptions?: ReactRenderOptions;
  readonly imagePicker?: ImagePicker;
}
export declare function ContentEditor({ value, id, label, onChange, disabled, onValidityChange, content: suppliedContent, renderOptions, imagePicker }: ContentEditorProps): JSX.Element;
```
