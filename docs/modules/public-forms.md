<!--
  BieberKit

  @file        docs/modules/public-forms.md
  @description Defines public submissions in a generated BieberKit site.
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

# Public forms

- Requirement: SITE-15
- Status: Implemented

A project created with `--site` owns an application module for contact, newsletter and lead capture forms. Its locale-prefixed site forms submit through the same-origin generated client. The API accepts JSON at `POST /api/v1/site/forms/:kind`. Contact asks for a name, email and message. Lead capture asks for a name and email. Newsletter asks for email.

The API reads the resolved visitor IP from the HTTP pipeline. Each form allows five requests in ten minutes per IP across replicas, using the existing database-backed counters. The hidden `website` field is a honeypot. A nonempty value receives the normal acceptance response and creates no submission. Each form validates its own fields and the service stores accepted submissions in a transaction.

Authorized staff can list and read submissions through the generated admin. The public route never returns the submitted data. The entity declares personal fields for the PII inventory and audit redaction. There is no marketing script or subscription delivery in this module.

Staff permissions apply to the project-wide inbox. An existing production project that adopts the module creates and applies a migration for the submission table.
