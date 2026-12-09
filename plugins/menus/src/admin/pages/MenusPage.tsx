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

import {
  PageHeader,
  FormSection,
  Refusal,
  useAdminClient,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useLanguage,
  useText,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Form, Input, Skeleton } from 'antd';
import type { JSX } from 'react';
import { MenuForm } from '../components/MenuForm.tsx';
import { readMenu } from '../lib/menu.ts';

export default function MenusPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const navigate = useAdminNavigate();
  const search = useAdminSearch();
  const canManage = useCan('menus.manage');
  const { locale: language } = useLanguage();
  const locale = search['locale'] ?? language;
  const url = '/api/v1/menus/main/' + encodeURIComponent(locale);
  const menu = useQuery({ queryKey: [url], queryFn: async () => readMenu(await client.request('GET', url)) });
  return (
    <>
      <PageHeader title={text('menus.title')} description={text('menus.description')} />
      <div className="bk-sheet bk-form-sheet">
        <FormSection title={text('menus.locale')} description={text('menus.localeHelp')}>
          <Form<{ locale: string }>
            key={locale}
            layout="vertical"
            initialValues={{ locale }}
            onFinish={({ locale: next }) => {
              if (next.trim() !== '' && next.trim() !== locale)
                navigate('/site-menus', { search: { locale: next.trim() } });
            }}
          >
            <Form.Item
              name="locale"
              label={text('menus.locale')}
              rules={[
                { required: true, whitespace: true },
                {
                  validator: (_rule, value: unknown) => {
                    try {
                      Intl.getCanonicalLocales(typeof value === 'string' ? value.trim() : '');
                      return Promise.resolve();
                    } catch {
                      return Promise.reject(new Error(text('menus.localeInvalid')));
                    }
                  },
                },
              ]}
            >
              <Input maxLength={32} placeholder="en, vi, zh" />
            </Form.Item>
            <Button htmlType="submit">{text('menus.load')}</Button>
          </Form>
        </FormSection>
        {menu.isPending ? (
          <Skeleton active />
        ) : menu.isError ? (
          <>
            <Refusal error={menu.error} />
            <Button onClick={() => void menu.refetch()}>{text('menus.retry')}</Button>
          </>
        ) : (
          <MenuForm key={url} url={url} initial={menu.data} canManage={canManage} />
        )}
      </div>
    </>
  );
}
