/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/site-styles.ts
 * @description Generates public form and consent styles and the standalone layout fallback.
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

export const siteStyles: string = `body { margin: 0; }

.bk-site {
  display: flex;
  flex-direction: column;
  min-block-size: 100vh;
  color: #242a27;
  background: #fff;
  font: 1rem/1.6 system-ui, sans-serif;
  overflow-wrap: anywhere;
}

.bk-site > :is(header, main, footer) {
  box-sizing: border-box;
  inline-size: min(100%, 48rem);
  padding-inline: clamp(1.25rem, 5vw, 3rem);
  margin-inline: auto;
}

.bk-site > :is(header, footer) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  padding-block: 0.75rem;
  border-block-end: 1px solid #c9d2cd;
}

.bk-site > footer { border-block: 1px solid #c9d2cd 0; }

.bk-site nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
}

.bk-site > main {
  flex: 1;
  padding-block: clamp(2rem, 7vw, 4rem);
}

.bk-site :is(img, iframe, video) { max-inline-size: 100%; }

.bk-site a { color: #17543d; }

.bk-site :is(header, footer) a,
.bk-site-home {
  display: inline-flex;
  min-block-size: 2.75rem;
  align-items: center;
  text-underline-offset: 0.2em;
}

.bk-site-skip {
  position: absolute;
  z-index: 1;
  inset-block-start: 0.5rem;
  inset-inline-start: 1rem;
  padding: 0.75rem;
  background: #fff;
  transform: translateY(-200%);
}

.bk-site-skip:focus { transform: none; }

.bk-site-form,
.bk-site-consent {
  --bk-control-border: var(--bk-site-control-border, #65736a);
  --bk-control-text: var(--bk-site-text, #242a27);
  --bk-control-accent: var(--bk-site-accent, #17543d);
}

.bk-site-form {
  max-inline-size: 34rem;
  margin-block-start: 1.5rem;
}

.bk-site-form fieldset,
.bk-site-consent fieldset {
  display: grid;
  min-inline-size: 0;
  gap: 1rem;
  padding: 0;
  margin: 0;
  border: 0;
}

.bk-site-form label { font-weight: 650; }

.bk-site-form :is(input, textarea) {
  display: block;
  box-sizing: border-box;
  inline-size: 100%;
  min-block-size: 2.75rem;
  padding: 0.5rem 0.75rem;
  margin-block-start: 0.25rem;
  border: 1px solid var(--bk-control-border);
  border-radius: 0.375rem;
  background: #fff;
  color: var(--bk-control-text);
  font: inherit;
  font-weight: 400;
}

.bk-site-form textarea {
  min-block-size: 8rem;
  resize: vertical;
}

.bk-site-form button,
.bk-site-consent button {
  min-block-size: 2.75rem;
  padding: 0.5rem 0.875rem;
  border: 1px solid var(--bk-control-accent);
  border-radius: 0.375rem;
  background: #fff;
  color: var(--bk-control-accent);
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}

.bk-site-form button {
  justify-self: start;
  background: var(--bk-control-accent);
  color: #fff;
}

.bk-site-form button:disabled,
.bk-site-consent button:disabled {
  cursor: default;
  opacity: 0.65;
}

.bk-site :focus-visible,
.bk-site-form :focus-visible,
.bk-site-consent :focus-visible {
  outline: 2px solid var(--bk-site-accent, #17543d);
  outline-offset: 3px;
}

.bk-site-form [role="status"] {
  min-block-size: 1.6em;
  margin-block: 0.75rem 0;
}

.bk-site-consent {
  box-sizing: border-box;
  inline-size: min(calc(100% - 2rem), 46rem);
  padding: clamp(1rem, 4vw, 1.5rem);
  margin: 1rem auto;
  border: 1px solid var(--bk-site-line, #c9d2cd);
  border-radius: 0.5rem;
  background: var(--bk-site-wash, #eef4f0);
  color: var(--bk-control-text);
  font: 1rem/1.6 system-ui, sans-serif;
  overflow-wrap: anywhere;
}

.bk-site-consent h2 { margin-block: 0 0.5rem; }
.bk-site-consent p { margin-block: 0 1rem; }

.bk-site-consent[data-open="true"] {
  position: fixed;
  z-index: 1;
  inset-inline: 0;
  inset-block-end: 0;
  max-block-size: calc(100dvh - 2rem);
  overflow: auto;
}

.bk-site-consent fieldset { gap: 0.25rem; }
.bk-site-consent legend { padding: 0; margin-block-end: 0.5rem; }

.bk-site-consent label {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-block-size: 2.75rem;
  cursor: pointer;
}

.bk-site-consent input {
  inline-size: 1.25rem;
  block-size: 1.25rem;
  margin: 0;
  accent-color: var(--bk-control-accent);
}

.bk-site-consent-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-block: 1rem 0;
}

.bk-site-consent [role="alert"] { margin-block: 0.75rem 0; }

@media (max-width: 32rem) {
  .bk-site-consent-actions { display: grid; }
}
`;
