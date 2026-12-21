/**
 * cms
 *
 * @file        apps/site/src/forms.tsx
 * @description Renders the interactive public forms and submits them through the generated API.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { ApiError, createClient } from '../../../packages/client/src/index.ts';
import { SiteLayout } from './theme.tsx';

export const formKinds = ['contact', 'newsletter', 'lead'] as const;
type FormKind = (typeof formKinds)[number];
type Feedback = 'sending' | 'accepted' | 'invalid' | 'limit' | 'failed';

const texts = {
  en: {
    contact: 'Contact', newsletter: 'Newsletter', lead: 'Request information',
    email: 'Email', name: 'Name', message: 'Message', send: 'Submit',
    sending: 'Submitting…', accepted: 'Thank you. We received your submission.',
    invalid: 'Check the information and try again.', limit: 'Please wait before submitting again.',
    failed: 'We could not submit the form. Please try again.',
  },
  vi: {
    contact: 'Liên hệ', newsletter: 'Bản tin', lead: 'Yêu cầu tư vấn',
    email: 'Email', name: 'Họ tên', message: 'Nội dung', send: 'Gửi',
    sending: 'Đang gửi…', accepted: 'Cảm ơn bạn. Chúng tôi đã nhận được thông tin.',
    invalid: 'Kiểm tra thông tin rồi thử lại.', limit: 'Vui lòng đợi trước khi gửi lại.',
    failed: 'Chưa gửi được biểu mẫu. Vui lòng thử lại.',
  },
  zh: {
    contact: '联系我们', newsletter: '新闻邮件', lead: '咨询',
    email: '电子邮箱', name: '姓名', message: '留言', send: '提交',
    sending: '正在提交…', accepted: '感谢您。我们已收到您的提交。',
    invalid: '请检查信息后重试。', limit: '请稍后再提交。',
    failed: '提交失败，请重试。',
  },
};

export function formText(locale: string) {
  const language = locale.split('-')[0]?.toLowerCase();
  return language === 'vi' || language === 'zh' ? texts[language] : texts.en;
}

export function PublicForm({ locale, kind }: { readonly locale: string; readonly kind: FormKind }) {
  const text = formText(locale);
  const [feedback, setFeedback] = useState<Feedback>();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const sending = feedback === 'sending';
  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const client = createClient({ baseUrl: '', credentials: 'omit' });
    if (!('postSiteFormsByKind' in client) || typeof client.postSiteFormsByKind !== 'function') {
      setFeedback('failed');
      return;
    }
    setFeedback('sending');
    try {
      await client.postSiteFormsByKind({
        path: { kind },
        body: {
          email: String(fields.get('email') ?? ''),
          website: String(fields.get('website') ?? ''),
          ...(kind === 'newsletter' ? {} : { name: String(fields.get('name') ?? '') }),
          ...(kind === 'contact' ? { message: String(fields.get('message') ?? '') } : {}),
        },
      });
      form.reset();
      setFeedback('accepted');
    } catch (error) {
      setFeedback(error instanceof ApiError
        ? error.status === 429 ? 'limit' : error.status === 400 ? 'invalid' : 'failed'
        : 'failed');
    }
  }
  return (
    <SiteLayout title={"cms"} items={[]} locale={locale}>
      <h1>{text[kind]}</h1>
      <form className="bk-site-form" method="post" onSubmit={(event) => void submit(event)}>
        <fieldset disabled={sending}>
          {kind !== 'newsletter' && <label>{text.name} <span aria-hidden="true">*</span><input name="name" autoComplete="name" maxLength={120} required /></label>}
          <label>{text.email} <span aria-hidden="true">*</span><input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          {kind === 'contact' && <label>{text.message} <span aria-hidden="true">*</span><textarea name="message" maxLength={4000} required /></label>}
          <p hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></p>
          <button type="submit" disabled={!ready || sending}>{text.send}</button>
        </fieldset>
        <p role="status" aria-live="polite">{feedback === undefined ? '' : text[feedback]}</p>
      </form>
    </SiteLayout>
  );
}
