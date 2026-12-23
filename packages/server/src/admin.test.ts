/**
 * BieberKit
 *
 * @file        packages/server/src/admin.test.ts
 * @description Tests of where the admin is served: a path of the application, a path of another host, or the root of a host of its own, and the addresses that are refused (UI-14, ADMIN_URL).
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

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, onTestFinished } from 'vitest';
import { validateConfig } from '@bieberkit/core';
import { parseTheme, themeSection } from '@bieberkit/tokens';
import { ADMIN_POLICY, adminDirectory, adminLocation, hasAdmin, pageAt, policyFor, storageOrigin } from './admin.ts';

const APP = 'https://example.com';

describe('UI-14 where the admin is served', () => {
  it('is /admin of the application when ADMIN_URL is not set', () => {
    expect(adminLocation(APP, undefined)).toEqual({ origin: 'https://example.com', host: undefined, prefix: '/admin' });
  });

  it('is any path of the application, with or without a slash at its end', () => {
    expect(adminLocation(APP, 'https://example.com/panel')).toEqual({
      origin: 'https://example.com',
      host: undefined,
      prefix: '/panel',
    });
    expect(adminLocation(APP, 'https://example.com/back/office/').prefix).toBe('/back/office');
  });

  it('is the root of a host of its own, and then only for that host', () => {
    expect(adminLocation(APP, 'https://admin.example.com')).toEqual({
      origin: 'https://admin.example.com',
      host: 'admin.example.com',
      prefix: '',
    });
    expect(adminLocation(APP, 'https://admin.example.com/')).toMatchObject({ host: 'admin.example.com', prefix: '' });
  });

  it('is a path of a host of its own, and the port is part of the host', () => {
    expect(adminLocation('http://localhost:3000', 'http://admin.localhost:3000/ops')).toEqual({
      origin: 'http://admin.localhost:3000',
      host: 'admin.localhost:3000',
      prefix: '/ops',
    });
    // The same host name on another port is another host.
    expect(adminLocation('http://localhost:3000', 'http://localhost:3001').host).toBe('localhost:3001');
  });

  it('is the root of the application itself, when the person wants no /admin at all', () => {
    expect(adminLocation(APP, 'https://example.com/')).toEqual({ origin: APP, host: undefined, prefix: '' });
  });

  it('refuses an address that is not a place: a query, a fragment, a login, a scheme that is not http, or a path of the API', () => {
    for (const bad of [
      'https://example.com/panel?x=1',
      'https://example.com/panel#top',
      'https://user:pw@example.com/panel',
      'ftp://example.com/panel',
      'https://example.com/api',
      'https://example.com/api/admin',
      'https://example.com/health',
      'https://example.com/metrics',
    ]) {
      expect(() => adminLocation(APP, bad)).toThrow(expect.objectContaining({ code: 'BK_ADMIN_URL_INVALID' }));
    }
  });
});

describe('UI-06 the theme in the page of the admin', () => {
  const html = '<html><head><script src="./assets/a.js"></script></head><body></body></html>';

  it('UI-06 the page carries the theme as data for the adapter and as CSS variables, and the files are still those of the prefix', () => {
    const theme = parseTheme({ colors: { primary: '#0a7' }, radius: 9 });
    const page = pageAt('/panel', theme)(html);
    expect(page).toContain('<meta name="bk-admin-base" content="/panel" />');
    expect(page).toContain('<style id="bk-theme">:root {');
    expect(page).toContain('--bk-color-primary: #0a7;');
    expect(page).toContain('--bk-radius: 9px;');
    expect(page).toContain('src="/panel/assets/a.js"');
    const data = /<meta name="bk-theme" content="([^"]*)"/.exec(page)?.[1] ?? '';
    expect(
      JSON.parse(
        data.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'),
      ),
    ).toEqual(theme);
  });

  it('UI-06 nothing in the theme can close the attribute or the style: the data is escaped and the values are checked first', () => {
    const page = pageAt('', parseTheme(undefined))(html);
    expect(page.match(/<meta name="bk-theme" content="([^"]*)"/)).not.toBeNull();
    // Only the one style of the theme, which the page closes once.
    expect(page.split('</style>')).toHaveLength(2);
  });

  it('UI-06 the config accepts a theme through the section of the tokens package, and refuses a bad one with the key', () => {
    const base = {
      name: 'demo',
      author: 'A <a@example.com>',
      license: 'MIT',
      database: { dialect: 'sqlite' },
      tenancy: { mode: 'single' },
      locales: { default: 'en', supported: ['en'] },
      plugins: [],
    };
    expect(validateConfig({ ...base, theme: { radius: 4 } }, { sections: [themeSection] }).theme).toEqual({
      radius: 4,
    });
    expect(() => validateConfig({ ...base, theme: { radius: 99 } }, { sections: [themeSection] })).toThrow(/radius/);
    expect(() => validateConfig({ ...base, theme: { radius: 4 } })).toThrow(/theme/);
  });
});

const dataOf = (page: string): unknown =>
  JSON.parse(
    (/<meta name="bk-admin" content="([^"]*)"/.exec(page)?.[1] ?? '')
      .replaceAll('&quot;', '"')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&amp;', '&'),
  );

describe('UI-33 the brand and the menu of a project in the page of the admin', () => {
  const html = '<html><head><title>BieberKit admin</title></head><body></body></html>';
  const theme = parseTheme(undefined);
  it('UI-33 UI-24 the settings are in the page as data, and the name of the brand is its title', () => {
    const settings = {
      brand: { name: 'Acme', logo: 'data:image/png;base64,AAAA' },
      menu: [{ id: 'sales', label: 'Sales', items: ['shop'] }],
    };
    const page = pageAt('/admin', theme, settings)(html);
    expect(dataOf(page)).toEqual(settings);
    expect(page).toContain('<title>Acme</title>');
  });

  it('UI-33 without settings the page keeps its title, and the data is an empty object', () => {
    const page = pageAt('/admin', theme)(html);
    expect(dataOf(page)).toEqual({});
    expect(page).toContain('<title>BieberKit admin</title>');
  });

  it('UI-33 a name cannot close the title or the attribute, and a dollar sign is a letter', () => {
    const name = `</title><script>$&"x`;
    const page = pageAt('/admin', theme, { brand: { name } })(html);
    expect(page).not.toContain('<script>');
    expect(page).toContain('<title>&lt;/title&gt;&lt;script&gt;$&amp;&quot;x</title>');
    expect(dataOf(page)).toEqual({ brand: { name } });
  });
});

describe('ADR 0036 the policy of the admin and the storage that it uploads to', () => {
  const s3 = {
    STORAGE_DISK: 's3',
    S3_BUCKET: 'files',
    S3_REGION: 'eu-west-1',
    S3_ENDPOINT: undefined,
    S3_FORCE_PATH_STYLE: false,
  };

  it('ADR 0036 the local disk adds nothing, because the browser never talks to it', () => {
    expect(storageOrigin({ ...s3, STORAGE_DISK: 'local' })).toBeUndefined();
    expect(policyFor(undefined)).toBe(ADMIN_POLICY);
  });

  it('ADR 0036 the origin is the endpoint with a path style, the bucket in the host with a virtual style, and the host of AWS without an endpoint', () => {
    expect(storageOrigin({ ...s3, S3_ENDPOINT: 'http://localhost:9000/ignored/path', S3_FORCE_PATH_STYLE: true })).toBe(
      'http://localhost:9000',
    );
    expect(storageOrigin({ ...s3, S3_ENDPOINT: 'https://acct.r2.cloudflarestorage.com' })).toBe(
      'https://files.acct.r2.cloudflarestorage.com',
    );
    expect(storageOrigin(s3)).toBe('https://files.s3.eu-west-1.amazonaws.com');
    expect(storageOrigin({ ...s3, S3_BUCKET: undefined })).toBeUndefined();
    expect(storageOrigin({ ...s3, S3_ENDPOINT: 'not a url' })).toBeUndefined();
  });

  it('ADR 0068 SEC-01 the policy lets a video or a sound play from the origin of the admin, which is where the local disk serves a file', () => {
    expect(ADMIN_POLICY).toContain("media-src 'self'");
    expect(ADMIN_POLICY).not.toMatch(/media-src[^;]*(data:|blob:|\*)/);
  });

  it('ADR 0036 ADR 0068 the origin is in connect-src, img-src and media-src and in no other directive, and the rest of the policy is the same', () => {
    const policy = policyFor('https://files.example.com');
    expect(policy).toContain("connect-src 'self' https://files.example.com");
    expect(policy).toContain("img-src 'self' data: https://files.example.com");
    expect(policy).toContain("media-src 'self' https://files.example.com");
    expect(policy.match(/files\.example\.com/g)).toHaveLength(3);
    expect(policy.replaceAll(' https://files.example.com', '')).toBe(ADMIN_POLICY);
    expect(policy).toContain("script-src 'self'");
  });
});

const projectWith = (...files: readonly string[]): string => {
  const root = mkdtempSync(join(tmpdir(), 'bk-admin-at-'));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  for (const file of files) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), '<!doctype html>');
  }
  return root;
};

describe('UI-37 DEP-06 where the admin of a project is', () => {
  it('UI-37 the build of the project is apps/admin/dist', () => {
    const root = projectWith('apps/admin/dist/index.html');
    expect(adminDirectory(root)).toBe(join(root, 'apps/admin/dist'));
    expect(hasAdmin(root)).toBe(true);
  });

  it('DEP-06 the image of the server has it in public/admin, which wins', () => {
    const root = projectWith('apps/admin/dist/index.html', 'public/admin/index.html');
    expect(adminDirectory(root)).toBe(join(root, 'public/admin'));
  });

  it('UI-37 a project with apps/admin has an admin before it is built, and one without has none', () => {
    const unbuilt = projectWith('apps/admin/package.json');
    expect([adminDirectory(unbuilt), hasAdmin(unbuilt)]).toEqual([undefined, true]);
    const none = projectWith('apps/server/package.json');
    expect([adminDirectory(none), hasAdmin(none)]).toEqual([undefined, false]);
  });

  it('UI-37 the adapter installed as a package is not an admin of the project: the project builds its own', () => {
    const root = projectWith('node_modules/@bieberkit/admin-antd/dist/app/index.html');
    expect([adminDirectory(root), hasAdmin(root)]).toEqual([undefined, false]);
  });
});
