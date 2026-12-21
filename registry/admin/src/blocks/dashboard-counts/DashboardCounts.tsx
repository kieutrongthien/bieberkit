/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/dashboard-counts/DashboardCounts.tsx
 * @description A block of the home page that counts records by a field, from the aggregate route (UI-09, UI-35 slot 7, API-15).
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

import { useAdminClient, useLanguage, useMeta, useText } from '@bieberkit/admin-antd';
import { labelText } from '@bieberkit/admin-core';
import { useQueries } from '@tanstack/react-query';
import { Card, Col, Row, Skeleton, Statistic, Tag, Typography } from 'antd';
import type { JSX } from 'react';
import { aggregatePath, countsOf } from './counts.ts';
import type { Counts } from './counts.ts';
import { tiles } from './tiles.ts';

interface TileViewProps {
  readonly title: string;
  readonly counts: Counts | undefined;
  readonly loading: boolean;
  readonly unavailable: string;
  readonly valueLabel: (value: string) => string;
}

/** One tile, drawn from what it was given. It reads nothing, so that a project can change how it looks and a test can draw it. */
export function TileView(props: TileViewProps): JSX.Element {
  return (
    <Card size="small" title={props.title}>
      {props.loading ? (
        <Skeleton active paragraph={false} />
      ) : props.counts === undefined ? (
        <Typography.Text type="secondary">{props.unavailable}</Typography.Text>
      ) : (
        <>
          <Statistic value={props.counts.total} />
          {props.counts.groups.map((group) => (
            <Tag key={group.value}>{`${props.valueLabel(group.value)}: ${String(group.count)}`}</Tag>
          ))}
        </>
      )}
    </Card>
  );
}

export default function DashboardCounts(): JSX.Element | null {
  const text = useText();
  const client = useAdminClient();
  const meta = useMeta();
  const { locale } = useLanguage();
  const shown = tiles.flatMap((tile) => {
    const entity = meta?.entities.find((candidate) => candidate.name === tile.entity);
    return entity !== undefined && entity.can.read ? [{ tile, entity }] : [];
  });
  const answers = useQueries({
    queries: shown.map(({ tile, entity }) => ({
      queryKey: ['dashboard-counts', entity.path, tile.groupBy ?? ''],
      queryFn: async (): Promise<Counts | null> =>
        countsOf(await client.request('GET', aggregatePath(entity.path, tile.groupBy)), tile.groupBy) ?? null,
      staleTime: 30_000,
      // An entity without an aggregatable field has no route: the tile says so, and asks again only when the page is opened again.
      retry: false,
    })),
  });
  if (shown.length === 0) return null;
  return (
    <Row gutter={[16, 16]}>
      {shown.map(({ entity }, index) => {
        const answer = answers[index];
        return (
          <Col key={entity.name} xs={24} md={12} xl={8}>
            <TileView
              title={labelText(entity.label, locale, entity.name)}
              counts={answer?.data ?? undefined}
              loading={answer === undefined || answer.isPending}
              unavailable={text('app.dashboardCounts.unavailable')}
              valueLabel={(value) => (value === '' ? text('app.dashboardCounts.none') : value)}
            />
          </Col>
        );
      })}
    </Row>
  );
}
