/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/ListScreen.tsx
 * @description The generic list of an entity: the columns that its metadata names, the page and the sort that the API gives, a link to each row, and the actions that the user may take (UI-03, UI-15).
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
  allows,
  columnsOf,
  deleteView,
  filterParams,
  filterProblem,
  labelOf,
  includeOf,
  lastPage,
  listFields,
  loadViews,
  MAX_DEPTH,
  sameView,
  operatorsOf,
  PAGE_SIZES,
  relationLabel,
  saveView,
  viewFromSearch,
  viewsKey,
  viewToSearch,
} from '@bieberkit/admin-core';
import type { Filter, FilterOperator, MetaEntity, MetaField, Row, SavedView } from '@bieberkit/admin-core';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { App, Button, Card, Flex, Grid, Input, Pagination, Result, Select, Space, Tag, Typography } from 'antd';
import type { RefSelectProps } from 'antd/es/select';
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { useClient, useEntity, useMeta } from '../lib/context.ts';
import { RelationSelect } from './RelationSelect.tsx';
import { useLanguage, useT } from '../lib/language.tsx';
import { BulkBar, RowMoves, useRowChanges } from './moves.tsx';
import type { ScreenProps } from '../slots/slot-props.ts';
import type { ListActionProps } from '../slots/slot-props.ts';
import { Slot, useAllowed, useRegistry } from '../slots/slots.tsx';
import { useFieldNames } from '../slots/useFieldNames.ts';
import { DataList } from '../components/DataList.tsx';
import type { DataColumn } from '../components/DataList.tsx';
import { SelectionBar } from '../components/SelectionBar.tsx';
import { ExportButton } from '../components/ExportButton.tsx';
import { ImportButton } from '../components/ImportButton.tsx';
import { useShortcuts } from '../lib/shortcuts.ts';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { openedFrom } from '../lib/opened-from.ts';
import { useSelection } from '../lib/useSelection.ts';
import { useConfirm } from '../lib/useConfirm.ts';
import { useEntityWords } from '../lib/useEntityWords.ts';

const idOf = (row: Row): string => String(row['id']);

const isSession = (value: unknown): value is { readonly id: string } =>
  typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string';

/** The control for the value of a filter: the choices of a `oneOf` field and `true` or `false` are picked, the rest is typed. */
function ValueInput(props: {
  readonly field: MetaField;
  readonly op: FilterOperator;
  readonly value: string;
  readonly onChange: (value: string) => void;
}): JSX.Element {
  const { field, op, value, onChange } = props;
  const t = useT();
  const words = useEntityWords();
  if (op === 'null' || (field.kind === 'boolean' && op === 'eq')) {
    return (
      <Select
        aria-label={t('list.filterValue')}
        value={value === '' ? null : value}
        onChange={onChange}
        style={{ minWidth: 120 }}
        options={[
          { value: 'true', label: t('common.yes') },
          { value: 'false', label: t('common.no') },
        ]}
      />
    );
  }
  if (field.kind === 'belongsTo' && (op === 'eq' || op === 'ne')) {
    return (
      <RelationSelect
        label={t('list.filterValue')}
        field={field}
        value={value === '' ? null : value}
        onChange={(next) => onChange(typeof next === 'string' ? next : '')}
      />
    );
  }
  if (field.kind === 'oneOf' && field.values !== undefined && (op === 'eq' || op === 'ne')) {
    return (
      <Select
        aria-label={t('list.filterValue')}
        value={value === '' ? null : value}
        onChange={onChange}
        style={{ minWidth: 160 }}
        options={field.values.map((choice) => ({ value: choice, label: words.choice(choice) }))}
      />
    );
  }
  return (
    <Input
      aria-label={t('list.filterValue')}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      style={{ minWidth: 180 }}
    />
  );
}

