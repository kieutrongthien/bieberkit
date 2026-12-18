<!--
  BieberKit

  @file        packages/mail/api/react-email.api.md
  @description API report of @bieberkit/mail: its public surface, checked in CI and reviewed in pull requests.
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

# API report: @bieberkit/mail

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { ReactElement, ReactNode } from "react";
export declare function safeHref(value: string): string | undefined;
interface MailLayoutProps {
  readonly lang: string;
  readonly title: string;
  readonly preview?: string;
  readonly children?: ReactNode;
}
export declare function MailLayout(props: MailLayoutProps): ReactElement;
export declare function MailHeading(props: {
  readonly children?: ReactNode;
}): ReactElement;
export declare function MailText(props: {
  readonly children?: ReactNode;
}): ReactElement;
export declare function MailButton(props: {
  readonly href: string;
  readonly children?: ReactNode;
}): ReactElement;
export declare function BlockHtml(props: {
  readonly html: string;
}): ReactElement;
type MailTexts = Readonly<Record<string, string>>;
type Translate = (key: string, values?: Readonly<Record<string, string | number>>) => string;
interface MailTemplateDef<Props> {
  readonly name: string;
  readonly messages: Readonly<Record<string, MailTexts>>;
  readonly subject: (t: Translate, props: Props) => string;
  readonly component: (context: {
    readonly t: Translate;
    readonly props: Props;
    readonly locale: string;
  }) => ReactElement;
}
interface RenderedMail {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly locale: string;
}
interface MailFallback {
  readonly template: string;
  readonly requested: string;
  readonly used: string;
  readonly key: string | undefined;
}
interface MailTemplatesOptions {
  readonly templates: readonly MailTemplateDef<never>[];
  readonly onFallback?: (info: MailFallback) => void;
}
interface MailTemplates {
  render<Props>(name: string, props: Props, options: {
    readonly locale: string;
  }): Promise<RenderedMail>;
}
export declare function defineMailTemplate<Props>(def: MailTemplateDef<Props>): MailTemplateDef<Props>;
export declare function createMailTemplates(options: MailTemplatesOptions): MailTemplates;
export type { MailFallback, MailLayoutProps, MailTemplateDef, MailTemplates, MailTemplatesOptions, MailTexts, RenderedMail, Translate };
```
