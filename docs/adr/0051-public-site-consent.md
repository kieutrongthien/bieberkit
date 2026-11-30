<!--
  BieberKit

  @file        docs/adr/0051-public-site-consent.md
  @description Defines how the public site records and applies optional script consent.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# 0051. Public site consent

- Status: Proposed
- Date: 2026-11-30
- Deciders: Bieber Kieu
- Requirements: SITE-13, SITE-16, SITE-18, PDP-02

## Context

The public site needs the visitor's optional script choices. Shared page HTML and the cache key must remain independent of the visitor. Consent is recorded in the privacy plugin with its purpose, time and source, and may be withdrawn.

## Options

| Option                                                                      | Benefit                                                                                                                                   | Cost                                                                                  |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A. A browser component and a same-origin API                                | Shared HTML never reads the anonymous identifier. Sites with optional scripts use Start's client and load only approved optional scripts. | The browser makes one private API read when the banner is configured.                 |
| B. Render the banner and script tags based on the visitor cookie during SSR | The banner and approved scripts arrive in the HTML.                                                                                       | Cookie-dependent output requires the private cache policy and reduces shared caching. |

## Decision

Use the generated site browser component. Configuring optional scripts enables Start’s client for the banner. A site configures the analytics and marketing script sources it actually uses. With no optional scripts the stock HTML ships no banner JavaScript. A configured site renders controls for each purpose, with denial by default. API failure keeps optional scripts off. A visitor can reopen the preferences. A withdrawal reloads the current page after the API confirms it, which stops previously loaded scripts for the withdrawn purpose.

The framework-owned privacy plugin stores each decision's independent analytics and marketing values, its source and time. A random, HttpOnly same-origin cookie identifies the visitor. Only its digest is stored. Consent endpoints return private, non-cacheable responses. This plugin slice uses the existing core, data and HTTP packages.

## Evidence

The generated site already differentiates document-only pages and interactive code under ADR 0049. The API tests and Chromium probes verify persisted grants and withdrawal, as well as the network requests for the configured scripts.

## Consequences

The site does not need a browser analytics provider or database credentials. The project owns the script list and its content security policy. The rest of PDP-01 and PDP-03 to PDP-06 remain in M2.4.

## Spec changes

SITE-16 and PDP-02 already define the behavior and storage owner.

## Follow-ups

M2.4 covers the remaining privacy features and retention policy.
