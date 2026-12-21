/**
 * BieberKit
 *
 * @file        registry/site/src/components/ui/input.tsx
 * @description The shadcn/ui text input on Base UI, with Tailwind CSS 4 classes, a visible focus ring and a target of 44 px (SITE-08, WCAG 2.2).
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

import { Input as InputPrimitive } from '@base-ui/react/input';
import type { JSX } from 'react';
import { cn } from '../../lib/utils.ts';

export type InputProps = InputPrimitive.Props;

export function Input({ className, ...props }: InputProps): JSX.Element {
  return (
    <InputPrimitive
      data-slot="input"
      className={(state) =>
        cn(
          'flex min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm',
          typeof className === 'function' ? className(state) : className,
        )
      }
      {...props}
    />
  );
}
