/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/PageHeader.tsx
 * @description The header of a page: the way back, one title with its state, a sentence, and the actions (UI-40).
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

import { Typography } from 'antd';
import { useContext, useLayoutEffect } from 'react';
import type { JSX, ReactNode } from 'react';
import { PageHeadContext } from '../lib/page-head.ts';
import { AdminLink } from './AdminLink.tsx';
import { Icon } from './icons.tsx';

export interface BackLink {
  /** A route of the admin, such as `/users`. */
  readonly to: string;
  readonly search?: Readonly<Record<string, unknown>>;
  readonly label: string;
}

export function PageHeader(props: {
  readonly title: string;
  readonly description?: ReactNode;
  readonly back?: BackLink;
  /** The state of what the page shows, beside the title. */
  readonly badge?: ReactNode;
  /** The main action last, so that it is at the right edge. */
  readonly actions?: ReactNode;
}): JSX.Element {
  const { back } = props;
  const claim = useContext(PageHeadContext);
  useLayoutEffect(() => {
    claim?.(true);
    return () => claim?.(false);
  }, [claim]);
  return (
    <div className="bk-page-header">
      {back === undefined ? null : (
        <div className="bk-page-back">
          <AdminLink to={back.to} {...(back.search === undefined ? {} : { search: back.search })}>
            <Icon names={['back']} size={16} />
            {back.label}
          </AdminLink>
        </div>
      )}
      <div className="bk-page-header-row">
        <div className="bk-page-header-text">
          <div className="bk-page-header-title">
            <Typography.Title level={1} className="bk-title">
              {props.title}
            </Typography.Title>
            {props.badge}
          </div>
          {props.description === undefined ? null : <div className="bk-page-description">{props.description}</div>}
        </div>
        {props.actions === undefined ? null : <div className="bk-page-header-actions">{props.actions}</div>}
      </div>
    </div>
  );
}
