/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/pages/Media.tsx
 * @description The media library: its folders, its files as a grid or a list, giving it files and acting on many at once (UI-31).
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
  BulkResult,
  DataList,
  EmptyState,
  FilterBar,
  PageHeader,
  Pager,
  Refusal,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useCursorList,
  useSelection,
  useLanguage,
  useText,
  When,
} from '@bieberkit/admin-antd';
import type { BulkOutcomes } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Segmented, Skeleton } from 'antd';
import { useCallback, useState } from 'react';
import type { DragEvent, JSX } from 'react';
import { BulkFiles } from '../components/BulkFiles.tsx';
import { FileDetail } from '../components/FileDetail.tsx';
import { Art, FileTiles } from '../components/FileTiles.tsx';
import { Folders } from '../components/Folders.tsx';
import styles from '../components/media.module.css';
import { UploadPanel } from '../components/UploadPanel.tsx';
import type { Visibility } from '../components/UploadPanel.tsx';
import { FILES, KINDS, readItem, STATUSES, trailOf, VISIBILITIES } from '../lib/library.ts';
import type { LibraryFile } from '../lib/library.ts';
import { sizeText } from '../lib/rules.ts';
import { useLibraryApi } from '../lib/useLibrary.ts';
import { useUploads } from '../lib/useUploads.ts';

/** The browser keeps how the person last looked at the library. */
const VIEW = 'bk-media-view';
/** A signed address lives five minutes, so it is asked for again a little before. */
const FRESH_MS = 4 * 60_000;

const keyOf = (file: LibraryFile): string => file.id;

