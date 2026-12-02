/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/ContentEditor.tsx
 * @description Edits versioned content blocks and previews them with the shared renderer.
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

import { createContent, ContentError } from '@bieberkit/content';
import type { Block, Content, ContentDocument, ImageRef } from '@bieberkit/content';
import { renderContent } from '@bieberkit/content/react';
import type { ReactRenderOptions } from '@bieberkit/content/react';
import type { Editor, JSONContent } from '@tiptap/core';
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import { Alert, Button, Input, Modal, Select, Space } from 'antd';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { useT } from '../lib/language.tsx';
import { AdminContentBlocks } from '../lib/content-blocks.ts';
import { fromEditor, toEditor } from './content-document.ts';
import { contentBlock, contentExtensions, insertContentTable } from './content-extensions.ts';

const standardContent = createContent();
const emptyDocument: ContentDocument = { version: 1, blocks: [] };

export interface ContentEditorProps {
  readonly value?: unknown;
  readonly id?: string | undefined;
  readonly label?: string | undefined;
  readonly onChange?: ((value: ContentDocument) => void) | undefined;
  readonly content?: Content;
  readonly renderOptions?: ReactRenderOptions;
}

function documentOf(value: unknown, content: Content): ContentDocument {
  return value == null ? emptyDocument : content.parse(value);
}

function editorDocument(document: ContentDocument): JSONContent {
  return document.blocks.length === 0 ? { type: 'doc', content: [{ type: 'paragraph' }] } : toEditor(document);
}

function parseAtom(value: unknown, content: Content): Block | undefined {
  try {
    return content.parse({ version: 1, blocks: [value] }).blocks[0];
  } catch (error) {
    if (error instanceof ContentError) return undefined;
    throw error;
  }
}

const levels = [2, 3, 4, 5, 6] as const;
const atomTypes = ['image', 'gallery', 'video', 'cta'] as const;
type AtomType = (typeof atomTypes)[number];
type AtomicDraft = Extract<Block, { readonly type: AtomType }>;
type Dialog = { readonly kind: 'link' } | { readonly kind: AtomType; readonly position?: number };

function isEditableAtom(block: Block): block is AtomicDraft {
  return atomTypes.some((type) => type === block.type);
}

const atomTemplates = {
  image: { type: 'image', image: { src: '', alt: '' } },
  gallery: { type: 'gallery', images: [{ src: '', alt: '' }] },
  video: { type: 'video', url: '', title: '' },
  cta: { type: 'cta', href: '', label: '' },
} satisfies Record<AtomType, AtomicDraft>;

function TextInput({
  label,
  value,
  change,
}: {
  readonly label: string;
  readonly value: string | undefined;
  readonly change: (next: string) => void;
}): JSX.Element {
  return (
    <label>
      {label}
      <Input value={value ?? ''} onChange={(event) => change(event.target.value)} />
    </label>
  );
}

function ImageInputs({
  image,
  change,
}: {
  readonly image: ImageRef;
  readonly change: (next: ImageRef) => void;
}): JSX.Element {
  const t = useT();
  return (
    <Space orientation="vertical" style={{ width: '100%' }}>
      <TextInput label={t('content.alt')} value={image.alt} change={(alt) => change({ ...image, alt })} />
      {'src' in image ? (
        <TextInput label={t('content.imageUrl')} value={image.src} change={(src) => change({ ...image, src })} />
      ) : (
        <TextInput label={t('content.mediaId')} value={image.media} change={(media) => change({ ...image, media })} />
      )}
      <Button
        htmlType="button"
        type="link"
        onClick={() => change('src' in image ? { alt: image.alt, media: '' } : { alt: image.alt, src: '' })}
      >
        {t('src' in image ? 'content.mediaId' : 'content.imageUrl')}
      </Button>
    </Space>
  );
}

