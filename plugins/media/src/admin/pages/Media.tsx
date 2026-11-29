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
import { Button, Drawer, Grid, Skeleton } from 'antd';
import { useCallback, useState } from 'react';
import type { DragEvent, JSX } from 'react';
import { BulkFiles } from '../components/BulkFiles.tsx';
import { FileDetail } from '../components/FileDetail.tsx';
import { Art, FileTiles } from '../components/FileTiles.tsx';
import { useFolderActions } from '../components/FolderActions.tsx';
import { FolderCards } from '../components/FolderCards.tsx';
import { FolderPath } from '../components/FolderPath.tsx';
import { FolderTree } from '../components/FolderTree.tsx';
import { LibraryToolbar } from '../components/LibraryToolbar.tsx';
import styles from '../components/media.module.css';
import { UploadDialog } from '../components/UploadDialog.tsx';
import type { Visibility } from '../components/UploadDialog.tsx';
import { UploadQueue } from '../components/UploadQueue.tsx';
import { useMoves } from '../components/useMoves.ts';
import { carry, kindOfDrag } from '../lib/drag.ts';
import { FILES, readItem } from '../lib/library.ts';
import type { LibraryFile } from '../lib/library.ts';
import { filesQuery, folderIdOf, placeOf, searchOf, trailOfPlace } from '../lib/place.ts';
import type { Filters, Place, Sort } from '../lib/place.ts';
import { sizeText } from '../lib/rules.ts';
import { useFolderNames, useFolders, useLibraryApi } from '../lib/useLibrary.ts';
import { useUploads } from '../lib/useUploads.ts';

