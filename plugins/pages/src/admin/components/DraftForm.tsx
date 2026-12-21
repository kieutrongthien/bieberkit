/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/components/DraftForm.tsx
 * @description Edits, previews and publishes a localized draft.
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

import {
  LanguageInput,
  Refusal,
  SaveBar,
  useAdminClient,
  useCan,
  useContentBlocks,
  useSession,
  useText,
} from '@bieberkit/admin-antd';
import { clearDraft, draftKey, isDirty, loadDraft, saveDraft } from '@bieberkit/admin-core';
import { contentFieldOptions, createContent } from '@bieberkit/content';
import type { BlockDef } from '@bieberkit/content';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Modal, Skeleton, Space, Switch } from 'antd';
import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { AUTOSAVE_DELAY_MS, autosaveOn, shouldAutosave, storeAutosave } from '../lib/autosave.ts';
import { articleCommentsKey, draftsApi, emptyDocument, languageTag, publicationsKey } from '../lib/publications.ts';
import type { Draft } from '../lib/publications.ts';
import { MediaImagePicker } from './MediaImagePicker.tsx';
import { PublicComments } from './PublicComments.tsx';

const Editor = lazy(async () => ({
  default: (await import('@bieberkit/admin-antd/content-editor')).ContentEditor,
}));

interface Fields {
  readonly title: string;
  readonly slug?: string;
  readonly excerpt?: string;
}

function readLocalDraft(key: string, blocks: readonly BlockDef[]): Draft | undefined {
  const stored = loadDraft(window.localStorage, key, Date.now());
  if (stored === undefined) return undefined;
  const { title, slug, excerpt, document } = stored;
  if (
    typeof title !== 'string' ||
    title.length > 240 ||
    (slug !== undefined && (typeof slug !== 'string' || slug.length > 120)) ||
    (excerpt !== undefined && (typeof excerpt !== 'string' || excerpt.length > 1000)) ||
    !contentFieldOptions(createContent({ blocks })).zod.safeParse(document).success
  ) {
    clearDraft(window.localStorage, key);
    return undefined;
  }
  return {
    title,
    document,
    ...(slug === undefined ? {} : { slug }),
    ...(excerpt === undefined ? {} : { excerpt }),
  };
}

function valuesOf(draft: Draft | null): Record<string, unknown> {
  return {
    title: draft?.title ?? '',
    slug: draft?.slug ?? '',
    excerpt: draft?.excerpt ?? '',
    document: draft?.document ?? emptyDocument,
  };
}

