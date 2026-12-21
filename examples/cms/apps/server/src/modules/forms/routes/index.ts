/**
 * cms
 *
 * @file        apps/server/src/modules/forms/routes/index.ts
 * @description Registers the endpoint that accepts submissions from the site.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { defineRoute } from '@bieberkit/http';
import type { RouteDef } from '@bieberkit/http';
import { FORM_KINDS } from '../entities/submission.ts';
import { submitForm } from '../services/submit.ts';

export const routes: readonly RouteDef[] = [defineRoute({
  method: 'POST',
  url: '/api/v1/site/forms/:kind',
  public: true,
  schema: {
    params: { type: 'object', properties: { kind: { type: 'string', enum: FORM_KINDS } }, required: ['kind'] },
    body: {
      type: 'object',
      additionalProperties: false,
      properties: {
        email: { type: 'string', format: 'email', maxLength: 254 },
        name: { type: 'string', maxLength: 120 },
        message: { type: 'string', maxLength: 4000 },
        website: { type: 'string', maxLength: 2048 },
      },
    },
    response: { 202: {
      type: 'object', properties: { accepted: { type: 'boolean' } }, required: ['accepted'],
    } },
  },
  handler: async (ctx) => {
    await submitForm(ctx.services.database, ctx.params['kind'], ctx.ip, ctx.body);
    ctx.status(202);
    ctx.header('cache-control', 'no-store');
    return { accepted: true };
  },
})];
