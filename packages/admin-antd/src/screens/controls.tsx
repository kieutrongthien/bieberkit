/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/controls.tsx
 * @description The controls that draw a field from its widget, shared by the form, the input of a move and the bulk change of a list (UI-03, UI-11).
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

import { problemOf } from '@bieberkit/admin-core';
import type { FieldProps } from '../slots/slot-props.ts';
import { Slot, useAllowed, useRegistry } from '../slots/slots.tsx';
import type { ContentEditorProps } from './ContentEditor.tsx';
import { RelationSelect } from './RelationSelect.tsx';
import type { MetaField, MessageKey } from '@bieberkit/admin-core';
import type { Rule } from 'antd/es/form';
import { Input, InputNumber, Select, Switch, Typography } from 'antd';
import type { ChangeEvent, JSX } from 'react';
import { useT } from '../lib/language.tsx';
import { useEntityWords } from '../lib/useEntityWords.ts';

const two = (part: number): string => String(part).padStart(2, '0');

/** An instant as a `datetime-local` input wants it: `YYYY-MM-DDTHH:mm` in the zone of the person. What is not an instant stays. */
function localTime(instant: string): string {
  const at = new Date(instant);
  if (Number.isNaN(at.getTime())) return instant;
  const day = `${String(at.getFullYear()).padStart(4, '0')}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
  return `${day}T${two(at.getHours())}:${two(at.getMinutes())}`;
}

/** The value of a field as its control holds it. */
export function toControl(field: MetaField, value: unknown): unknown {
  if (field.widget === 'datetime' && typeof value === 'string') return localTime(value);
  if (field.widget === 'date' && typeof value === 'string') return value.slice(0, 10);
  // The control of money holds the amount as text, and the currency is of the field (DATA-22).
  if (field.widget === 'money' && typeof value === 'object' && value !== null) return Reflect.get(value, 'amount');
  return value;
}

/**
 * The value that the API takes: an instant in ISO form, and money as its amount and currency. `before` is the value of the API that the control started from. A control holds
 * less than it: no seconds, and one text for the two instants of an hour that the end of summer time repeats. So a control that was not
 * changed gives `before` back, and a save of another field does not move the instant.
 */
export function fromControl(field: MetaField, value: unknown, before?: unknown): unknown {
  if (field.widget === 'money' && (value === '' || value === null || value === undefined)) return null;
  if (typeof value !== 'string' || value === '') return value;
  if (field.widget !== 'datetime' && field.widget !== 'money') return value;
  if (toControl(field, before) === value) return before;
  if (field.widget === 'datetime') return new Date(value).toISOString();
  return { amount: value, ...(field.currency === undefined ? {} : { currency: field.currency }) };
}

/**
 * Where the form shows the problems of the API. A problem names a field (`body.title`) or a part of the value of one
 * (`body.customFields.region`): the second is shown on the field that holds the part, with the part in front of the message, because
 * no item of the form is named after a part and a problem that is set on a name nobody draws is not seen by anybody.
 */
export function problemFields(
  problems: readonly { readonly path: string; readonly message: string }[],
  keys: readonly string[],
): { readonly name: string; readonly errors: string[] }[] {
  const shown = new Map<string, string[]>();
  for (const problem of problems) {
    const path = problem.path.replace(/^body\./, '');
    const top = path.split('.')[0] ?? path;
    const [name, message] =
      keys.includes(path) || !keys.includes(top)
        ? [path, problem.message]
        : [top, `${path.slice(top.length + 1)}: ${problem.message}`];
    shown.set(name, [...(shown.get(name) ?? []), message]);
  }
  return [...shown].map(([name, errors]) => ({ name, errors }));
}

/** What the API said about the lines of a record. */
export interface RefusedLine {
  readonly collection: string;
  /** The place of the line in the collection, and `-1` for what was said about the collection as a whole. */
  readonly index: number;
  readonly field: string | undefined;
  readonly message: string;
}

/** The problems that are about the lines of a record (`body.notes.3.text`), which no item of the form is named after (UI-11). */
export function lineProblemsOf(
  problems: readonly { readonly path: string; readonly message: string }[],
  collections: readonly string[],
): RefusedLine[] {
  return problems.flatMap(({ path, message }) => {
    const [collection = '', at, field, ...rest] = path.replace(/^body\./, '').split('.');
    if (!collections.includes(collection)) return [];
    const index = at === undefined || !/^\d+$/.test(at) ? -1 : Number(at);
    return [{ collection, index, field, message: rest.length === 0 ? message : `${rest.join('.')}: ${message}` }];
  });
}

/** The id of the control of one field of one line. */
export const lineControlId = (collection: string, index: number, field: string): string =>
  `${collection}-${String(index)}-${field}`;

/** What `Form.Item` hands to its child: the id for the label, and the value with the function that changes it. */
export interface ControlProps {
  readonly field: MetaField;
  readonly id?: string;
  readonly value?: unknown;
  readonly checked?: boolean;
  readonly onChange?: (value: unknown) => void;
  /** The name that a screen reader gives the control when no label points at it, as in a table. */
  readonly label?: string;
  /** The entity whose form draws the control, such as `sales.Invoice`: a control that reads what belongs to the entity needs it. */
  readonly entity?: string;
}

function HeldFile(props: {
  readonly id?: string;
  readonly 'aria-label'?: string;
  readonly value: string | undefined;
}): JSX.Element {
  const t = useT();
  return (
    <div>
      <Input {...props} readOnly />
      <Typography.Text type="secondary">{t('field.noControl')}</Typography.Text>
    </div>
  );
}

const loadContentEditor = async () => ({ default: (await import('./ContentEditor.tsx')).ContentEditor });

export function Control(props: ControlProps): JSX.Element {
  const { field, id, onChange } = props;
  const words = useEntityWords();
  const t = useT();
  const identity = {
    ...(id === undefined ? {} : { id }),
    ...(props.label === undefined ? {} : { 'aria-label': props.label }),
  };
  const text = typeof props.value === 'string' ? props.value : undefined;
  // A contribution may give names only, and then the generic control draws the field.
  const custom = useAllowed(useRegistry().fields)
    .flatMap(({ load, ...rest }) => (load === undefined ? [] : [{ ...rest, load }]))
    .find((candidate) => candidate.widget === field.widget);
  const typed = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => onChange?.(event.target.value);
  // The control that a plugin gives draws every field whose widget has its name, in place of the generic one (UI-35).
  if (custom !== undefined)
    return (
      <Slot
        name={`${custom.plugin}/${custom.id}`}
        load={custom.load}
        given={
          {
            field,
            id,
            value: props.value,
            checked: props.checked,
            onChange,
            label: props.label,
            entity: props.entity,
          } satisfies FieldProps
        }
      />
    );
  switch (field.widget) {
    case 'content':
      return (
        <Slot
          name="content"
          load={loadContentEditor}
          fallback={<span role="status">{t('gate.loading')}</span>}
          given={{ id, value: props.value, label: props.label, onChange } satisfies ContentEditorProps}
        />
      );
    case 'textarea':
      return <Input.TextArea {...identity} rows={4} value={text} onChange={typed} />;
    case 'number':
      return (
        <InputNumber
          {...identity}
          style={{ width: '100%' }}
          value={typeof props.value === 'number' ? props.value : null}
          onChange={(value) => onChange?.(value)}
        />
      );
    // The amount stays text from the API to the API: a number of JavaScript would lose digits of a large one.
    case 'money':
      return (
        <InputNumber<string>
          {...identity}
          stringMode
          controls={false}
          style={{ width: '100%' }}
          suffix={field.currency}
          value={text ?? null}
          onChange={(value) => onChange?.(value)}
        />
      );
    case 'switch':
      return <Switch {...identity} checked={props.checked === true} onChange={(checked) => onChange?.(checked)} />;
    case 'select':
      return (
        <Select
          {...identity}
          value={text}
          allowClear={!field.required}
          options={(field.values ?? []).map((value) => ({ value, label: words.choice(value) }))}
          onChange={(value) => onChange?.(value)}
        />
      );
    // A plugin gives the control of a file. Without one the value that is held is shown, and a save leaves it as it is.
    case 'file':
    case 'image':
      return <HeldFile {...identity} value={text} />;
    case 'relation':
      return (
        <RelationSelect
          field={field}
          id={id}
          value={props.value}
          onChange={onChange}
          {...(props.label === undefined ? {} : { label: props.label })}
        />
      );
    case 'date':
      return <Input {...identity} type="date" value={text} onChange={typed} />;
    case 'datetime':
      return <Input {...identity} type="datetime-local" value={text} onChange={typed} />;
    default:
      return <Input {...identity} type={field.widget === 'email' ? 'email' : 'text'} value={text} onChange={typed} />;
  }
}

/**
 * The rules of a form item: what the schema of the field says (UI-03). `fromControl` turns the value of the control into what the API
 * takes, so the check sees what the server will see.
 */
export function rulesOf(
  field: MetaField,
  t: (key: MessageKey, values?: Readonly<Record<string, string | number>>) => string,
): Rule[] {
  return [
    {
      validator: async (_rule, value: unknown) => {
        const problem = problemOf(field, fromControl(field, value));
        if (problem !== undefined) throw new Error(t(`problem.${problem.code}`, problem.values));
      },
    },
  ];
}
