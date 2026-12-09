/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/site-consent.ts
 * @description Generates public controls for consent and optional scripts.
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

import type { ProjectFile } from './render.ts';

export function siteConsentFiles(
  file: (path: string, description: string, source: string) => ProjectFile,
  clientModule: string,
): readonly ProjectFile[] {
  return [
    file(
      'src/optional-scripts.ts',
      'Names the optional scripts that load after the visitor consents.',
      `type Purpose = 'analytics' | 'marketing';

// Use HTTPS sources or URLs on this site. The source also needs to be allowed by the site's Content Security Policy.
export const optionalScripts: Readonly<Record<Purpose, readonly string[]>> = { analytics: [], marketing: [] };
export const consentEnabled = optionalScripts.analytics.length > 0 || optionalScripts.marketing.length > 0;
`,
    ),
    file(
      'src/consent.tsx',
      'Renders visitor preferences and gates optional scripts by the persisted choices.',
      `import { useEffect, useRef, useState } from 'react';
import { createClient } from '${clientModule}';
import { optionalScripts } from './optional-scripts.ts';

type Purpose = 'analytics' | 'marketing';
type Choices = Readonly<Record<Purpose, boolean>>;
type Consent = Choices & { readonly answered: boolean };
const denied: Choices = { analytics: false, marketing: false };
const purposes = ['analytics', 'marketing'] as const;
const inserted = new Set<string>();

const copy = {
  en: {
    title: 'Privacy choices', description: 'Choose whether to allow optional scripts.',
    analytics: 'Analytics', marketing: 'Marketing', accept: 'Allow all', reject: 'Reject optional scripts',
    save: 'Save choices', close: 'Close', failed: 'Privacy choices could not be saved. Please try again.',
  },
  vi: {
    title: 'Tùy chọn quyền riêng tư', description: 'Chọn các loại mã theo dõi mà bạn cho phép.',
    analytics: 'Phân tích', marketing: 'Tiếp thị', accept: 'Cho phép tất cả', reject: 'Từ chối mã theo dõi',
    save: 'Lưu lựa chọn', close: 'Đóng', failed: 'Chưa lưu được lựa chọn. Vui lòng thử lại.',
  },
  zh: {
    title: '隐私选项', description: '选择是否允许可选脚本。',
    analytics: '数据分析', marketing: '营销', accept: '全部允许', reject: '拒绝可选脚本',
    save: '保存选项', close: '关闭', failed: '无法保存隐私选项，请重试。',
  },
};

function readConsent(response: unknown): Consent | undefined {
  if (typeof response !== 'object' || response === null || !('data' in response)) return undefined;
  const data = response.data;
  if (typeof data !== 'object' || data === null ||
      !('answered' in data) || typeof data.answered !== 'boolean' ||
      !('analytics' in data) || typeof data.analytics !== 'boolean' ||
      !('marketing' in data) || typeof data.marketing !== 'boolean') return undefined;
  return { answered: data.answered, analytics: data.analytics, marketing: data.marketing };
}

function sourceOf(value: string): string | undefined {
  const url = URL.parse(value, location.origin);
  if (url === null || url.username !== '' || url.password !== '') return undefined;
  if (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === location.origin)) return url.href;
}

function loadScripts(consent: Consent): void {
  if (!consent.answered) return;
  const sources = new Map<string, Purpose[]>();
  for (const purpose of purposes) {
    for (const value of optionalScripts[purpose]) {
      const source = sourceOf(value);
      if (source !== undefined) sources.set(source, [...(sources.get(source) ?? []), purpose]);
    }
  }
  for (const [source, requested] of sources) {
    if (inserted.has(source) || !requested.every((purpose) => consent[purpose])) continue;
    inserted.add(source);
    const script = document.createElement('script');
    script.src = source;
    script.async = true;
    document.head.append(script);
  }
}

const client = () => createClient({ baseUrl: '', credentials: 'same-origin' });

export function ConsentBanner({ locale }: { readonly locale: string }) {
  const language = locale.split('-')[0]?.toLowerCase();
  const words = language === 'vi' || language === 'zh' ? copy[language] : copy.en;
  const [state, setState] = useState<Consent>();
  const [choices, setChoices] = useState<Choices>(denied);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const sending = useRef(false);
  const moveFocus = useRef(false);
  const preferences = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (moveFocus.current) {
      (open ? heading : preferences).current?.focus();
      moveFocus.current = false;
    }
  }, [open]);

  function changePanel(next: boolean): void {
    moveFocus.current = true;
    setOpen(next);
  }

  useEffect(() => {
    let active = true;
    async function restore(): Promise<void> {
      const api = client();
      try {
        if ('getPrivacyConsent' in api && typeof api.getPrivacyConsent === 'function') {
          const restored = readConsent(await api.getPrivacyConsent());
          if (!active) return;
          if (restored !== undefined) {
            setState(restored);
            setChoices(restored);
            setOpen(!restored.answered);
            loadScripts(restored);
            setReady(true);
            return;
          }
        }
      } catch {
        // A failed read leaves both purposes denied.
      }
      if (active) {
        setOpen(true);
        setReady(true);
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  async function save(next: Choices): Promise<void> {
    if (sending.current) return;
    sending.current = true;
    setPending(true);
    setFailed(false);
    const api = client();
    try {
      if ('postPrivacyConsent' in api && typeof api.postPrivacyConsent === 'function') {
        const saved = readConsent(await api.postPrivacyConsent({
          body: { analytics: next.analytics, marketing: next.marketing,
            source: state?.answered === true ? 'preferences' : 'banner' },
        }));
        if (saved !== undefined && saved.answered) {
          if (purposes.some((purpose) => state?.[purpose] === true && !saved[purpose])) {
            window.location.reload();
            return;
          }
          setState(saved);
          setChoices(saved);
          changePanel(false);
          loadScripts(saved);
          return;
        }
      }
      setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <aside className="bk-site-consent" data-open={open} aria-label={words.title}>
      {!open && <button type="button" ref={preferences} disabled={!ready} onClick={() => changePanel(true)}>{words.title}</button>}
      {open && (
        <div>
          <h2 ref={heading} tabIndex={-1}>{words.title}</h2>
          <fieldset>
            <legend>{words.description}</legend>
            {purposes.filter((purpose) => optionalScripts[purpose].length > 0).map((purpose) => (
              <label key={purpose}>
                <input type="checkbox" checked={choices[purpose]} disabled={pending}
                  onChange={(event) => setChoices({ ...choices, [purpose]: event.target.checked })} />
                {words[purpose]}
              </label>
            ))}
          </fieldset>
          <div className="bk-site-consent-actions">
            <button type="button" disabled={pending} onClick={() => void save({
              analytics: optionalScripts.analytics.length > 0,
              marketing: optionalScripts.marketing.length > 0,
            })}>{words.accept}</button>
            <button type="button" disabled={pending} onClick={() => void save(denied)}>{words.reject}</button>
            <button type="button" disabled={pending} onClick={() => void save(choices)}>{words.save}</button>
            {state?.answered === true && <button type="button" disabled={pending} onClick={() => {
              setChoices(state);
              changePanel(false);
            }}>{words.close}</button>}
          </div>
          {failed && <p role="alert">{words.failed}</p>}
        </div>
      )}
    </aside>
  );
}
`,
    ),
  ];
}