function AtomFields({
  block,
  change,
}: {
  readonly block: AtomicDraft;
  readonly change: (next: AtomicDraft) => void;
}): JSX.Element {
  const t = useT();
  switch (block.type) {
    case 'image':
      return (
        <Space orientation="vertical" style={{ width: '100%' }}>
          <ImageInputs image={block.image} change={(image) => change({ ...block, image })} />
          <TextInput
            label={t('content.caption')}
            value={block.caption}
            change={(caption) => change({ ...block, caption })}
          />
        </Space>
      );
    case 'gallery':
      return (
        <Space orientation="vertical" style={{ width: '100%' }}>
          {block.images.map((image, index) => (
            <fieldset key={index}>
              <legend>
                {t('content.image')} {index + 1}
              </legend>
              <ImageInputs
                image={image}
                change={(next) =>
                  change({ ...block, images: block.images.map((held, i) => (i === index ? next : held)) })
                }
              />
              <Button
                htmlType="button"
                disabled={block.images.length <= 1}
                onClick={() =>
                  change({
                    ...block,
                    images: block.images.filter((_, i) => i !== index),
                  })
                }
              >
                {t('lines.remove')}
              </Button>
            </fieldset>
          ))}
          <Button
            htmlType="button"
            disabled={block.images.length >= 50}
            onClick={() =>
              change({
                ...block,
                images: [...block.images, { src: '', alt: '' }],
              })
            }
          >
            {t('content.addImage')}
          </Button>
        </Space>
      );
    case 'video':
      return (
        <Space orientation="vertical" style={{ width: '100%' }}>
          <TextInput label={t('content.link')} value={block.url} change={(url) => change({ ...block, url })} />
          <TextInput label={t('content.title')} value={block.title} change={(title) => change({ ...block, title })} />
        </Space>
      );
    default:
      return (
        <Space orientation="vertical" style={{ width: '100%' }}>
          <TextInput
            label={t('content.ctaLabel')}
            value={block.label}
            change={(label) => change({ ...block, label })}
          />
          <TextInput label={t('content.link')} value={block.href} change={(href) => change({ ...block, href })} />
          <TextInput label={t('content.ctaText')} value={block.text} change={(text) => change({ ...block, text })} />
        </Space>
      );
  }
}

function AtomView({
  block,
  content,
  renderOptions,
  edit,
}: {
  readonly block: Block;
  readonly content: Content;
  readonly renderOptions: ReactRenderOptions | undefined;
  readonly edit: (() => void) | undefined;
}): JSX.Element {
  const t = useT();
  return (
    <NodeViewWrapper contentEditable={false}>
      {renderContent(content, { version: 1, blocks: [block] }, renderOptions)}
      {edit !== undefined && (
        <Button htmlType="button" size="small" onClick={edit}>
          {t('verb.update')}
        </Button>
      )}
    </NodeViewWrapper>
  );
}