/** One condition at a time is built here and added to the list of filters. A condition that the API would refuse is not added (UI-03). */
function FilterBar(props: {
  readonly entity: MetaEntity;
  readonly filters: readonly Filter[];
  readonly onChange: (filters: readonly Filter[]) => void;
  /** The select of the field, so that `/` can take the focus to it. */
  readonly fieldRef: React.Ref<RefSelectProps>;
}): JSX.Element {
  const { entity, filters, onChange, fieldRef } = props;
  const t = useT();
  const words = useEntityWords();
  const nameOf = (key: string): string => {
    const found = entity.fields.find((candidate) => candidate.key === key);
    return found === undefined ? key : words.field(entity.name, found);
  };
  /** The value of a filter as the list writes the same value in a cell. */
  const written = (filter: Filter): string => {
    if (filter.op === 'null') return filter.value === 'true' ? t('common.yes') : t('common.no');
    const found = entity.fields.find((candidate) => candidate.key === filter.field);
    return found?.kind === 'oneOf' || found?.kind === 'state' ? words.choice(filter.value) : filter.value;
  };
  const fields = entity.fields.filter((field) => field.filterable);
  const [key, setKey] = useState<string | undefined>();
  const [op, setOp] = useState<FilterOperator>('eq');
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState<string | undefined>();
  const field = fields.find((candidate) => candidate.key === key);
  if (fields.length === 0) return <span />;
  const add = (): void => {
    if (key === undefined) return;
    const filter: Filter = { field: key, op, value: value.trim() };
    const found = filterProblem(entity, filter);
    setProblem(found);
    if (found !== undefined) return;
    onChange([...filters, filter]);
    setValue('');
  };
  return (
    <Space orientation="vertical" size="small" style={{ width: '100%', marginBottom: 12 }}>
      <Space wrap>
        <Select
          ref={fieldRef}
          aria-label={t('list.filterField')}
          placeholder={t('list.filterField')}
          value={key ?? null}
          onChange={(next: string) => {
            setKey(next);
            setOp('eq');
            setValue('');
            setProblem(undefined);
          }}
          style={{ minWidth: 160 }}
          options={fields.map((candidate) => ({ value: candidate.key, label: nameOf(candidate.key) }))}
        />
        {field === undefined ? null : (
          <>
            <Select
              aria-label={t('list.filterOp')}
              value={op}
              onChange={(next: FilterOperator) => {
                setOp(next);
                setValue('');
              }}
              style={{ minWidth: 140 }}
              options={operatorsOf(field.kind).map((candidate) => ({
                value: candidate,
                label: t(`list.op.${candidate}`),
              }))}
            />
            <ValueInput field={field} op={op} value={value} onChange={setValue} />
            <Button onClick={add}>{t('list.filterAdd')}</Button>
          </>
        )}
      </Space>
      {problem === undefined ? null : (
        <span role="alert" style={{ color: 'var(--ant-color-error, #cf1322)' }}>
          {problem}
        </span>
      )}
      {filters.length === 0 ? null : (
        <Space wrap>
          {filters.map((filter, at) => (
            <Tag
              key={`${filter.field}${filter.op}${filter.value}`}
              closable
              onClose={() => onChange(filters.filter((_, index) => index !== at))}
            >
              {nameOf(filter.field)} {t(`list.op.${filter.op}`)} {written(filter)}
            </Tag>
          ))}
          <Button size="small" type="link" onClick={() => onChange([])}>
            {t('list.filterClear')}
          </Button>
        </Space>
      )}
    </Space>
  );
}