/** The browser keeps how the person last looked at the library. */
const VIEW = 'bk-media-view';
/** A signed address lives five minutes, so it is asked for again a little before. */
const FRESH_MS = 4 * 60_000;
const NO_FILTERS: Filters = { q: '', kind: undefined, status: undefined, visibility: undefined };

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
  const wide = Grid.useBreakpoint().md !== false;
  const { folder, file } = useAdminSearch();
  const place = placeOf(folder);
  const trail = trailOfPlace(place);
  const names = useFolderNames(trail);
  const [view, setView] = useState(keptView);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>('newest');
  const [outcome, setOutcome] = useState<BulkOutcomes>();
  const [choosing, setChoosing] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [over, setOver] = useState(false);
  const query = filesQuery(place, filters, sort);
  const list = useCursorList<LibraryFile>({ path: FILES, query, read: readItem });
  const selection = useSelection<LibraryFile>(keyOf, JSON.stringify(query));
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
  const changed = useCallback((): void => {
    refresh();
    void refetch();
  }, [refresh, refetch]);
  const uploads = useUploads(changed);
  const into = place.kind === 'folder' ? (names.at(-1) ?? '…') : t('media.folder.unfiled');
  const give = (files: readonly File[], visibility: Visibility): void => {
    const folderId = folderIdOf(place);
    uploads.add(files, { ...(folderId === undefined ? {} : { folderId }), visibility }, limits.data);
  };
  const open = (id: string | undefined): void =>
    navigate('/media', { search: { ...searchOf(place), ...(id === undefined ? {} : { file: id }) }, replace: true });
  const go = (next: Place): void => {
    setDrawer(false);
    setOutcome(undefined);
    navigate('/media', { search: searchOf(next) });
  };
  const moves = useMoves({ place, go, changed });
  const folders = useFolderActions({ place, go, changed });
  const look = (next: string): void => {
    setView(next === 'list' ? 'list' : 'grid');
    try {
      window.localStorage.setItem(VIEW, next);
    } catch {
      // A browser that keeps nothing shows the grid again next time.
    }
  };
  // Files of the computer held anywhere over the library go into the folder that is open.
  const isUpload = (event: DragEvent): boolean => uploadsFiles && kindOfDrag(event.dataTransfer.types) === 'upload';
  const searched = filters.q !== '' || [filters.kind, filters.status, filters.visibility].some((v) => v !== undefined);
  // The folders of the place, above its files. A search is over files, and what is in no folder holds none.
  const children = useFolders(folderIdOf(place));
  const cards =
    searched || place.kind === 'unfiled'
      ? []
      : (children.data ?? []).map((item) => ({ ...item, path: [...trail, item.id] }));
  const tree = (
    <>
      <FolderTree place={place} manages={manages} go={go} act={folders.act} move={(what, to) => void moves(what, to)} />
      {limits.data === undefined ? null : (
        <p className={styles.usage}>
          {limits.data.quotaBytes === null
            ? t('media.upload.used', { used: sizeText(limits.data.usedBytes, locale) })
            : t('media.upload.held', {
                used: sizeText(limits.data.usedBytes, locale),
                quota: sizeText(limits.data.quotaBytes, locale),
              })}
        </p>
      )}
    </>
  );
  const empty = !list.loading && list.error === undefined && list.rows.length === 0;
  return (
    <>
      <PageHeader
        title={t('media.nav')}
        description={t('media.pageHelp')}
        actions={
          <>
            {wide ? null : <Button onClick={() => setDrawer(true)}>{t('media.folders.title')}</Button>}
            {manages ? (
              <Button onClick={() => folders.act({ type: 'new', path: trail })}>{t('media.folder.new')}</Button>
            ) : null}
            {uploadsFiles ? (
              <Button type="primary" onClick={() => setChoosing(true)}>
                {t('media.upload')}
              </Button>
            ) : null}
          </>
        }
      />
      <div className={styles.library}>
        {wide ? <aside className={styles.side}>{tree}</aside> : null}
        <div
          className={styles.main}
          onDragOver={(event) => {
            if (!isUpload(event)) return;
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={(event) => {
            const next = event.relatedTarget;
            if (!(next instanceof Node) || !event.currentTarget.contains(next)) setOver(false);
          }}
          onDrop={(event) => {
            setOver(false);
            if (!isUpload(event)) return;
            event.preventDefault();
            // Files that are dropped are private: who wants them public says so in the window of the upload.
            give([...event.dataTransfer.files], 'private');
          }}
        >
          {over ? <div className={styles.overlay}>{t('media.upload.dropHere', { name: into })}</div> : null}
          <FolderPath
            place={place}
            names={names}
            manages={manages}
            go={go}
            act={folders.act}
            move={(what, to) => void moves(what, to)}
          />
          <LibraryToolbar
            filters={filters}
            onFilters={setFilters}
            sort={sort}
            onSort={setSort}
            view={view}
            onView={look}
          />
          <BulkResult outcome={outcome} onClose={() => setOutcome(undefined)} />
          {list.error === undefined ? null : (
            <>
              <Refusal error={list.error} title={t('media.loadError')} />
              <Button onClick={refresh}>{t('media.retry')}</Button>
            </>
          )}
          <FolderCards
            folders={cards}
            manages={manages}
            go={go}
            act={folders.act}
            move={(what, to) => void moves(what, to)}
          />
          {list.loading ? <Skeleton active paragraph={{ rows: 6 }} /> : null}
          {empty ? (
            <EmptyState
              title={t(searched ? 'media.noMatch' : 'media.none')}
              text={t(searched ? 'media.noMatchText' : 'media.noneText')}
            />
          ) : null}
          {list.rows.length === 0 ? null : view === 'grid' ? (
            <FileTiles
              files={list.rows}
              thumbnails={shown}
              selection={manages ? selection : undefined}
              movable={manages}
              onOpen={open}
            />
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
                    <span draggable={manages} onDragStart={(event) => carry(event.dataTransfer, { files: [item.id] })}>
                      <Art file={item} source={shown.get(item.id)} className={styles.thumb} />
                      <Button type="link" className="bk-feed-open" onClick={() => open(item.id)}>
                        {item.filename}
                      </Button>
                    </span>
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
          {manages ? (
            <div className={styles.bulk}>
              <BulkFiles
                selection={selection}
                onDone={(done) => {
                  setOutcome(done);
                  changed();
                }}
              />
            </div>
          ) : null}
        </div>
      </div>
      {wide ? null : (
        <Drawer open={drawer} placement="left" title={t('media.folders.title')} onClose={() => setDrawer(false)}>
          {tree}
        </Drawer>
      )}
      <UploadQueue uploads={uploads} />
      {choosing ? (
        <UploadDialog limits={limits.data} into={into} onClose={() => setChoosing(false)} onFiles={give} />
      ) : null}
      {folders.windows}
      {file === undefined ? null : (
        <FileDetail key={file} id={file} onClose={() => open(undefined)} changed={changed} />
      )}
    </>
  );
}
