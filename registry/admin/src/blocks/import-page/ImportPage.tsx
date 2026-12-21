/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/import-page/ImportPage.tsx
 * @description A page of the admin with one row for each kind of record that the person may import, each opening the import wizard of the admin (UI-09, IO-03, UI-35 slot 2).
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

import { EmptyState, ImportButton, PageHeader, useLanguage, useMeta, useText } from '@bieberkit/admin-antd';
import { labelText } from '@bieberkit/admin-core';
import { useQueryClient } from '@tanstack/react-query';
import { List } from 'antd';
import type { JSX } from 'react';
import { importable } from './importable.ts';

export default function ImportPage(): JSX.Element {
  const text = useText();
  const meta = useMeta();
  const queries = useQueryClient();
  const { locale } = useLanguage();
  const entities = importable(meta?.entities ?? []);
  return (
    <>
      <PageHeader title={text('app.importPage.title')} description={text('app.importPage.help')} />
      {entities.length === 0 ? (
        <EmptyState title={text('app.importPage.empty')} text={text('app.importPage.emptyHelp')} />
      ) : (
        <List
          bordered
          dataSource={entities}
          renderItem={(entity) => {
            const name = labelText(entity.label, locale, entity.name);
            return (
              <List.Item
                key={entity.name}
                actions={[
                  <ImportButton
                    key="import"
                    definition={entity.name}
                    name={name}
                    // The lists that show these rows are read again, so that what was imported is there when the person goes back.
                    onImported={() => void queries.invalidateQueries()}
                  />,
                ]}
              >
                {name}
              </List.Item>
            );
          }}
        />
      )}
    </>
  );
}
