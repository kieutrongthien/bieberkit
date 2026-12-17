/**
 * BieberKit
 *
 * @file        tools/lib/spec.test.ts
 * @description Tests the lookup of requirement IDs and numbered sections in the spec and the module specs.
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

import { describe, expect, it } from 'vitest';
import { findDefinitions, findReferences, findSection, openRoadmapItems, parseQuery } from './spec.ts';
import type { SpecDoc } from './spec.ts';

const SPEC: SpecDoc = {
  path: 'docs/spec/SPEC.md',
  text: [
    '# Spec', // 1
    '', // 2
    '## 7. Core runtime', // 3
    '', // 4
    '### 7.4 Module structure', // 5
    '', // 6
    '- **MOD-1** Modules have a name.', // 7
    '- **MOD-16** Only services open transactions.', // 8
    '  A handler never writes directly.', // 9
    '- **MOD-17** Errors are `BkError` subclasses (MOD-16).', // 10
    '', // 11
    '### 7.5 Write path', // 12
    '', // 13
    'The handler calls a service (MOD-16).', // 14
    '', // 15
    '## 8. Configuration', // 16
    '', // 17
    '- **CMS-UX-02** Search counts before pagination.', // 18
  ].join('\n'),
};

const MODULE: SpecDoc = {
  path: 'docs/modules/plugins.md',
  text: [
    '## Requirements',
    '',
    '- **MOD-16** In a plugin, the service opens it too.',
    '- **UX-02** Not the CMS one.',
  ].join('\n'),
};

describe('parseQuery', () => {
  it('reads a requirement ID in any case', () => {
    expect(parseQuery('mod-16')).toEqual({ kind: 'id', id: 'MOD-16' });
    expect(parseQuery('CMS-UX-02')).toEqual({ kind: 'id', id: 'CMS-UX-02' });
  });

  it('reads a section number with or without §', () => {
    expect(parseQuery('7.4')).toEqual({ kind: 'section', number: '7.4' });
    expect(parseQuery('§8')).toEqual({ kind: 'section', number: '8' });
  });

  it('rejects anything else', () => {
    expect(parseQuery('transactions')).toBeUndefined();
    expect(parseQuery('MOD')).toBeUndefined();
  });
});

describe('findDefinitions', () => {
  it('finds the definition in every document, with its section and its continuation lines', () => {
    expect(findDefinitions([SPEC, MODULE], 'MOD-16')).toEqual([
      {
        path: 'docs/spec/SPEC.md',
        line: 8,
        section: '7.4 Module structure',
        text: '- **MOD-16** Only services open transactions.\n  A handler never writes directly.',
      },
      {
        path: 'docs/modules/plugins.md',
        line: 3,
        section: 'Requirements',
        text: '- **MOD-16** In a plugin, the service opens it too.',
      },
    ]);
  });

  it('does not take an ID for the end of a longer one', () => {
    expect(findDefinitions([SPEC, MODULE], 'UX-02').map((found) => found.path)).toEqual(['docs/modules/plugins.md']);
    expect(findDefinitions([SPEC], 'MOD-1').map((found) => found.line)).toEqual([7]);
  });

  it('gives nothing for an unknown ID', () => {
    expect(findDefinitions([SPEC], 'MOD-99')).toEqual([]);
  });
});

describe('findReferences', () => {
  it('lists the lines that mention the ID, without the definitions', () => {
    expect(findReferences([SPEC, MODULE], 'MOD-16')).toEqual([
      { path: 'docs/spec/SPEC.md', line: 10, text: '- **MOD-17** Errors are `BkError` subclasses (MOD-16).' },
      { path: 'docs/spec/SPEC.md', line: 14, text: 'The handler calls a service (MOD-16).' },
    ]);
  });

  it('does not match a longer ID that ends with it', () => {
    expect(findReferences([SPEC], 'MOD-1')).toEqual([]);
  });
});

describe('findSection', () => {
  it('gives a section up to the next heading of the same or a higher level', () => {
    const section = findSection(SPEC, '7.4');
    expect(section?.line).toBe(5);
    expect(section?.text.split('\n')[0]).toBe('### 7.4 Module structure');
    expect(section?.text).toContain('MOD-17');
    expect(section?.text).not.toContain('7.5 Write path');
  });

  it('keeps the subsections of a top-level section', () => {
    const section = findSection(SPEC, '7');
    expect(section?.text).toContain('### 7.5 Write path');
    expect(section?.text).not.toContain('## 8. Configuration');
  });

  it('gives undefined for a section that does not exist', () => {
    expect(findSection(SPEC, '7.9')).toBeUndefined();
  });
});

describe('openRoadmapItems', () => {
  const ROADMAP: SpecDoc = {
    path: 'docs/ROADMAP.md',
    text: [
      '### M2.4 Cross-cutting', // 1
      '', // 2
      '- [x] Done thing', // 3
      '- [ ] Realtime: SSE (RT-01)', // 4
      '- [ ] **[M]** Pick the pilot', // 5
      '', // 6
      'Done when: x', // 7
      '', // 8
      '### M2.5 Templates', // 9
      '', // 10
      '  - [ ] `crm` template', // 11
      '- [ ] **[D]** Release workflow', // 12
    ].join('\n'),
  };

  it('lists the open items with their milestone, line and tag', () => {
    expect(openRoadmapItems(ROADMAP)).toEqual([
      { milestone: 'M2.4 Cross-cutting', line: 4, tag: undefined, text: 'Realtime: SSE (RT-01)' },
      { milestone: 'M2.4 Cross-cutting', line: 5, tag: 'M', text: 'Pick the pilot' },
      { milestone: 'M2.5 Templates', line: 11, tag: undefined, text: '`crm` template' },
      { milestone: 'M2.5 Templates', line: 12, tag: 'D', text: 'Release workflow' },
    ]);
  });

  it('gives nothing when every item is ticked', () => {
    expect(openRoadmapItems({ path: 'r.md', text: '### M1.1 Core\n\n- [x] Done' })).toEqual([]);
  });
});
