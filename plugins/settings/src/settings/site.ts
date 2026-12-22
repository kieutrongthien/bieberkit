/**
 * BieberKit
 *
 * @file        plugins/settings/src/settings/site.ts
 * @description The declared settings for site appearance, error messages and maintenance.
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

import { defineSetting } from '@bieberkit/core';
import type { LocalizedText, SettingDef } from '@bieberkit/core';
import { contrastRatio } from '@bieberkit/tokens';

export const siteName: SettingDef<string> = defineSetting({
  key: 'settings.site.name',
  type: 'string',
  default: 'BieberKit',
  label: { en: 'Site name', vi: 'Tên trang', zh: '站点名称' },
  group: 'appearance',
  public: true,
});

export const siteLocale: SettingDef<'en' | 'vi' | 'zh'> = defineSetting({
  key: 'settings.site.locale',
  type: 'enum',
  values: ['en', 'vi', 'zh'],
  default: 'en',
  label: { en: 'Default language', vi: 'Ngôn ngữ mặc định', zh: '默认语言' },
  group: 'appearance',
  public: true,
});

/** What a picture setting may hold: the setting is stored as text of at most 65,535 characters, so a data: picture is kept smaller. */
export const PICTURE_MAX = 60_000;
const PICTURE_PATH = /^\/(?![/\\])[^\s\\]*$/;
const PICTURE_URL = /^https:\/\/[^\s]+$/;
const PICTURE_DATA = /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/]+={0,2}$/;

function picture(value: unknown): string {
  if (value === '') return '';
  if (typeof value !== 'string' || value.length > PICTURE_MAX) {
    throw new Error(`use a path, an https address or a data: picture of at most ${PICTURE_MAX} characters`);
  }
  if (!PICTURE_PATH.test(value) && !PICTURE_URL.test(value) && !PICTURE_DATA.test(value)) {
    throw new Error(
      'use a path of this server (/logo.svg), an https address, or a PNG, JPEG, WebP or SVG data: picture',
    );
  }
  return value;
}

export const siteLogo: SettingDef<string> = defineSetting<string>({
  key: 'settings.site.logo',
  type: 'json',
  default: '',
  parser: { parse: picture },
  label: { en: 'Logo', vi: 'Logo', zh: '徽标' },
  description: {
    en: 'Upload a picture, or give its address. The admin shows a picture that you upload or a path of this server (/logo.svg); other addresses are for the site only. Empty keeps the logo of the project.',
    vi: 'Tải ảnh lên hoặc nhập địa chỉ. Trang quản trị chỉ hiện ảnh tải lên hoặc đường dẫn trên máy chủ này (/logo.svg), địa chỉ khác chỉ dùng cho site. Để trống thì giữ logo của dự án.',
    zh: '上传图片或填写地址。管理后台只显示上传的图片或本服务器的路径(/logo.svg),其他网址仅用于站点。留空则使用项目的徽标。',
  },
  group: 'appearance',
  public: true,
});

export const siteLogoDark: SettingDef<string> = defineSetting<string>({
  key: 'settings.site.logo-dark',
  type: 'json',
  default: '',
  parser: { parse: picture },
  label: { en: 'Logo for dark mode', vi: 'Logo cho nền tối', zh: '深色模式徽标' },
  description: {
    en: 'Shown instead of the logo while the dark appearance is on. Empty uses the logo.',
    vi: 'Hiện thay logo khi bật giao diện tối. Để trống thì dùng logo thường.',
    zh: '深色外观下代替徽标显示。留空则使用普通徽标。',
  },
  group: 'appearance',
  public: true,
});

export const siteFavicon: SettingDef<string> = defineSetting<string>({
  key: 'settings.site.favicon',
  type: 'json',
  default: '',
  parser: { parse: picture },
  label: { en: 'Favicon', vi: 'Favicon (biểu tượng tab trình duyệt)', zh: '网站图标' },
  description: {
    en: 'The small icon in the tab of the browser. A square PNG or SVG works best. Empty keeps the icon of the project.',
    vi: 'Biểu tượng nhỏ trên tab trình duyệt. Nên dùng ảnh vuông PNG hoặc SVG. Để trống thì giữ biểu tượng của dự án.',
    zh: '浏览器标签页上的小图标,建议使用方形 PNG 或 SVG。留空则使用项目的图标。',
  },
  group: 'appearance',
  public: true,
});

const COLOR = /^#[0-9a-f]{6}$/i;

/** A colour that the white text of a button reads on at level AA (UI-07), or the empty text. */
function mainColor(value: unknown): string {
  if (value === '') return '';
  if (typeof value !== 'string' || !COLOR.test(value)) throw new Error('write it as #rrggbb, such as #4f46e5');
  if (contrastRatio('#ffffff', value) < 4.5) {
    throw new Error('it is too light for the white text of a button: choose a darker colour');
  }
  return value.toLowerCase();
}

