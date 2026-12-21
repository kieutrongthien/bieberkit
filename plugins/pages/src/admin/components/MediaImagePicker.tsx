/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/components/MediaImagePicker.tsx
 * @description The dialog that chooses a picture of the media library for an image block of the editor: a search, the thumbnails of the public pictures, and the address of the one chosen.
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

import { EmptyState, Refusal, useAdminClient, useCursorList, useText } from '@bieberkit/admin-antd';
import type { ImagePickerProps } from '@bieberkit/admin-antd/content-editor';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button, Input, Modal, Skeleton, Space } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import {
  MEDIA_FILES,
  pictureAddress,
  pictureQuery,
  pictureThumbnails,
  readPicture,
  usableAddress,
} from '../lib/media-picker.ts';
import type { Picture } from '../lib/media-picker.ts';

/** Shown to a person who may read the media library: `imagePicker` of the editor. */
export function MediaImagePicker(props: ImagePickerProps): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const [search, setSearch] = useState('');
  const [typed, setTyped] = useState('');
  const list = useCursorList<Picture>({ path: MEDIA_FILES, query: pictureQuery(search), read: readPicture });
  const ids = list.rows.map((row) => row.id);
  const thumbnails = useQuery({
    queryKey: ['pages', 'picker', 'thumbnails', ids],
    queryFn: () => pictureThumbnails(client, ids),
    enabled: ids.length > 0,
  });
  const choose = useMutation({
    mutationFn: async (picture: Picture) => {
      const src = await pictureAddress(client, picture.id);
      if (!usableAddress(src)) throw new Error(text('pages.pickBadAddress'));
      return { src, alt: picture.alt };
    },
    onSuccess: props.onPick,
  });

  return (
    <Modal open width={720} title={text('pages.pickImage')} footer={null} onCancel={props.onClose} destroyOnHidden>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <p className="bk-picker-help">{text('pages.pickHelp')}</p>
        <Input.Search
          allowClear
          aria-label={text('pages.pickSearch')}
          placeholder={text('pages.pickSearch')}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            if (event.target.value === '') setSearch('');
          }}
          onSearch={(value) => setSearch(value)}
        />
        {list.error === undefined ? null : <Refusal error={list.error} title={text('pages.pickFailed')} />}
        {choose.error === null ? null : <Refusal error={choose.error} title={text('pages.pickFailed')} />}
        {list.loading ? (
          <Skeleton active />
        ) : list.rows.length === 0 ? (
          <EmptyState title={text('pages.pickNone')} text={text('pages.pickEmpty')} />
        ) : (
          <ul className="bk-picker-grid" aria-label={text('pages.pickImage')}>
            {list.rows.map((picture) => {
              const thumbnail = thumbnails.data?.get(picture.id);
              return (
                <li key={picture.id}>
                  <button
                    type="button"
                    className="bk-picker-item"
                    disabled={choose.isPending}
                    onClick={() => choose.mutate(picture)}
                  >
                    {thumbnail === undefined || thumbnail === '' ? (
                      <span className="bk-picker-blank" aria-hidden="true" />
                    ) : (
                      <img src={thumbnail} alt="" loading="lazy" />
                    )}
                    <span className="bk-picker-name">{picture.filename}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {list.hasPrevious || list.hasNext ? (
          <Space>
            <Button disabled={!list.hasPrevious} onClick={list.previous}>
              {text('pages.pickPrevious')}
            </Button>
            <Button disabled={!list.hasNext} onClick={list.next}>
              {text('pages.pickNext')}
            </Button>
          </Space>
        ) : null}
      </Space>
    </Modal>
  );
}
