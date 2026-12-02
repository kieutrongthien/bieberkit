/**
 * BieberKit
 *
 * @file        plugins/menus/src/admin/pages/MenusPage.tsx
 * @description Loads and edits the ordered main menu for a selected locale.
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

import { useAdminClient, useCan, useLanguage, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Skeleton, Space } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { MenuForm } from '../components/MenuForm.tsx';
import { readMenu } from '../lib/menu.ts';

export default function MenusPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const canManage = useCan('menus.manage');
  const { locale: language } = useLanguage();
  const [locale, setLocale] = useState<string>(language);
  const url = '/api/v1/menus/main/' + encodeURIComponent(locale);
  const menu = useQuery({
    queryKey: [url],
    queryFn: async () => readMenu(await client.request('GET', url)),
  });
  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Form<{ locale: string }>
        layout="inline"
        initialValues={{ locale }}
        onFinish={(value) => {
          const selected = value.locale.trim();
          if (selected !== '') setLocale(selected);
        }}
      >
        <Form.Item name="locale" label={text('menus.locale')} rules={[{ required: true, whitespace: true }]}>
          <Input maxLength={32} />
        </Form.Item>
        <Button htmlType="submit">{text('menus.load')}</Button>
      </Form>
      {menu.isPending && <Skeleton active />}
      {menu.isError && (
        <Alert
          type="error"
          showIcon
          title={menu.error.message}
          action={
            <Button type="link" onClick={() => void menu.refetch()}>
              {text('menus.retry')}
            </Button>
          }
        />
      )}
      {menu.data !== undefined && <MenuForm key={url} url={url} initial={menu.data} canManage={canManage} />}
    </Space>
  );
}