export const siteColor: SettingDef<string> = defineSetting<string>({
  key: 'settings.site.color',
  type: 'json',
  default: '',
  parser: { parse: mainColor },
  label: { en: 'Main colour', vi: 'Màu chủ đạo', zh: '主色' },
  description: {
    en: 'Buttons and links. It must be dark enough for white text. Empty keeps the colour of the project.',
    vi: 'Màu của nút và liên kết, phải đủ đậm để chữ trắng đọc được. Để trống thì giữ màu của dự án.',
    zh: '按钮和链接的颜色,需足够深以便显示白色文字。留空则使用项目的颜色。',
  },
  group: 'appearance',
  public: true,
});

export const siteAppearance: SettingDef<'project' | 'light' | 'dark' | 'system'> = defineSetting({
  key: 'settings.site.appearance',
  type: 'enum',
  values: ['project', 'light', 'dark', 'system'],
  default: 'project',
  label: { en: 'Light or dark', vi: 'Giao diện sáng hay tối', zh: '浅色或深色' },
  description: {
    en: 'For a person who has not chosen their own.',
    vi: 'Dành cho người chưa tự chọn.',
    zh: '适用于尚未自行选择的用户。',
  },
  group: 'appearance',
  public: true,
});

export const siteMaintenance: SettingDef<boolean> = defineSetting({
  key: 'settings.site.maintenance',
  type: 'boolean',
  default: false,
  label: { en: 'Public site maintenance', vi: 'Bảo trì trang công khai', zh: '公开站点维护' },
  group: 'general',
});

export const siteRetryAfter: SettingDef<number> = defineSetting({
  key: 'settings.site.retry-after',
  type: 'number',
  default: 300,
  min: 1,
  max: 86_400,
  label: {
    en: 'Maintenance retry delay (seconds)',
    vi: 'Thời gian chờ khi bảo trì (giây)',
    zh: '维护重试等待时间（秒）',
  },
  group: 'general',
});

type SiteMessages = Readonly<Record<string, string>>;

const LANGUAGE_TAG = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

function localizedMessages(input: unknown): SiteMessages {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new Error('use an object with a language tag for each message');
  }
  const entries: [string, string][] = [];
  for (const locale of Object.keys(input)) {
    const message: unknown = Reflect.get(input, locale);
    if (!LANGUAGE_TAG.test(locale) || typeof message !== 'string' || message.trim() === '') {
      throw new Error('each entry must use a language tag and non-empty text');
    }
    entries.push([locale, message]);
  }
  return Object.fromEntries(entries);
}

function siteMessages(key: string, label: LocalizedText): SettingDef<SiteMessages> {
  return defineSetting<SiteMessages>({
    key: `settings.site.${key}`,
    type: 'json',
    default: {},
    parser: { parse: localizedMessages },
    label,
    description: {
      en: 'Plain text by language tag, for example {"en":"Try again later"}. An empty object uses the built-in messages.',
      vi: 'Văn bản theo mã ngôn ngữ, ví dụ {"vi":"Hãy thử lại sau"}. Đối tượng rỗng dùng thông báo mặc định.',
      zh: '按语言标签填写纯文本，例如 {"zh":"请稍后再试"}。空对象使用内置消息。',
    },
    group: 'general',
  });
}

const TAGLINE_MAX = 120;

function localizedTagline(input: unknown): SiteMessages {
  const found = localizedMessages(input);
  for (const text of Object.values(found)) {
    if (text.length > TAGLINE_MAX) throw new Error(`each tagline is at most ${TAGLINE_MAX} characters`);
  }
  return Object.fromEntries(Object.entries(found).map(([locale, text]) => [locale, text.trim()]));
}

export const siteTagline: SettingDef<SiteMessages> = defineSetting<SiteMessages>({
  key: 'settings.site.tagline',
  type: 'json',
  default: {},
  parser: { parse: localizedTagline },
  label: { en: 'Tagline', vi: 'Câu slogan', zh: '标语' },
  description: {
    en: 'The sentence under the logo on the sign in screen, by language, of at most 120 characters. A language without one uses the sentence of the project.',
    vi: 'Câu dưới logo ở màn hình đăng nhập, theo từng ngôn ngữ, tối đa 120 ký tự. Ngôn ngữ chưa nhập sẽ dùng câu của dự án.',
    zh: '登录页面徽标下方的句子,按语言填写,最多 120 个字符。未填写的语言使用项目的句子。',
  },
  group: 'appearance',
  public: true,
});

export const siteNotFound: SettingDef<SiteMessages> = siteMessages('not-found', {
  en: 'Page not found message',
  vi: 'Thông báo không tìm thấy trang',
  zh: '页面未找到提示',
});

export const siteServerError: SettingDef<SiteMessages> = siteMessages('server-error', {
  en: 'Server error message',
  vi: 'Thông báo lỗi máy chủ',
  zh: '服务器错误提示',
});

export const siteMaintenanceMessage: SettingDef<SiteMessages> = siteMessages('maintenance-message', {
  en: 'Maintenance page message',
  vi: 'Thông báo bảo trì',
  zh: '维护页面提示',
});

export const declarations: readonly SettingDef[] = [
  siteName,
  siteLocale,
  siteLogo,
  siteLogoDark,
  siteFavicon,
  siteTagline,
  siteColor,
  siteAppearance,
  siteMaintenance,
  siteRetryAfter,
  siteNotFound,
  siteServerError,
  siteMaintenanceMessage,
];
