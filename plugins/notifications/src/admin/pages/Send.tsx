/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/pages/Send.tsx
 * @description Sends a notification to people: who, what it says, how it is sent, with a preview of what they get (UI-30, NTF-06).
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

import { FormSection, PageHeader, Refusal, StatusBadge, useAction, useText } from '@bieberkit/admin-antd';
import { Alert, Button, Checkbox, Form, Input, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { PeoplePicker } from '../components/PeoplePicker.tsx';
import { LEVELS, safeLink, toneOf, toSend } from '../lib/inbox.ts';
import type { MessageForm } from '../lib/inbox.ts';
import { useCountChanged, useInboxApi } from '../lib/useInbox.ts';

/** What the people get, as it is being written. */
function Preview(props: { readonly draft: Partial<MessageForm> | undefined }): JSX.Element {
  const t = useText();
  const { draft } = props;
  const level = draft?.level ?? 'info';
  const link = draft?.link?.trim() ?? '';
  return (
    <figure className="bk-preview">
      <figcaption>{t('notifications.send.preview')}</figcaption>
      <div className="bk-feed-body">
        <div className="bk-feed-title">
          <strong>{draft?.title?.trim() || t('notifications.send.previewTitle')}</strong>
        </div>
        {(draft?.body?.trim() ?? '') === '' ? null : <p className="bk-feed-text">{draft?.body}</p>}
        {link === '' ? null : (
          <div>
            {/* Not a link: what is typed is not followed from here, and one that is not safe is not shown to anybody (SEC-01). */}
            <span>{safeLink(link) === undefined ? t('notifications.send.linkUnsafe') : t('notifications.open')}</span>
          </div>
        )}
        <small className="bk-feed-meta">
          <StatusBadge tone={toneOf(level)}>{t(`notifications.level.${level}`)}</StatusBadge>
        </small>
      </div>
    </figure>
  );
}

export default function Send(): JSX.Element {
  const t = useText();
  const api = useInboxApi();
  const counted = useCountChanged();
  const { run, busy, failure } = useAction();
  const [form] = Form.useForm<MessageForm>();
  const draft: Partial<MessageForm> | undefined = Form.useWatch([], form);
  const [sent, setSent] = useState<{ readonly created: number; readonly queued: boolean } | undefined>();
  const send = async (values: MessageForm): Promise<void> => {
    setSent(undefined);
    if (!(await run(async () => setSent(await api.send(toSend(values)))))) return;
    form.resetFields();
    counted();
  };
  return (
    <>
      <PageHeader title={t('notifications.send.nav')} description={t('notifications.send.description')} />
      {failure === undefined ? null : <Refusal error={failure} />}
      {sent === undefined ? null : (
        <Alert
          type="success"
          showIcon
          style={{ marginBottom: 16 }}
          title={sent.queued ? t('notifications.send.queued') : t('notifications.send.done', { count: sent.created })}
        />
      )}
      <Form<MessageForm>
        form={form}
        name="bk-send-notification"
        layout="vertical"
        requiredMark={false}
        initialValues={{ level: 'info' }}
        onFinish={(values) => void send(values)}
      >
        <FormSection title={t('notifications.send.section.to')} description={t('notifications.send.section.to.help')}>
          <Form.Item label={t('notifications.send.people')} name="people" rules={[{ required: true }]}>
            <PeoplePicker />
          </Form.Item>
        </FormSection>
        <FormSection title={t('notifications.send.section.message')}>
          <Form.Item
            label={t('notifications.send.title')}
            name="title"
            rules={[{ required: true, whitespace: true, max: 200 }]}
          >
            <Input />
          </Form.Item>
          <Form.Item label={t('notifications.send.body')} name="body" rules={[{ max: 5000 }]}>
            <Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} />
          </Form.Item>
          <Form.Item label={t('notifications.column.level')} name="level">
            <Select options={LEVELS.map((value) => ({ value, label: t(`notifications.level.${value}`) }))} />
          </Form.Item>
          <Preview draft={draft} />
          {/* Drawn also while it is closed, so that what was typed in it is part of the form. */}
          <details className="bk-technical bk-send-more">
            <summary>{t('notifications.send.more')}</summary>
            <Form.Item
              label={t('notifications.column.category')}
              name="category"
              extra={t('notifications.send.categoryHelp')}
              rules={[{ pattern: /^[a-z][a-z0-9-]{0,59}$/, message: t('notifications.send.categoryHelp') }]}
            >
              <Input />
            </Form.Item>
            <Form.Item label={t('notifications.send.link')} name="link" rules={[{ max: 500 }]}>
              <Input />
            </Form.Item>
          </details>
        </FormSection>
        <FormSection title={t('notifications.send.section.how')} description={t('notifications.send.section.how.help')}>
          <Form.Item name="mail" valuePropName="checked">
            <Checkbox>{t('notifications.send.mail')}</Checkbox>
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>
            {t('notifications.send.go')}
          </Button>
        </FormSection>
      </Form>
    </>
  );
}