export function DraftForm(props: {
  readonly id: string;
  readonly locale: string;
  readonly initial: Draft | null;
  readonly article: boolean;
  readonly changeLocale: (locale: string) => void;
}): JSX.Element {
  const { id, locale, initial, article, changeLocale } = props;
  const text = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const user = useSession();
  const blocks = useContentBlocks();
  const canSave = useCan('pages.manage');
  const canPublish = useCan('pages.publish');
  // Only a project that has the media library, and a person who may read it, is offered its pictures.
  const readsMedia = useCan('media.read');
  const api = draftsApi(client, id, locale);
  const key = user == null || !canSave ? undefined : draftKey('pages.Publication.' + locale, id, user.id);
  const [form] = Form.useForm<Fields>();
  const typedTitle = Form.useWatch('title', form);
  const [saved, setSaved] = useState(initial);
  const [document, setDocument] = useState<unknown>(initial?.document ?? emptyDocument);
  const [valid, setValid] = useState(true);
  const [editorVersion, setEditorVersion] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [offer, setOffer] = useState(() => (key === undefined ? undefined : readLocalDraft(key, blocks)));
  const [preview, setPreview] = useState<string>();
  const [publicAddress, setPublicAddress] = useState<{ path?: string; url?: string }>();
  const [message, setMessage] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const [autosave, setAutosave] = useState(() => autosaveOn(window.localStorage));
  const [autosaving, setAutosaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date>();
  // What the person changed, counted: a save that ends after a later change must not take that change away.
  const [changes, setChanges] = useState(0);
  const changesRef = useRef(0);
  const savedChanges = useRef(0);
  const inFlight = useRef(false);

  const update = (values: Draft | null): void => {
    form.setFieldsValue({
      title: values?.title ?? '',
      slug: values?.slug ?? '',
      excerpt: values?.excerpt ?? '',
    });
    setDocument(values?.document ?? emptyDocument);
  };
  const clear = (): void => {
    if (key !== undefined) clearDraft(window.localStorage, key);
    setOffer(undefined);
  };
  const remember = (values: Record<string, unknown>): void => {
    const changed = isDirty(valuesOf(saved), values);
    setDirty(changed);
    changesRef.current += 1;
    setChanges(changesRef.current);
    setMessage(undefined);
    setPreview(undefined);
    if (key !== undefined) {
      if (changed) saveDraft(window.localStorage, key, values, Date.now());
      else clearDraft(window.localStorage, key);
    }
    setOffer(undefined);
  };
  const discard = (): void => {
    update(saved);
    setDirty(false);
    setValid(true);
    setEditorVersion((version) => version + 1);
    setMessage(undefined);
    clear();
  };

  const save = useMutation({
    mutationFn: async (fields: Fields) => {
      const slug = fields.slug?.trim();
      const excerpt = fields.excerpt?.trim();
      const result = await api.save({
        title: fields.title.trim(),
        document,
        ...(slug === undefined || slug === '' ? {} : { slug }),
        ...(excerpt === undefined || excerpt === '' ? {} : { excerpt }),
      });
      if (result === undefined) throw new Error(text('pages.saveFailed'));
      return result;
    },
    onSuccess: async (draft) => {
      setSaved(draft);
      setSavedAt(new Date());
      if (changesRef.current === savedChanges.current) {
        update(draft);
        setDirty(false);
        setPreview(undefined);
        // A save that the person did not ask for is told by the line at the switch, and not twice.
        if (!autosaving) setMessage(text('pages.saved'));
        clear();
      }
      await cache.invalidateQueries({ queryKey: publicationsKey });
    },
    onSettled: () => {
      inFlight.current = false;
      setAutosaving(false);
    },
  });
  const publish = useMutation({
    mutationFn: async () => {
      const result = await api.publish();
      if (result === undefined) throw new Error(text('pages.publishFailed'));
      return result;
    },
    onSuccess: async (result) => {
      if (saved !== null) {
        const next = { ...saved, slug: result.slug };
        setSaved(next);
        update(next);
      }
      setPublicAddress(result);
      setMessage(text('pages.published'));
      setConfirm(false);
      await cache.invalidateQueries({ queryKey: publicationsKey });
      if (article) await cache.invalidateQueries({ queryKey: articleCommentsKey(id, locale) });
    },
    onSettled: () => {
      inFlight.current = false;
    },
  });
  const openPreview = useMutation({
    mutationFn: async () => {
      const url = await api.preview();
      if (url === undefined) throw new Error(text('pages.previewFailed'));
      return url;
    },
    onSuccess: setPreview,
    onSettled: () => {
      inFlight.current = false;
    },
  });
  const run = (action: () => void): void => {
    if (inFlight.current) return;
    inFlight.current = true;
    action();
  };

  const pending = save.isPending || publish.isPending || openPreview.isPending;
  // The editor stays open to typing while a save that the person did not ask for runs.
  const locked = pending && !(autosaving && save.isPending);
  const blocked = dirty || pending || saved === null || !valid;
  const offerDraft = canSave && offer !== undefined && isDirty(valuesOf(saved), valuesOf(offer)) ? offer : undefined;
  const titled = (typedTitle ?? '').trim() !== '';
  const due = shouldAutosave({
    enabled: autosave,
    canSave,
    valid,
    dirty,
    titled,
    busy: pending || inFlight.current,
    failed: save.isError,
  });
  const submitLatest = useRef<() => void>(() => undefined);
  useEffect(() => {
    submitLatest.current = () => {
      form.validateFields().then(
        (fields) => {
          if (inFlight.current) return undefined;
          inFlight.current = true;
          savedChanges.current = changesRef.current;
          setAutosaving(true);
          save.mutate(fields);
          return undefined;
        },
        () => undefined,
      );
    };
  });
  useEffect(() => {
    if (!due) return undefined;
    const timer = window.setTimeout(() => submitLatest.current(), AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [due, changes]);
  const status = save.isPending
    ? text('pages.autosaving')
    : dirty
      ? // What is not saved, and how to save it, the bar at the bottom says: this line only says what waits for the timer.
        autosave && due
        ? text('pages.autosavePending')
        : undefined
      : savedAt === undefined
        ? undefined
        : text('pages.savedAt', { time: savedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
  const resetErrors = (): void => {
    save.reset();
    publish.reset();
    openPreview.reset();
  };

  return (
    <>
      {offerDraft === undefined ? null : (
        <Alert
          type="info"
          showIcon
          title={text('pages.localDraft')}
          action={
            <Space wrap>
              <Button
                onClick={() => {
                  update(offerDraft);
                  setEditorVersion((version) => version + 1);
                  remember(valuesOf(offerDraft));
                }}
              >
                {text('pages.restoreDraft')}
              </Button>
              <Button onClick={clear}>{text('pages.discardDraft')}</Button>
            </Space>
          }
        />
      )}
      {save.error === null ? null : <Refusal error={save.error} title={text('pages.saveFailed')} />}
      <Form<Fields>
        layout="vertical"
        form={form}
        className="bk-editor-layout"
        initialValues={initial ?? { title: '' }}
        disabled={locked || !canSave}
        onValuesChange={(_, fields: Fields) => {
          resetErrors();
          remember({ ...fields, document });
        }}
        onFinish={(fields) => {
          if (canSave && valid && dirty)
            run(() => {
              savedChanges.current = changesRef.current;
              save.mutate(fields);
            });
        }}
      >
        <div className="bk-editor-main">
          <Form.Item
            name="title"
            label={text('pages.name')}
            rules={[{ required: true, whitespace: true, message: text('pages.titleRequired') }]}
          >
            <Input
              aria-label={text('pages.name')}
              className="bk-editor-title"
              maxLength={240}
              readOnly={!canSave}
              placeholder={text('pages.titlePlaceholder')}
            />
          </Form.Item>
          <div className="bk-editor-field">
            <span className="bk-editor-field-label">{text('pages.content')}</span>
            <Suspense fallback={<Skeleton active />}>
              <Editor
                key={editorVersion}
                value={document}
                label={text('pages.content')}
                {...(readsMedia ? { imagePicker: MediaImagePicker } : {})}
                id="site-publication-content"
                disabled={locked || !canSave}
                onValidityChange={setValid}
                onChange={
                  canSave && !locked
                    ? (value) => {
                        resetErrors();
                        setDocument(value);
                        remember({ ...form.getFieldsValue(), document: value });
                      }
                    : undefined
                }
              />
            </Suspense>
          </div>
        </div>
        <aside className="bk-editor-aside">
          <EditorPanel
            title={text('pages.delivery')}
            description={
              (dirty && !(autosave && due) && !pending) || !valid
                ? text('pages.pendingSave')
                : saved === null
                  ? text('pages.saveFirst')
                  : undefined
            }
          >
            {openPreview.error === null ? null : (
              <Refusal error={openPreview.error} title={text('pages.previewFailed')} />
            )}
            {canSave ? (
              <div className="bk-editor-autosave">
                <label>
                  <Switch
                    size="small"
                    checked={autosave}
                    onChange={(on) => {
                      setAutosave(on);
                      storeAutosave(window.localStorage, on);
                    }}
                  />{' '}
                  {text('pages.autosave')}
                </label>
                <p className="bk-editor-panel-help" aria-live="polite">
                  {status}
                </p>
              </div>
            ) : null}
            <Space wrap>
              {canPublish ? (
                <Button
                  type="primary"
                  disabled={blocked}
                  onClick={() => {
                    publish.reset();
                    setConfirm(true);
                  }}
                >
                  {text('pages.publish')}
                </Button>
              ) : null}
              <Button
                disabled={blocked}
                loading={openPreview.isPending}
                onClick={() => run(() => openPreview.mutate())}
              >
                {text('pages.preview')}
              </Button>
              {preview === undefined ? null : (
                <a href={preview} target="_blank" rel="noreferrer">
                  {text('pages.openPreview')}
                </a>
              )}
            </Space>
            <div role="status">
              {message === undefined ? null : <p>{message}</p>}
              {publicAddress?.url !== undefined ? (
                <p>
                  <a href={publicAddress.url} target="_blank" rel="noreferrer">
                    {publicAddress.url}
                  </a>
                </p>
              ) : publicAddress?.path === undefined ? null : (
                <p>{publicAddress.path}</p>
              )}
            </div>
          </EditorPanel>
          <EditorPanel title={text('pages.translation')}>
            <ContentLanguage locale={locale} disabled={pending} changeLocale={changeLocale} />
          </EditorPanel>
          <EditorPanel title={text('pages.details')} description={text('pages.detailsHelp')}>
            <Form.Item
              name="slug"
              dependencies={['title']}
              label={text('pages.slug')}
              extra={text('pages.slugHelp')}
              rules={[
                {
                  validator: (_, value: unknown) => {
                    const title: unknown = form.getFieldValue('title');
                    const address = typeof value === 'string' && value.trim() !== '' ? value : title;
                    return typeof address !== 'string' || address.trim() === '' || /[\p{L}\p{N}]/u.test(address)
                      ? Promise.resolve()
                      : Promise.reject(new Error(text('pages.invalidSlug')));
                  },
                },
              ]}
            >
              <Input maxLength={120} readOnly={!canSave} />
            </Form.Item>
            <Form.Item name="excerpt" label={text('pages.excerpt')} extra={text('pages.excerptHelp')}>
              <Input.TextArea maxLength={1000} rows={3} readOnly={!canSave} />
            </Form.Item>
          </EditorPanel>
        </aside>
      </Form>
      {article && canPublish ? <PublicComments id={id} locale={locale} /> : null}
      <SaveBar
        dirty={(dirty || !valid) && canSave}
        busy={pending}
        disabled={!valid}
        onSave={() => {
          if (valid && !inFlight.current) form.submit();
        }}
        onDiscard={discard}
      />
      <Modal
        open={confirm}
        title={text('pages.confirmPublish')}
        okText={text('pages.publish')}
        cancelText={text('pages.cancel')}
        confirmLoading={publish.isPending}
        closable={!publish.isPending}
        keyboard={!publish.isPending}
        onCancel={() => {
          if (!inFlight.current) setConfirm(false);
        }}
        onOk={() => {
          if (!blocked) run(() => publish.mutate());
        }}
      >
        {publish.error === null ? null : <Refusal error={publish.error} title={text('pages.publishFailed')} />}
        <p>{text('pages.publishTarget', { title: saved?.title ?? text('pages.untitled'), locale })}</p>
      </Modal>
    </>
  );
}

/** A panel of the side column of the editor: a heading, and what belongs under it. */
function EditorPanel(props: {
  readonly title: string;
  readonly description?: ReactNode;
  readonly children: ReactNode;
}): JSX.Element {
  const id = useId();
  return (
    <section className="bk-editor-panel" aria-labelledby={id}>
      <h2 id={id}>{props.title}</h2>
      {props.description === undefined ? null : <p className="bk-editor-panel-help">{props.description}</p>}
      {props.children}
    </section>
  );
}

function ContentLanguage(props: {
  readonly locale: string;
  readonly disabled: boolean;
  readonly changeLocale: (locale: string) => void;
}): JSX.Element {
  const t = useText();
  const id = useId();
  const [value, setValue] = useState(props.locale);
  // The language changed from outside, for example by the address of the page: the field follows it.
  useEffect(() => setValue(props.locale), [props.locale]);
  const tag = languageTag(value);
  const change = (next: string): void => {
    const picked = languageTag(next);
    if (picked !== undefined && picked !== props.locale) props.changeLocale(picked);
  };
  return (
    <div
      className="bk-editor-language"
      onKeyDown={(event) => {
        // Enter in the field changes the language, and does not save the document that the form around it holds.
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          change(value);
        }
      }}
    >
      <label htmlFor={id}>{t('pages.language')}</label>
      <Space.Compact block>
        <LanguageInput id={id} value={value} onChange={setValue} disabled={props.disabled} onPick={change} />
        <Button disabled={props.disabled || tag === undefined} onClick={() => change(value)}>
          {t('pages.changeLanguage')}
        </Button>
      </Space.Compact>
      {tag === undefined ? (
        <p role="alert" className="bk-editor-field-error">
          {t('pages.invalidLanguage')}
        </p>
      ) : (
        <p className="bk-editor-panel-help">{t('pages.languageHelp')}</p>
      )}
    </div>
  );
}
