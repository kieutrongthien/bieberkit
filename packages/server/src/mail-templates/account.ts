/**
 * BieberKit
 *
 * @file        packages/server/src/mail-templates/account.ts
 * @description The five account mails as templates in en, vi and zh: reset, verification, invitation, new device and second factor removed (M-02, BPL-02, USR-10, USR-11).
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

import { defineMailTemplate, MailButton, MailHeading, MailLayout, MailText } from '@bieberkit/mail/react-email';
import type { MailTemplateDef } from '@bieberkit/mail/react-email';
import { createElement as h } from 'react';

interface LinkProps {
  readonly url: string;
}

interface DeviceProps {
  readonly device: string;
  readonly ip: string;
  readonly at: string;
}

/** A mail with a sentence and one button: the address is the one that Better Auth made, and it is the only way in. */
function linkMail(
  name: string,
  texts: Readonly<Record<'en' | 'vi' | 'zh', Readonly<{ subject: string; body: string; action: string }>>>,
): MailTemplateDef<LinkProps> {
  return defineMailTemplate<LinkProps>({
    name,
    messages: texts,
    subject: (t) => t('subject'),
    component: ({ t, props, locale }) =>
      h(
        MailLayout,
        { lang: locale, title: t('subject') },
        h(MailHeading, null, t('subject')),
        h(MailText, null, t('body')),
        h(MailButton, { href: props.url }, t('action')),
      ),
  });
}

export const resetPasswordMail: MailTemplateDef<LinkProps> = linkMail('auth.reset-password', {
  en: { subject: 'Reset your password', body: 'Reset your password using this link:', action: 'Reset password' },
  vi: {
    subject: 'Đặt lại mật khẩu của bạn',
    body: 'Đặt lại mật khẩu của bạn bằng liên kết này:',
    action: 'Đặt lại mật khẩu',
  },
  zh: { subject: '重置您的密码', body: '请使用此链接重置您的密码：', action: '重置密码' },
});

export const verifyEmailMail: MailTemplateDef<LinkProps> = linkMail('auth.verify-email', {
  en: {
    subject: 'Verify your email address',
    body: 'Verify your email address using this link:',
    action: 'Verify email',
  },
  vi: {
    subject: 'Xác minh địa chỉ email của bạn',
    body: 'Xác minh địa chỉ email của bạn bằng liên kết này:',
    action: 'Xác minh email',
  },
  zh: { subject: '验证您的电子邮件地址', body: '请使用此链接验证您的电子邮件地址：', action: '验证邮箱' },
});

export const inviteMail: MailTemplateDef<LinkProps> = linkMail('auth.invite', {
  en: {
    subject: 'You are invited',
    body: 'An account was made for you. Choose your password using this link, within 7 days:',
    action: 'Choose your password',
  },
  vi: {
    subject: 'Bạn được mời',
    body: 'Một tài khoản đã được tạo cho bạn. Hãy chọn mật khẩu bằng liên kết này, trong vòng 7 ngày:',
    action: 'Chọn mật khẩu',
  },
  zh: {
    subject: '您已受邀',
    body: '已为您创建账户。请在 7 天内使用此链接设置密码：',
    action: '设置密码',
  },
});

export const newDeviceMail: MailTemplateDef<DeviceProps> = defineMailTemplate<DeviceProps>({
  name: 'auth.new-device',
  messages: {
    en: {
      subject: 'New sign in to your account',
      body: 'Your account was signed in from a device that we have not seen before.',
      device: 'Device: {value}',
      address: 'Address: {value}',
      time: 'Time: {value}',
      unknown: 'unknown',
      advice: 'If this was you, nothing more is needed. If not, change your password and sign out the other sessions.',
    },
    vi: {
      subject: 'Đăng nhập mới vào tài khoản của bạn',
      body: 'Tài khoản của bạn vừa được đăng nhập từ một thiết bị mà chúng tôi chưa thấy trước đây.',
      device: 'Thiết bị: {value}',
      address: 'Địa chỉ: {value}',
      time: 'Thời gian: {value}',
      unknown: 'không rõ',
      advice: 'Nếu là bạn, không cần làm gì thêm. Nếu không, hãy đổi mật khẩu và đăng xuất các phiên khác.',
    },
    zh: {
      subject: '您的账户有新的登录',
      body: '您的账户在一台我们之前没有见过的设备上登录。',
      device: '设备：{value}',
      address: '地址：{value}',
      time: '时间：{value}',
      unknown: '未知',
      advice: '如果是您本人，无需其他操作。如果不是，请更改密码并退出其他会话。',
    },
  },
  subject: (t) => t('subject'),
  component: ({ t, props, locale }) =>
    h(
      MailLayout,
      { lang: locale, title: t('subject') },
      h(MailHeading, null, t('subject')),
      h(MailText, null, t('body')),
      h(MailText, null, t('device', { value: props.device })),
      h(MailText, null, t('address', { value: props.ip === '' ? t('unknown') : props.ip })),
      h(MailText, null, t('time', { value: props.at })),
      h(MailText, null, t('advice')),
    ),
});

export const mfaResetMail: MailTemplateDef<Record<string, never>> = defineMailTemplate<Record<string, never>>({
  name: 'auth.mfa-reset',
  messages: {
    en: {
      subject: 'Your second factor was removed',
      body: 'An administrator removed the second factor of your account and signed you out everywhere. Set it up again at your next sign in. If you did not ask for this, tell your administrator.',
    },
    vi: {
      subject: 'Yếu tố xác thực thứ hai của bạn đã bị gỡ',
      body: 'Quản trị viên đã gỡ yếu tố xác thực thứ hai của tài khoản và đăng xuất bạn ở mọi nơi. Hãy thiết lập lại ở lần đăng nhập tiếp theo. Nếu bạn không yêu cầu điều này, hãy báo cho quản trị viên.',
    },
    zh: {
      subject: '您的第二重验证已被移除',
      body: '管理员已移除您账户的第二重验证，并让您在所有地方退出登录。请在下次登录时重新设置。如果这不是您的请求，请告知管理员。',
    },
  },
  subject: (t) => t('subject'),
  component: ({ t, locale }) =>
    h(
      MailLayout,
      { lang: locale, title: t('subject') },
      h(MailHeading, null, t('subject')),
      h(MailText, null, t('body')),
    ),
});

/** Every template of the account mails, for `createMailTemplates`. */
export const ACCOUNT_MAILS: readonly MailTemplateDef<never>[] = [
  resetPasswordMail,
  verifyEmailMail,
  inviteMail,
  newDeviceMail,
  mfaResetMail,
];
