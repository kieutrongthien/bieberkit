/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/components/SendModal.tsx
 * @description The window that sends a notification: who gets it, what it says with what they will see, and whether it is mailed too (UI-30, NTF-06).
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

import { Refusal, StatusBadge, useAction, useAdminClient, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { App, Checkbox, Form, Input, Modal, Select } from 'antd';
import type { JSX } from 'react';
import { PeoplePicker } from './PeoplePicker.tsx';
import { LEVELS, mailAllowed, notUserIds, safeLink, toneOf, toSend } from '../lib/inbox.ts';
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

/** What is typed is gone when the window is closed. A click beside it does not close it, so that nothing is lost by chance. */
export function SendModal(props: { readonly onClose: () => void; readonly onSent?: () => void }): JSX.Element {
  const t = useText();
  const api = useInboxApi();
  const counted = useCountChanged();
  const { message } = App.useApp();
  const { run, busy, failure } = useAction();
  const [form] = Form.useForm<MessageForm>();
  const draft: Partial<MessageForm> | undefined = Form.useWatch([], form);
  const client = useAdminClient();
  const byMail = useQuery({ queryKey: ['notifications', 'mail-allowed'], queryFn: () => mailAllowed(client) });
  const send = async (values: MessageForm): Promise<void> => {
    let sent: { readonly created: number; readonly queued: boolean } | undefined;
    if (!(await run(async () => (sent = await api.send(toSend(values))))) || sent === undefined) return;
    void message.success(
      sent.queued ? t('notifications.send.queued') : t('notifications.send.done', { count: sent.created }),
    );
    counted();
    props.onSent?.();
    props.onClose();
  };
  return (
    <Modal
      open
      title={t('notifications.send.nav')}
      width={640}
      mask={{ closable: false }}
      okText={t('notifications.send.go')}
      cancelText={t('notifications.send.cancel')}
      confirmLoading={busy}
      onOk={() => form.submit()}
      onCancel={props.onClose}
    >
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form<MessageForm>
        form={form}
        name="bk-send-notification"
        layout="vertical"
        requiredMark={false}
        initialValues={{ level: 'info' }}
        onFinish={(values) => void send(values)}
      >
        <Form.Item
          label={t('notifications.send.people')}
          name="people"
          rules={[
            { required: true },
            {
              validator: async (_rule, value: readonly string[] | undefined) => {
                if (notUserIds(value ?? []).length > 0) throw new Error(t('notifications.send.idsInvalid'));
              },
            },
          ]}
        >
          <PeoplePicker />
        </Form.Item>
        <Form.Item
          label={t('notifications.send.title')}
          name="title"
          rules={[{ required: true, whitespace: true, max: 200 }]}
        >
          <Input />
        </Form.Item>
        <Form.Item label={t('notifications.send.body')} name="body" rules={[{ max: 5000 }]}>
          <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} />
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
        {byMail.data === false ? (
          <p>{t('notifications.send.mailOff')}</p>
        ) : (
          <Form.Item name="mail" valuePropName="checked" extra={t('notifications.send.section.how.help')}>
            <Checkbox>{t('notifications.send.mail')}</Checkbox>
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
}
