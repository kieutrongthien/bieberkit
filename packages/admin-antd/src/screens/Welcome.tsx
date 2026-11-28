/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/Welcome.tsx
 * @description The home page: a greeting, what the person can add, and the blocks that plugins draw (UI-24, UI-35).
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

import { labelText } from '@bieberkit/admin-core';
import { Link } from '@tanstack/react-router';
import { Button, Card, Col, Flex, Row, Skeleton } from 'antd';
import type { JSX } from 'react';
import { EmptyState } from '../components/EmptyState.tsx';
import { Icon } from '../components/icons.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useMeta } from '../lib/context.ts';
import { usePluginText, useSession } from '../lib/hooks.ts';
import { useLanguage, useT } from '../lib/language.tsx';
import { useMenuGroups } from '../shell/useMenuGroups.ts';
import { Slot, useAllowed, useRegistry } from '../slots/slots.tsx';

/** Adding more kinds than these is found in the menu: the home page is not a second copy of it. */
const MOST_ACTIONS = 6;

export function Welcome(): JSX.Element {
  const meta = useMeta();
  const t = useT();
  const { locale } = useLanguage();
  const text = usePluginText();
  const blocks = useAllowed(useRegistry().homeBlocks);
  const groups = useMenuGroups();
  const name = useSession()?.name.trim() ?? '';
  const entities = meta.data?.entities ?? [];
  // What the person may add, of the entities that the menu shows.
  const actions = groups
    .flatMap((group) => group.entries)
    .flatMap((entry) => {
      // An entry of an entity has its name as its key.
      const entity = entities.find((candidate) => candidate.name === entry.key);
      return entity !== undefined && entity.can.create && entity.operations.create
        ? [{ path: `${entry.path}/new`, label: labelText(entry.label, locale, entry.name), icons: entry.icons }]
        : [];
    })
    .slice(0, MOST_ACTIONS);
  return (
    <>
      {/* The title names the screen and stays; the greeting is under it. */}
      <PageHeader
        title={t('welcome.title')}
        description={[
          name === '' ? '' : t('welcome.greeting', { name }),
          groups.length === 0 ? '' : t('welcome.subtitle'),
        ]
          .filter((part) => part !== '')
          .join(' ')}
      />
      {meta.isPending ? <Skeleton active /> : null}
      {!meta.isPending && groups.length === 0 && blocks.length === 0 ? <EmptyState title={t('welcome.empty')} /> : null}
      {actions.length === 0 ? null : (
        <nav aria-label={t('welcome.actions')} className="bk-home-actions">
          <Flex gap="small" wrap>
            {actions.map((action) => (
              <Link key={action.path} to={action.path}>
                <Button icon={<Icon names={action.icons} size={16} />}>
                  {t('welcome.new', { name: action.label })}
                </Button>
              </Link>
            ))}
          </Flex>
        </nav>
      )}
      {blocks.length === 0 ? null : (
        <Row gutter={[16, 16]}>
          {blocks.map((block) => (
            <Col key={`${block.plugin}/${block.id}`} xs={24} md={12}>
              <Card className="bk-home-block" size="small" title={<h2>{text(block.title)}</h2>}>
                <Slot name={`${block.plugin}/${block.id}`} load={block.load} />
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
}
