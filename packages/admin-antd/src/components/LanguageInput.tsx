/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/LanguageInput.tsx
 * @description A field for a language tag: a person picks one that is offered, with its name, or types any tag, such as pt-BR.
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

import { AutoComplete, Input } from 'antd';
import { languageName, LOCALES } from '@bieberkit/admin-core';
import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { useLanguage } from '../lib/language.tsx';

/**
 * A language tag, as a field of a form (`value` and `onChange` are what `Form.Item` gives). The offer is the languages of the admin and
 * the ones in `offer`, each with its name in the language of the person; any other tag may be typed, because content may be in any language.
 */
export function LanguageInput(props: {
  readonly value?: string;
  readonly onChange?: (value: string) => void;
  /** Called when a person picks one of the offered languages, as opposed to typing one. */
  readonly onPick?: (value: string) => void;
  /** Tags that are offered besides the languages of the admin, such as the ones that the content already has. */
  readonly offer?: readonly string[];
  readonly disabled?: boolean;
  readonly id?: string;
}): JSX.Element {
  const { locale } = useLanguage();
  // What a person has typed since the field got the focus. Until then the whole list is shown, so that changing a language is a pick.
  const [typed, setTyped] = useState('');
  const options = useMemo(() => {
    const tags = [...new Set([...LOCALES, ...(props.offer ?? [])])];
    return tags.map((tag) => ({ value: tag, label: `${tag}  ·  ${languageName(tag, locale)}` }));
  }, [props.offer, locale]);
  const name =
    props.value === undefined || props.value.trim() === '' ? undefined : languageName(props.value.trim(), locale);
  return (
    <AutoComplete
      value={props.value ?? ''}
      options={options}
      disabled={props.disabled === true}
      onChange={(next: string) => props.onChange?.(next)}
      onSearch={setTyped}
      onOpenChange={(open) => {
        if (!open) setTyped('');
      }}
      onSelect={(picked: string) => props.onPick?.(picked)}
      filterOption={(_, option) =>
        typed.trim() === '' ||
        (typeof option?.label === 'string' && option.label.toLowerCase().includes(typed.trim().toLowerCase()))
      }
    >
      {/* The name of what is typed stays beside it, so that a tag is never only letters. */}
      <Input
        id={props.id}
        maxLength={32}
        autoComplete="off"
        suffix={
          name === undefined || name === props.value?.trim() ? undefined : (
            <span className="bk-language-name">{name}</span>
          )
        }
      />
    </AutoComplete>
  );
}
