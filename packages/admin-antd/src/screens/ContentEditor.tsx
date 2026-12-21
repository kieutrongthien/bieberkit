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
import type { SelectionBookmark } from '@tiptap/pm/state';
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import { Alert, Button, Input, Modal, Select } from 'antd';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { useT } from '../lib/language.tsx';
import { useContentBlocks } from '../lib/content-blocks.ts';
import { countText, fromEditor, toEditor } from './content-document.ts';
import { EditorIcon } from './content-icons.tsx';
import { contentBlock, contentExtensions, contentPlaceholder, insertContentTable } from './content-extensions.ts';

const standardContent = createContent();
const emptyDocument: ContentDocument = { version: 1, blocks: [] };
const ContentReadOnly = createContext(false);

/** What a picture chosen from somewhere else gives the block: the address, and the text that stands for it. */
export interface PickedImage {
  readonly src: string;
  readonly alt: string;
}

export interface ImagePickerProps {
  readonly onPick: (image: PickedImage) => void;
  readonly onClose: () => void;
}

/** A component that lets a person choose a picture, for example from the media library. It is drawn while the choice is open. */
export type ImagePicker = (props: ImagePickerProps) => ReactNode;

const ImagePickerContext = createContext<ImagePicker | undefined>(undefined);

export interface ContentEditorProps {
  readonly value?: unknown;
  readonly id?: string | undefined;
  readonly label?: string | undefined;
  readonly onChange?: ((value: ContentDocument) => void) | undefined;
  readonly disabled?: boolean;
  readonly onValidityChange?: (valid: boolean) => void;
  readonly content?: Content;
  readonly renderOptions?: ReactRenderOptions;
  /** Adds a button that chooses the address of an image from a place that the project has, such as the media library. */
  readonly imagePicker?: ImagePicker;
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
type Dialog = ({ readonly kind: 'link' } | { readonly kind: AtomType; readonly position?: number }) & {
  readonly selection: SelectionBookmark;
};

const formatButtons = [
  [
    { mark: 'bold', label: 'content.bold' },
    { mark: 'italic', label: 'content.italic' },
    { mark: 'strike', label: 'content.strike' },
    { mark: 'code', label: 'content.code' },
  ],
  [
    { mark: 'bulletList', label: 'content.bullets' },
    { mark: 'orderedList', label: 'content.numbered' },
    { mark: 'blockquote', label: 'content.quote' },
  ],
] as const;

function isEditableAtom(block: Block): block is AtomicDraft {
  return atomTypes.some((type) => type === block.type);
}

const atomTemplates = {
  image: { type: 'image', image: { src: '', alt: '' } },
  gallery: { type: 'gallery', images: [{ src: '', alt: '' }] },
  video: { type: 'video', url: '', title: '' },
  cta: { type: 'cta', href: '', label: '' },
} satisfies Record<AtomType, AtomicDraft>;

const dialogError = {
  link: 'content.invalid',
  cta: 'content.invalidCta',
  image: 'content.invalidImage',
  gallery: 'content.invalidImage',
  video: 'content.invalidVideo',
} as const;

function TextInput({
  label,
  value,
  change,
  hint,
}: {
  readonly label: string;
  readonly value: string | undefined;
  readonly change: (next: string) => void;
  /** What the field is for, under it. */
  readonly hint?: string;
}): JSX.Element {
  return (
    <label className="bk-atom-field">
      <span className="bk-atom-label">{label}</span>
      <Input value={value ?? ''} onChange={(event) => change(event.target.value)} />
      {hint === undefined ? null : <span className="bk-atom-hint">{hint}</span>}
    </label>
  );
}

/** The address of a picture that the page may show, for the preview in the dialog: the same rule as the content format. */
function previewable(address: string): boolean {
  return address.startsWith('https://') || (address.startsWith('/') && !address.startsWith('//'));
}

function ImageInputs({
  image,
  change,
}: {
  readonly image: ImageRef;
  readonly change: (next: ImageRef) => void;
}): JSX.Element {
  const t = useT();
  const Picker = useContext(ImagePickerContext);
  const [choosing, setChoosing] = useState(false);
  const shown = 'src' in image && previewable(image.src) ? image.src : undefined;
  return (
    <div className="bk-atom-fields">
      {'src' in image ? (
        <>
          <TextInput label={t('content.imageUrl')} value={image.src} change={(src) => change({ ...image, src })} />
          {Picker === undefined ? null : (
            <div>
              <Button htmlType="button" onClick={() => setChoosing(true)}>
                {t('content.chooseImage')}
              </Button>
            </div>
          )}
          {Picker !== undefined && choosing ? (
            <Picker
              onClose={() => setChoosing(false)}
              onPick={(picked) => {
                setChoosing(false);
                change({ src: picked.src, alt: image.alt === '' ? picked.alt : image.alt });
              }}
            />
          ) : null}
        </>
      ) : (
        <TextInput label={t('content.mediaId')} value={image.media} change={(media) => change({ ...image, media })} />
      )}
      {shown === undefined ? null : (
        <div className="bk-atom-preview">
          <img src={shown} alt="" />
        </div>
      )}
      <TextInput
        label={t('content.alt')}
        hint={t('content.altHelp')}
        value={image.alt}
        change={(alt) => change({ ...image, alt })}
      />
      <div>
        <Button
          htmlType="button"
          type="link"
          size="small"
          className="bk-atom-switch"
          onClick={() => change('src' in image ? { alt: image.alt, media: '' } : { alt: image.alt, src: '' })}
        >
          {t('src' in image ? 'content.useMediaId' : 'content.useAddress')}
        </Button>
      </div>
    </div>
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
        <div className="bk-atom-fields">
          <ImageInputs image={block.image} change={(image) => change({ ...block, image })} />
          <TextInput
            label={t('content.caption')}
            value={block.caption}
            change={(caption) => change({ ...block, caption })}
          />
        </div>
      );
    case 'gallery':
      return (
        <div className="bk-atom-fields">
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
        </div>
      );
    case 'video':
      return (
        <div className="bk-atom-fields">
          <TextInput label={t('content.link')} value={block.url} change={(url) => change({ ...block, url })} />
          <TextInput label={t('content.title')} value={block.title} change={(title) => change({ ...block, title })} />
        </div>
      );
    default:
      return (
        <div className="bk-atom-fields">
          <TextInput
            label={t('content.ctaLabel')}
            value={block.label}
            change={(label) => change({ ...block, label })}
          />
          <TextInput label={t('content.link')} value={block.href} change={(href) => change({ ...block, href })} />
          <TextInput label={t('content.ctaText')} value={block.text} change={(text) => change({ ...block, text })} />
        </div>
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
  const disabled = useContext(ContentReadOnly);
  const kind = isEditableAtom(block) ? t(`content.${block.type}`) : block.type;
  return (
    <NodeViewWrapper contentEditable={false} className="bk-atom">
      <div className="bk-atom-bar">
        <span className="bk-atom-kind">{kind}</span>
        {edit !== undefined && (
          <Button
            htmlType="button"
            size="small"
            disabled={disabled}
            icon={<EditorIcon name="pencil" />}
            aria-label={`${t('content.editBlock')}: ${kind}`}
            onClick={edit}
          >
            {t('content.editBlock')}
          </Button>
        )}
      </div>
      <div className="bk-atom-body">{renderContent(content, { version: 1, blocks: [block] }, renderOptions)}</div>
    </NodeViewWrapper>
  );
}

/** Controlled admin field. Editor transactions remain local until they produce a valid content document. */
export function ContentEditor({
  value,
  id,
  label,
  onChange,
  disabled = false,
  onValidityChange,
  content: suppliedContent,
  renderOptions,
  imagePicker,
}: ContentEditorProps): JSX.Element {
  const t = useT();
  const blocks = useContentBlocks();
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
  const [counts, setCounts] = useState({ words: 0, characters: 0 });
  const [document, setDocument] = useState<ContentDocument>(() => {
    try {
      return documentOf(value, content);
    } catch (error) {
      if (error instanceof ContentError) return emptyDocument;
      throw error;
    }
  });
  const [storedInvalid, setStoredInvalid] = useState(false);

  function openAtom(block: AtomicDraft, selection: SelectionBookmark, position?: number): void {
    setAtomDraft(block);
    setDialogInvalid(false);
    setDialog(position === undefined ? { kind: block.type, selection } : { kind: block.type, selection, position });
  }

  // The words of the empty editor, in the language that is on when it is drawn.
  const placeholder = useRef(t('content.placeholder'));
  useEffect(() => {
    placeholder.current = t('content.placeholder');
  });

  const extensions = useMemo(
    () => [
      ...contentExtensions(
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
                          if (props.editor.isEditable && position !== undefined)
                            openAtom(block, props.editor.state.selection.getBookmark(), position);
                        }
                      : undefined
                  }
                />
              );
            });
          },
        }),
      ),
      contentPlaceholder(() => placeholder.current),
    ],
    [content, renderOptions],
  );

  function emit(editor: Editor): void {
    if (editor.isDestroyed || editor.view.composing) return;
    setCounts(countText(editor.getText({ blockSeparator: ' ' })));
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
      editable: !disabled,
      extensions,
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      onUpdate: ({ editor: instance }) => emit(instance),
    },
    [extensions],
  );

  const toolbar = useEditorState({
    editor,
    selector: ({ editor: instance }) =>
      instance === null
        ? null
        : {
            heading: levels.find((level) => instance.isActive('heading', { level })) ?? (0 as const),
            active: formatButtons.map((group) => group.map(({ mark }) => instance.isActive(mark))),
            link: instance.isActive('link'),
            undo: instance.can().undo(),
            redo: instance.can().redo(),
          },
  });

  // The content that an editor starts with makes no transaction, so the count is also read once when the editor is made.
  useEffect(() => {
    if (editor !== null) setCounts(countText(editor.getText({ blockSeparator: ' ' })));
  }, [editor]);

  useEffect(() => {
    onValidityChange?.(!invalid && !storedInvalid);
  }, [invalid, onValidityChange, storedInvalid]);

  useEffect(() => {
    if (editor === null) return;
    editor.setEditable(!disabled, false);
    if (disabled) setDialog(undefined);
  }, [disabled, editor]);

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
        setCounts(countText(editor.getText({ blockSeparator: ' ' })));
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
          class: 'bk-writing-surface bk-editor-content',
          role: 'textbox',
          'aria-readonly': String(disabled),
          'aria-label': editorLabel,
          'aria-multiline': 'true',
        },
      },
    });
  }, [disabled, editor, id, editorLabel]);

  function submitDialog(): void {
    if (dialog === undefined || editor === null || disabled) return;
    const insertion = editor.chain().command(({ tr }) => {
      tr.setSelection(dialog.selection.resolve(tr.doc));
      return true;
    });
    if (dialog.kind === 'link') {
      const href = linkDraft.trim();
      if (href !== '' && parseAtom({ type: 'cta', label: 'Link', href }, content) === undefined) {
        setDialogInvalid(true);
        return;
      }
      const link = insertion.extendMarkRange('link');
      if (href === '') link.unsetLink().run();
      else link.setLink({ href }).run();
    } else {
      const block = parseAtom(atomDraft, content);
      if (block?.type !== dialog.kind) {
        setDialogInvalid(true);
        return;
      }
      if (dialog.position === undefined) insertion.insertContent({ type: 'bkBlock', attrs: { block } }).run();
      else editor.chain().setNodeSelection(dialog.position).updateAttributes('bkBlock', { block }).run();
    }
    setDialog(undefined);
  }

  if (storedInvalid) return <Alert type="error" message={t('content.storedInvalid')} />;
  if (editor === null) return <span role="status">{t('gate.loading')}</span>;
  return (
    <div
      className="bk-content-editor"
      onKeyDown={(event) => {
        if (
          dialog !== undefined &&
          (event.ctrlKey || event.metaKey) &&
          !event.altKey &&
          event.key.toLowerCase() === 's'
        ) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <div
        className="bk-editor-toolbar"
        role="group"
        aria-label={t('content.editor')}
        onMouseDown={(event) => {
          if (event.target instanceof Element && event.target.closest('.bk-editor-controls button') !== null)
            event.preventDefault();
        }}
      >
        {!preview && (
          <div className="bk-editor-tools">
            <div role="group" className="bk-editor-controls" aria-label={t('content.format')}>
              <Select<0 | (typeof levels)[number]>
                aria-label={t('content.heading')}
                value={toolbar?.heading ?? 0}
                disabled={disabled}
                virtual={false}
                options={[
                  { value: 0, label: t('content.paragraph') },
                  ...levels.map((level) => ({ value: level, label: t('content.heading') + ' ' + String(level) })),
                ]}
                onChange={(level) => {
                  if (level === 0) editor.chain().focus().setParagraph().run();
                  else editor.chain().focus().setHeading({ level }).run();
                }}
              />
              {formatButtons[0].map(({ mark, label: message }, index) => (
                <Button
                  key={mark}
                  htmlType="button"
                  type="text"
                  className="bk-editor-icon"
                  disabled={disabled}
                  aria-label={t(message)}
                  title={t(message)}
                  aria-pressed={toolbar?.active[0]?.[index] ?? false}
                  onClick={() => editor.chain().focus().toggleMark(mark).run()}
                >
                  <EditorIcon name={mark} />
                </Button>
              ))}
            </div>
            <div role="group" className="bk-editor-controls" aria-label={t('content.lists')}>
              {formatButtons[1].map(({ mark, label: message }, index) => (
                <Button
                  key={mark}
                  htmlType="button"
                  type="text"
                  className="bk-editor-icon"
                  disabled={disabled}
                  aria-label={t(message)}
                  title={t(message)}
                  aria-pressed={toolbar?.active[1]?.[index] ?? false}
                  onClick={() => {
                    const chain = editor.chain().focus();
                    if (mark === 'bulletList') chain.toggleBulletList().run();
                    else if (mark === 'orderedList') chain.toggleOrderedList().run();
                    else chain.toggleBlockquote().run();
                  }}
                >
                  <EditorIcon name={mark} />
                </Button>
              ))}
            </div>
            <div role="group" className="bk-editor-controls" aria-label={t('content.insert')}>
              <Button
                htmlType="button"
                type="text"
                className="bk-editor-icon"
                disabled={disabled}
                aria-label={t('content.link')}
                title={t('content.link')}
                aria-pressed={toolbar?.link ?? false}
                onClick={() => {
                  const href: unknown = editor.getAttributes('link')['href'];
                  setLinkDraft(typeof href === 'string' ? href : '');
                  setDialogInvalid(false);
                  setDialog({ kind: 'link', selection: editor.state.selection.getBookmark() });
                }}
              >
                <EditorIcon name="link" />
              </Button>
              <Button
                htmlType="button"
                type="text"
                className="bk-editor-icon"
                disabled={disabled}
                aria-label={t('content.table')}
                title={t('content.table')}
                onClick={() => insertContentTable(editor)}
              >
                <EditorIcon name="table" />
              </Button>
              <Select
                aria-label={t('content.add')}
                placeholder={t('content.add')}
                popupMatchSelectWidth={false}
                value={null}
                disabled={disabled}
                options={atomTypes.map((type) => ({ value: type, label: t(`content.${type}`) }))}
                onChange={(kind: AtomType) => openAtom(atomTemplates[kind], editor.state.selection.getBookmark())}
              />
            </div>
            <div role="group" className="bk-editor-controls" aria-label={t('content.history')}>
              <Button
                htmlType="button"
                type="text"
                className="bk-editor-icon"
                aria-label={t('content.undo')}
                title={t('content.undo')}
                disabled={disabled || toolbar?.undo !== true}
                onClick={() => editor.chain().focus().undo().run()}
              >
                <EditorIcon name="undo" />
              </Button>
              <Button
                htmlType="button"
                type="text"
                className="bk-editor-icon"
                aria-label={t('content.redo')}
                title={t('content.redo')}
                disabled={disabled || toolbar?.redo !== true}
                onClick={() => editor.chain().focus().redo().run()}
              >
                <EditorIcon name="redo" />
              </Button>
            </div>
          </div>
        )}
        <Button
          htmlType="button"
          type="text"
          className="bk-editor-icon bk-editor-preview"
          aria-pressed={preview}
          aria-label={t('content.preview')}
          title={t('content.preview')}
          disabled={invalid}
          onClick={() => setPreview(!preview)}
        >
          <EditorIcon name={preview ? 'pencil' : 'eye'} />
        </Button>
      </div>
      <div hidden={preview} onCompositionEnd={() => requestAnimationFrame(() => emit(editor))}>
        <ContentReadOnly.Provider value={disabled}>
          <EditorContent editor={editor} />
        </ContentReadOnly.Provider>
      </div>
      {preview && (
        <div className="bk-editor-content bk-writing-surface" role="region" aria-label={t('content.preview')}>
          {renderContent(content, document, renderOptions)}
        </div>
      )}
      <div className="bk-editor-status">
        <span>{t('content.counts', counts)}</span>
      </div>
      {invalid && <Alert type="error" showIcon title={t('content.documentInvalid')} />}
      <Modal
        open={dialog !== undefined}
        title={dialog === undefined ? undefined : t(`content.${dialog.kind}`)}
        focusable={{ focusTriggerAfterClose: false }}
        afterOpenChange={(open) => {
          if (!open && !disabled && !editor.isDestroyed) editor.commands.focus();
        }}
        onCancel={() => {
          setDialog(undefined);
        }}
        onOk={submitDialog}
      >
        {dialog?.kind === 'link' ? (
          <label>
            {t('content.link')}
            <Input value={linkDraft} onChange={(event) => setLinkDraft(event.target.value)} />
          </label>
        ) : (
          atomDraft !== undefined && (
            <ImagePickerContext.Provider value={imagePicker}>
              <AtomFields block={atomDraft} change={setAtomDraft} />
            </ImagePickerContext.Provider>
          )
        )}
        {dialogInvalid && dialog !== undefined && <Alert type="error" showIcon title={t(dialogError[dialog.kind])} />}
      </Modal>
    </div>
  );
}