/** Controlled admin field. Editor transactions remain local until they produce a valid content document. */
export function ContentEditor({
  value,
  id,
  label,
  onChange,
  content: suppliedContent,
  renderOptions,
}: ContentEditorProps): JSX.Element {
  const t = useT();
  const blocks = useContext(AdminContentBlocks);
  const content = useMemo(
    () => suppliedContent ?? (blocks.length === 0 ? standardContent : createContent({ blocks })),
    [suppliedContent, blocks],
  );
  const [preview, setPreview] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [dialog, setDialog] = useState<Dialog>();
  const [linkDraft, setLinkDraft] = useState('');
  const [atomDraft, setAtomDraft] = useState<AtomicDraft>();
  const [dialogInvalid, setDialogInvalid] = useState(false);
  const emitted = useRef<unknown>(value);
  const [document, setDocument] = useState<ContentDocument>(() => {
    try {
      return documentOf(value, content);
    } catch (error) {
      if (error instanceof ContentError) return emptyDocument;
      throw error;
    }
  });
  const [storedInvalid, setStoredInvalid] = useState(false);

  function openAtom(block: AtomicDraft, position?: number): void {
    setAtomDraft(block);
    setDialogInvalid(false);
    setDialog(position === undefined ? { kind: block.type } : { kind: block.type, position });
  }

  const extensions = useMemo(
    () =>
      contentExtensions(
        contentBlock.extend({
          addNodeView() {
            return ReactNodeViewRenderer(function ContentBlockView(props: NodeViewProps) {
              const raw: unknown = props.node.attrs['block'];
              const block = parseAtom(raw, content);
              if (block === undefined) return <NodeViewWrapper contentEditable={false} />;
              return (
                <AtomView
                  block={block}
                  content={content}
                  renderOptions={renderOptions}
                  edit={
                    isEditableAtom(block)
                      ? () => {
                          const position = props.getPos();
                          if (position !== undefined) openAtom(block, position);
                        }
                      : undefined
                  }
                />
              );
            });
          },
        }),
      ),
    [content, renderOptions],
  );

  function emit(editor: Editor): void {
    if (editor.isDestroyed || editor.view.composing) return;
    try {
      const next = fromEditor(editor.getJSON(), content);
      emitted.current = next;
      setDocument(next);
      setInvalid(false);
      onChange?.(next);
    } catch (error) {
      if (!(error instanceof ContentError)) throw error;
      setInvalid(true);
    }
  }

  const editor = useEditor(
    {
      content: editorDocument(document),
      extensions,
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      onUpdate: ({ editor: instance }) => emit(instance),
    },
    [extensions],
  );

  useEffect(() => {
    if (editor === null) return;
    try {
      const next = documentOf(value, content);
      setStoredInvalid(false);
      if (emitted.current !== value) {
        emitted.current = value;
        setDocument(next);
        setInvalid(false);
        editor.commands.setContent(editorDocument(next), { emitUpdate: false });
      }
    } catch (error) {
      if (!(error instanceof ContentError)) throw error;
      setStoredInvalid(true);
    }
  }, [content, editor, value]);

  const editorLabel = label ?? t('content.editor');
  useEffect(() => {
    if (editor === null) return;
    editor.setOptions({
      editorProps: {
        attributes: {
          ...(id === undefined ? {} : { id, 'aria-labelledby': id + '-label' }),
          role: 'textbox',
          'aria-label': editorLabel,
          'aria-multiline': 'true',
        },
      },
    });
  }, [editor, id, editorLabel]);

  function submitDialog(): void {
    if (dialog === undefined || editor === null) return;
    if (dialog.kind === 'link') {
      const href = linkDraft.trim();
      if (href !== '' && parseAtom({ type: 'cta', label: 'Link', href }, content) === undefined) {
        setDialogInvalid(true);
        return;
      }
      const link = editor.chain().focus().extendMarkRange('link');
      if (href === '') link.unsetLink().run();
      else link.setLink({ href }).run();
    } else {
      const block = parseAtom(atomDraft, content);
      if (block?.type !== dialog.kind) {
        setDialogInvalid(true);
        return;
      }
      if (dialog.position === undefined)
        editor.chain().focus().insertContent({ type: 'bkBlock', attrs: { block } }).run();
      else editor.chain().focus().setNodeSelection(dialog.position).updateAttributes('bkBlock', { block }).run();
    }
    setDialog(undefined);
  }

  if (storedInvalid) return <Alert type="error" message={t('content.storedInvalid')} />;
  if (editor === null) return <span role="status">{t('gate.loading')}</span>;
  return (
    <div>
      <Space wrap role="group" aria-label={t('content.format')}>
        {!preview && (
          <>
            <Select
              aria-label={t('content.heading')}
              placeholder={t('content.heading')}
              options={[
                { value: 0, label: t('content.paragraph') },
                ...levels.map((level) => ({ value: level, label: t('content.heading') + ' ' + String(level) })),
              ]}
              onChange={(level) => {
                if (level === 0) editor.chain().focus().setParagraph().run();
                else editor.chain().focus().toggleHeading({ level }).run();
              }}
            />
            <Button htmlType="button" onClick={() => editor.chain().focus().toggleBold().run()}>
              {t('content.bold')}
            </Button>
            <Button htmlType="button" onClick={() => editor.chain().focus().toggleItalic().run()}>
              {t('content.italic')}
            </Button>
            <Button htmlType="button" onClick={() => editor.chain().focus().toggleStrike().run()}>
              {t('content.strike')}
            </Button>
            <Button htmlType="button" onClick={() => editor.chain().focus().toggleCode().run()}>
              {t('content.code')}
            </Button>
            <Button
              htmlType="button"
              onClick={() => {
                const href: unknown = editor.getAttributes('link')['href'];
                setLinkDraft(typeof href === 'string' ? href : '');
                setDialogInvalid(false);
                setDialog({ kind: 'link' });
              }}
            >
              {t('content.link')}
            </Button>
            <Button htmlType="button" onClick={() => editor.chain().focus().toggleBulletList().run()}>
              {t('content.bullets')}
            </Button>
            <Button htmlType="button" onClick={() => editor.chain().focus().toggleOrderedList().run()}>
              {t('content.numbered')}
            </Button>
            <Button htmlType="button" onClick={() => editor.chain().focus().toggleBlockquote().run()}>
              {t('content.quote')}
            </Button>
            <Button htmlType="button" onClick={() => insertContentTable(editor)}>
              {t('content.table')}
            </Button>
            <Select
              aria-label={t('content.add')}
              placeholder={t('content.add')}
              value={null}
              options={atomTypes.map((type) => ({ value: type, label: t(`content.${type}`) }))}
              onChange={(kind: AtomType) => openAtom(atomTemplates[kind])}
            />
          </>
        )}
        <Button htmlType="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>
          {t('content.preview')}
        </Button>
      </Space>
      <div hidden={preview} onCompositionEnd={() => requestAnimationFrame(() => emit(editor))}>
        <EditorContent
          editor={editor}
          style={{ minHeight: 120, marginBlock: 8, padding: 8, border: '1px solid currentColor' }}
        />
      </div>
      {preview && (
        <div role="region" aria-label={t('content.preview')}>
          {renderContent(content, document, renderOptions)}
        </div>
      )}
      {invalid && <Alert type="error" message={t('content.invalid')} />}
      <Modal
        open={dialog !== undefined}
        title={dialog === undefined ? undefined : t(`content.${dialog.kind}`)}
        onCancel={() => setDialog(undefined)}
        onOk={submitDialog}
      >
        {dialog?.kind === 'link' ? (
          <Input
            aria-label={t('content.link')}
            value={linkDraft}
            onChange={(event) => setLinkDraft(event.target.value)}
          />
        ) : (
          atomDraft !== undefined && <AtomFields block={atomDraft} change={setAtomDraft} />
        )}
        {dialogInvalid && <Alert type="error" message={t('content.invalid')} />}
      </Modal>
    </div>
  );
}