function keptView(): 'grid' | 'list' {
  try {
    return window.localStorage.getItem(VIEW) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
}

export default function Media(): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const api = useLibraryApi();
  const navigate = useAdminNavigate();
  const uploadsFiles = useCan('media.upload');
  const manages = useCan('media.manage');
  const { folder, file } = useAdminSearch();
  const trail = trailOf(folder);
  const folderId = trail.at(-1);
  const [view, setView] = useState(keptView);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [visibility, setVisibility] = useState<string>();
  const [access, setAccess] = useState<Visibility>('private');
  const [outcome, setOutcome] = useState<BulkOutcomes>();
  const [over, setOver] = useState(false);
  const filters = { q, kind, status, visibility, folderId };
  const list = useCursorList<LibraryFile>({ path: FILES, query: { pageSize: 24, ...filters }, read: readItem });
  const selection = useSelection<LibraryFile>(keyOf, JSON.stringify(filters));
  const limits = useQuery({ queryKey: ['media', 'limits'], queryFn: () => api.limits(), enabled: uploadsFiles });
  const pictures = list.rows.filter((item) => item.kind === 'image' && item.status === 'ready').map(keyOf);
  const thumbnails = useQuery({
    queryKey: ['media', 'thumbnails', pictures],
    queryFn: () => api.thumbnails(pictures),
    enabled: pictures.length > 0,
    staleTime: FRESH_MS,
    refetchInterval: FRESH_MS,
  });
  const shown = thumbnails.data ?? new Map<string, string>();
  const { refresh } = list;
  const { refetch } = limits;
  const sent = useCallback((): void => {
    refresh();
    void refetch();
  }, [refresh, refetch]);
  const uploads = useUploads(sent);
  const give = (files: readonly File[]): void =>
    uploads.add(files, { ...(folderId === undefined ? {} : { folderId }), visibility: access }, limits.data);
  const open = (id: string | undefined): void =>
    navigate('/media', {
      search: {
        ...(trail.length === 0 ? {} : { folder: trail.join('.') }),
        ...(id === undefined ? {} : { file: id }),
      },
      replace: true,
    });
  const look = (next: string): void => {
    setView(next === 'list' ? 'list' : 'grid');
    try {
      window.localStorage.setItem(VIEW, next);
    } catch {
      // A browser that keeps nothing shows the grid again next time.
    }
  };
  // Files held anywhere over the library go into the folder that is open. The area of the upload takes its own drop.
  const hasFiles = (event: DragEvent): boolean => uploadsFiles && event.dataTransfer.types.includes('Files');
  const filtered = [q, kind, status, visibility].some((value) => value !== undefined && value !== '');
  const choice = (
    key: string,
    value: string | undefined,
    set: (next: string | undefined) => void,
    values: readonly string[],
    label: string,
  ) => ({
    key,
    label,
    value,
    onChange: set,
    options: values.map((item) => ({ value: item, label: t(`media.${key}.${item}`) })),
  });
  return (
    <>
      <PageHeader title={t('media.nav')} description={t('media.pageHelp')} />
      <div className={styles.library}>
        <aside className={styles.side}>
          <Folders trail={trail} />
        </aside>
        <div
          className={over ? `${styles.main} ${styles.dropping}` : styles.main}
          onDragOver={(event) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={(event) => {
            const next = event.relatedTarget;
            if (!(next instanceof Node) || !event.currentTarget.contains(next)) setOver(false);
          }}
          onDrop={(event) => {
            setOver(false);
            if (!hasFiles(event) || event.defaultPrevented) return;
            event.preventDefault();
            give([...event.dataTransfer.files]);
          }}
        >
          {uploadsFiles ? (
            <UploadPanel
              limits={limits.data}
              uploads={uploads}
              visibility={access}
              onVisibility={setAccess}
              onFiles={give}
            />
          ) : null}
          <div className={styles.toolbar}>
            <FilterBar
              search={{ label: t('media.search'), value: q, onChange: setQ }}
              filters={[
                choice('kind', kind, setKind, KINDS, t('media.column.kind')),
                choice('status', status, setStatus, STATUSES, t('media.column.status')),
                choice('visibility', visibility, setVisibility, VISIBILITIES, t('media.column.visibility')),
              ]}
            />
            <Segmented<string>
              aria-label={t('media.view')}
              value={view}
              onChange={look}
              options={['grid', 'list'].map((value) => ({ value, label: t(`media.view.${value}`) }))}
            />
          </div>
          <BulkResult outcome={outcome} onClose={() => setOutcome(undefined)} />
          {manages ? (
            <BulkFiles
              selection={selection}
              onDone={(done) => {
                setOutcome(done);
                sent();
              }}
            />
          ) : null}
          {list.error === undefined ? null : (
            <>
              <Refusal error={list.error} title={t('media.loadError')} />
              <Button onClick={refresh}>{t('media.retry')}</Button>
            </>
          )}
          {list.loading ? <Skeleton active paragraph={{ rows: 6 }} /> : null}
          {!list.loading && list.error === undefined && list.rows.length === 0 ? (
            <EmptyState
              title={t(filtered ? 'media.noMatch' : 'media.none')}
              text={t(filtered ? 'media.noMatchText' : 'media.noneText')}
            />
          ) : null}
          {list.rows.length === 0 ? null : view === 'grid' ? (
            <FileTiles files={list.rows} thumbnails={shown} selection={manages ? selection : undefined} onOpen={open} />
          ) : (
            <DataList<LibraryFile>
              label={t('media.files')}
              rows={list.rows}
              rowKey={keyOf}
              empty={t('media.none')}
              {...(manages ? { selection } : {})}
              columns={[
                {
                  key: 'name',
                  title: t('media.column.name'),
                  render: (item) => (
                    <>
                      <Art file={item} source={shown.get(item.id)} className={styles.thumb} />
                      <Button type="link" className="bk-feed-open" onClick={() => open(item.id)}>
                        {item.filename}
                      </Button>
                    </>
                  ),
                },
                { key: 'kind', title: t('media.column.kind'), render: (item) => t(`media.kind.${item.kind}`) },
                { key: 'size', title: t('media.column.size'), render: (item) => sizeText(item.size, locale) },
                { key: 'status', title: t('media.column.status'), render: (item) => t(`media.status.${item.status}`) },
                {
                  key: 'visibility',
                  title: t('media.column.visibility'),
                  render: (item) => t(`media.visibility.${item.visibility}`),
                },
                {
                  key: 'added',
                  title: t('media.column.added'),
                  render: (item) => (item.createdAt === '' ? '' : <When at={item.createdAt} />),
                },
              ]}
            />
          )}
          <Pager list={list} />
        </div>
      </div>
      {file === undefined ? null : <FileDetail key={file} id={file} onClose={() => open(undefined)} changed={sent} />}
    </>
  );
}