/** The views that a person keeps for this list. They rest in the browser, for this user and this entity. */
function Views(props: {
  readonly storageKey: string;
  readonly current: SavedView;
  readonly onPick: (view: SavedView) => void;
}): JSX.Element {
  const { storageKey, current, onPick } = props;
  const t = useT();
  const { message } = App.useApp();
  const [views, setViews] = useState(() => loadViews(window.localStorage, storageKey));
  const [name, setName] = useState('');
  // The view that the list shows now, if it is one that was saved: it follows the filters, so a view can be picked again after a change.
  const picked =
    current.filters.length === 0 && current.sort === undefined
      ? undefined
      : views.find((view) => sameView(view, current))?.name;
  return (
    <Space wrap style={{ marginBottom: 12 }}>
      <Select
        allowClear
        aria-label={t('list.views')}
        placeholder={t('list.views')}
        value={picked ?? null}
        style={{ minWidth: 180 }}
        options={views.map((view) => ({ value: view.name, label: view.name }))}
        onChange={(next: string | undefined) => {
          const view = views.find((candidate) => candidate.name === next);
          if (view !== undefined) onPick(view);
        }}
      />
      {picked === undefined ? null : (
        <Button
          size="small"
          onClick={() => {
            deleteView(window.localStorage, storageKey, picked);
            setViews(loadViews(window.localStorage, storageKey));
          }}
        >
          {t('list.viewDelete')}
        </Button>
      )}
      <Space.Compact>
        <Input
          aria-label={t('list.viewName')}
          placeholder={t('list.viewName')}
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
        />
        <Button
          disabled={name.trim() === ''}
          onClick={() => {
            saveView(window.localStorage, storageKey, { ...current, name: name.trim() });
            setViews(loadViews(window.localStorage, storageKey));
            setName('');
            void message.success(t('list.viewSaved'));
          }}
        >
          {t('list.viewSave')}
        </Button>
      </Space.Compact>
    </Space>
  );
}

