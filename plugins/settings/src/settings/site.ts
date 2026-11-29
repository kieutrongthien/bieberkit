/**
 * BieberKit
 *
 * @file        plugins/settings/src/settings/site.ts
 * @description The declared settings of the site: its name, language and logo.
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
import type { SettingDef } from '@bieberkit/core';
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

export const siteLogo: SettingDef<string> = defineSetting({
  key: 'settings.site.logo',
  type: 'string',
  default: '',
  label: { en: 'Logo address', vi: 'Địa chỉ logo', zh: '徽标地址' },
  description: {
    en: 'The URL of the logo of the admin and the site. The admin shows a path of this server (/logo.svg) or a data: picture; other addresses are for the site only. Empty keeps the logo of the project.',
    vi: 'Địa chỉ logo của trang quản trị và site. Trang quản trị chỉ hiện đường dẫn trên máy chủ này (/logo.svg) hoặc ảnh data:, địa chỉ khác chỉ dùng cho site. Để trống thì giữ logo của dự án.',
    zh: '管理后台和站点的徽标网址。管理后台只显示本服务器的路径(/logo.svg)或 data: 图片,其他网址仅用于站点。留空则使用项目的徽标。',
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

export const declarations: readonly SettingDef[] = [siteName, siteLocale, siteLogo, siteColor, siteAppearance];