function Rows(props: { readonly entity: MetaEntity }): JSX.Element {
  const { entity } = props;
  const words = useEntityWords();
  const confirm = useConfirm();
  const client = useClient();
  const queries = useQueryClient();
  const { message } = App.useApp();
  const t = useT();
  const { locale } = useLanguage();
  const changes = useRowChanges(entity);
  const meta = useMeta();
  const navigate = useNavigate();
  // The filters and the sort live in the address, so that a link opens the same list and the back button undoes a filter.
  const search: Readonly<Record<string, unknown>> = useSearch({ strict: false });
  const view = viewFromSearch(search);
  const pageSize = view.pageSize ?? PAGE_SIZES[0] ?? 25;
  // An address may ask for a page that the API refuses: the deepest one is shown for it.
  const page = Math.min(view.page ?? 1, lastPage(MAX_DEPTH, pageSize));
  const searchField = useRef<RefSelectProps>(null);
  // Under 768 px a table does not fit, and the rows are cards (UI-16). The first answer of the browser has no width yet, and that is the wide layout.
  const compact = Grid.useBreakpoint().md === false;
  const where = entity.path.replace('/api/v1/', '');
  const session = queries.getQueryData(['session']);
  const storageKey = viewsKey(entity.name, isSession(session) ? session.id : 'anonymous');
  const filters = view.filters.filter((filter) => filterProblem(entity, filter) === undefined);
  const sort = view.sort;
  const wanted = JSON.stringify({ filters, sort });
  const list = useQuery({
    queryKey: ['list', entity.name, page, pageSize, wanted],
    queryFn: () =>
      client.list(entity, {
        page,
        pageSize,
        fields: listFields(entity),
        include: includeOf(entity),
        filters,
        ...(sort === undefined ? {} : { sort }),
      }),
    // The rows stay while the next page or filter is read, and so does the pager, which holds the focus.
    placeholderData: keepPreviousData,
  });
  const selection = useSelection<Row>(idOf, JSON.stringify(filters));
  const selected = selection.rows;

  /** Shows a page, or another size or order. The entry of the history is replaced, so that Back leaves the list and does not page through it. */
  const turn = (to: Partial<Pick<SavedView, 'page' | 'pageSize' | 'sort'>>): void =>
    void navigate({ to: '.', search: viewToSearch({ name: '', filters, pageSize, ...to }), replace: true });
  /** Shows other filters, from page 1. Back undoes it. */
  const applyView = (next: SavedView): void => void navigate({ to: '.', search: viewToSearch({ ...next, pageSize }) });

  // A page past the end, as after a delete of its last row, goes to the last one that there is.
  const total = list.data?.total;
  const past = !list.isPlaceholderData && list.data !== undefined && list.data.rows.length === 0 && page > 1;
  useEffect(() => {
    if (!past) return;
    const end = total === undefined ? 1 : Math.min(lastPage(total, pageSize), page - 1);
    turn({ page: end, ...(sort === undefined ? {} : { sort }) });
  });
  const from = openedFrom({ to: `/${where}`, search: viewToSearch({ ...view, page }) });

  useShortcuts((shortcut) => {
    if (shortcut === 'new' && allows(entity, 'create')) {
      void navigate({ to: `/${where}/new`, state: from });
      return true;
    }
    if (shortcut === 'search') {
      searchField.current?.focus();
      return true;
    }
    return false;
  });

  const remove = async (row: Row): Promise<void> => {
    try {
      await client.remove(entity, String(row['id']), Number(row['version']));
      selection.choose([row], []);
      void message.success(t('list.deleted'));
      await queries.invalidateQueries({ queryKey: ['list', entity.name] });
    } catch (error) {
      void message.error(error instanceof Error ? error.message : t('list.notDeleted'));
    }
  };

  const removeSelected = async (): Promise<void> => {
    if (await changes.change(selected, { operation: 'delete' })) selection.clear();
  };

  // The buttons that plugins add to this list, or to every list (UI-35).
  const added = useAllowed(useRegistry().listActions).filter(
    (action) => action.entity === '*' || action.entity === entity.name,
  );

  // The names that plugins give for the values of the columns, asked for once for the page (UI-35).
  const nameFor = useFieldNames(columnsOf(entity), list.data?.rows ?? []);

  // A relation shows the name of the row that it points at (asked for with `include=`), and the id when there is none.
  const cell = (row: Row, field: MetaField): string =>
    nameFor(field, row[field.key]) ??
    relationLabel(meta.data?.entities ?? [], field, row) ??
    words.value(field, row[field.key]);
  /** What names a row to a person: its first column, or its id when that is empty. */
  const rowName = (row: Row): string => {
    const [first] = columnsOf(entity);
    return (first === undefined ? '' : cell(row, first)) || String(row['id']);
  };
  const columns: DataColumn<Row>[] = columnsOf(entity).map((field, index) => ({
    key: field.key,
    title: words.field(entity.name, field),
    ...(field.sortable ? { sortKey: field.key } : {}),
    render: (row) =>
      index === 0 && entity.operations.get ? (
        <Link to={`/${where}/${String(row['id'])}`} state={from}>
          {cell(row, field) || String(row['id'])}
        </Link>
      ) : (
        cell(row, field)
      ),
  }));
  // A delete asks first and names what goes (UI-40).
  const askRemove = async (row: Row): Promise<void> => {
    const asked = { title: t('list.confirmDeleteNamed', { name: rowName(row) }), confirm: t('common.delete') };
    if (await confirm({ ...asked, danger: true })) await remove(row);
  };
  const askRemoveSelected = async (): Promise<void> => {
    const asked = { title: t('list.confirmDeleteMany', { count: selected.length }), confirm: t('common.delete') };
    if (await confirm({ ...asked, danger: true })) await removeSelected();
  };
  const rowActions = (row: Row): JSX.Element => (
    <Space size="small" wrap>
      <RowMoves entity={entity} row={row} move={changes.move} />
      {allows(entity, 'delete') ? (
        <Button
          danger
          size="small"
          aria-label={t('list.deleteNamed', { name: rowName(row) })}
          onClick={() => void askRemove(row)}
        >
          {t('common.delete')}
        </Button>
      ) : null}
    </Space>
  );
  const hasActions = allows(entity, 'delete') || (entity.transitions ?? []).length > 0;
  const canSelect = allows(entity, 'delete') || allows(entity, 'update');
  const newRecord = allows(entity, 'create') ? (
    <Link to={`/${where}/new`} state={from}>
      <Button type="primary">{t('list.new')}</Button>
    </Link>
  ) : undefined;
  return (
    <>
      <PageHeader
        title={labelOf(entity, locale)}
        actions={
          <>
            {added.map((action) => (
              <Slot
                key={`${action.plugin}/${action.id}`}
                name={`${action.plugin}/${action.id}`}
                load={action.load}
                given={
                  {
                    entity,
                    changed: () => void queries.invalidateQueries({ queryKey: ['list', entity.name] }),
                  } satisfies ListActionProps
                }
              />
            ))}
            {allows(entity, 'create') ? (
              <ImportButton
                definition={entity.name}
                name={labelOf(entity, locale)}
                onImported={() => void queries.invalidateQueries({ queryKey: ['list', entity.name] })}
              />
            ) : null}
            <ExportButton
              definition={entity.name}
              query={{ ...filterParams(entity, filters), ...(sort === undefined ? {} : { sort }) }}
              chosen={selected.map((row) => String(row['id']))}
            />
            {newRecord}
          </>
        }
      />
      <Card>
        <Views
          storageKey={storageKey}
          current={{ name: '', filters, ...(sort === undefined ? {} : { sort }) }}
          onPick={applyView}
        />
        <FilterBar
          fieldRef={searchField}
          entity={entity}
          filters={filters}
          onChange={(next) => applyView({ name: '', filters: next, ...(sort === undefined ? {} : { sort }) })}
        />
        <SelectionBar count={selected.length} onClear={selection.clear}>
          {allows(entity, 'update') ? (
            <BulkBar entity={entity} rows={selected} change={changes.change} onDone={selection.clear} />
          ) : null}
          {allows(entity, 'delete') ? (
            <Button danger size="small" onClick={() => void askRemoveSelected()}>
              {t('list.deleteSelected')}
            </Button>
          ) : null}
        </SelectionBar>
        <DataList<Row>
          label={labelOf(entity, locale)}
          rows={list.data?.rows ?? []}
          rowKey={idOf}
          rowLabel={rowName}
          columns={columns}
          {...(hasActions ? { actions: rowActions } : {})}
          {...(canSelect ? { selection } : {})}
          {...(sort === undefined ? {} : { sort })}
          onSort={(next) => turn(next === undefined ? {} : { sort: next })}
          loading={list.isPending || past}
          {...(list.error === null ? {} : { error: list.error, errorTitle: t('list.loadError') })}
          onRetry={() => void list.refetch()}
          empty={
            filters.length > 0 ? (
              <EmptyState
                title={t('list.noMatch')}
                text={t('list.noMatchText')}
                action={
                  <Button onClick={() => applyView({ name: '', filters: [], ...(sort === undefined ? {} : { sort }) })}>
                    {t('list.filterClear')}
                  </Button>
                }
              />
            ) : (
              <EmptyState title={t('list.none')} text={t('list.noneText')} action={newRecord} />
            )
          }
        />
        {total === undefined || total === 0 ? null : (
          <Flex vertical align="end" gap="small" style={{ marginTop: 16 }}>
            <Pagination
              simple={compact}
              current={page}
              pageSize={pageSize}
              total={Math.min(total, MAX_DEPTH)}
              showSizeChanger={!compact}
              pageSizeOptions={[...PAGE_SIZES]}
              onChange={(next, size) => turn({ page: next, pageSize: size, ...(sort === undefined ? {} : { sort }) })}
            />
            {total <= MAX_DEPTH ? null : (
              <Typography.Text type="secondary">
                {t('list.tooDeep', { count: MAX_DEPTH.toLocaleString(locale) })}
              </Typography.Text>
            )}
          </Flex>
        )}
      </Card>
    </>
  );
}

export function ListScreen(): JSX.Element {
  const { entity, loading } = useEntity();
  const t = useT();
  // The hook is called whatever the metadata holds, so that the order of the hooks does not change when it arrives.
  const replacement = useAllowed(useRegistry().screens).find(
    (screen) => screen.replace === `list:${entity?.name ?? ''}`,
  );
  if (loading) return <Card loading />;
  if (entity === undefined || !entity.can.read) return <Result status="404" title={t('list.missing')} />;
  // A plugin may draw the list of an entity in place of the generic one (UI-04).
  if (replacement !== undefined)
    return (
      <Slot
        name={`${replacement.plugin}/${replacement.id}`}
        load={replacement.load}
        given={{ entity } satisfies ScreenProps}
      />
    );
  // Each entity has a list of its own: the rows and the choice of one are not shown for a moment in the list of the next.
  return <Rows key={entity.name} entity={entity} />;
}
