/**
 * BieberKit
 *
 * @file        packages/auth/src/link-token.dialects.test.ts
 * @description Tests of the stored identifier of a reset or invitation link: no token in the table, and the links of before still work (AUTH-06, USR-10).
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

import { expect, it } from 'vitest';
import { storedResetIdentifier } from './link-token.ts';
import { createRole, assignRole } from './role-service.ts';
import { authServer, PASSWORD } from './testing/auth-server.ts';
import { describeDialects } from './testing/dialects.ts';
import { createUserService } from './user-service.ts';

const DAY = 86_400_000;

async function world(open: Parameters<typeof authServer>[0]) {
  const app = await authServer(open);
  const adminRole = await createRole(app.db, { name: 'admin', permissions: ['users.manage'], system: true });
  const admin = await app.login('admin@example.test');
  await assignRole(app.db, { userId: admin.id, roleId: adminRole });
  const users = createUserService({ db: app.db, auth: app.auth });
  return { app, users, admin };
}

/** Every identifier of the table, as the database holds it. */
const identifiers = async (app: Awaited<ReturnType<typeof authServer>>): Promise<string[]> =>
  (await app.rows('select identifier from bk_auth_verifications')).map((row) => String(row['identifier']));

describeDialects('AUTH-06 the stored identifier of a link', ({ open }) => {
  it('AUTH-06 an invitation is stored under the hash of its token, and the table holds no token', async () => {
    const { app, users, admin } = await world(open);
    await users.create({ name: 'Max', email: 'max@example.test', invite: true, actorId: admin.id });
    const token = app.mails.find((mail) => mail.kind === 'invite')?.token ?? '';
    expect(token).not.toBe('');
    const all = await identifiers(app);
    expect(all).toContain(storedResetIdentifier(token));
    expect(all.some((identifier) => identifier.includes(token))).toBe(false);
  });

  it('AUTH-06 a reset that the person asks for is stored under the hash too, and it still sets the password, once', async () => {
    const app = await authServer(open);
    await app.signUp('an@example.vn');
    await app.api('POST', '/request-password-reset', {
      payload: { email: 'an@example.vn', redirectTo: 'https://app.test/reset' },
    });
    const token = app.mails.find((mail) => mail.kind === 'reset')?.token ?? '';
    expect(token).not.toBe('');
    const all = await identifiers(app);
    expect(all).toContain(storedResetIdentifier(token));
    expect(all.some((identifier) => identifier.includes(token))).toBe(false);
    const payload = { token, newPassword: 'a brand new password' };
    expect((await app.api('POST', '/reset-password', { payload })).status).toBe(200);
    // A used link is consumed: the second use finds nothing.
    expect((await app.api('POST', '/reset-password', { payload })).status).toBe(400);
    expect(await identifiers(app)).not.toContain(storedResetIdentifier(token));
  });

  it('AUTH-06 resending an invitation takes the old link back, and removing the user takes every link of the user', async () => {
    const { app, users, admin } = await world(open);
    const made = await users.create({ name: 'Ned', email: 'ned@example.test', invite: true, actorId: admin.id });
    await users.resendInvite({ userId: made.id, actorId: admin.id });
    const [first, second] = app.mails.filter((mail) => mail.kind === 'invite').map((mail) => mail.token);
    const left = await identifiers(app);
    expect(left).not.toContain(storedResetIdentifier(first ?? ''));
    expect(left).toContain(storedResetIdentifier(second ?? ''));
    await users.remove({ userId: made.id, actorId: admin.id });
    expect(await identifiers(app)).not.toContain(storedResetIdentifier(second ?? ''));
  });

  it('AUTH-06 a link that was made before the upgrade, stored as plain text, still works once, and the user service still takes it back', async () => {
    const { app, users, admin } = await world(open);
    const made = await users.create({ name: 'Old', email: 'old@example.test', invite: true, actorId: admin.id });
    await users.resendInvite({ userId: made.id, actorId: admin.id });
    // The way Better Auth wrote it before: through its own adapter, which takes the identifier as it is.
    const legacy = async (id: string, token: string): Promise<void> => {
      const { adapter } = await app.auth.$context;
      await adapter.create({
        model: 'verification',
        data: {
          identifier: `reset-password:${token}`,
          value: id,
          expiresAt: new Date(Date.now() + DAY),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });
    };
    await legacy(made.id, 'legacytoken1');
    const set = await app.api('POST', '/reset-password', { payload: { token: 'legacytoken1', newPassword: PASSWORD } });
    expect(set.status).toBe(200);
    expect(await identifiers(app)).not.toContain('reset-password:legacytoken1');
    // One more, never used: revoking by the user takes it too.
    await legacy(made.id, 'legacytoken2');
    await users.remove({ userId: made.id, actorId: admin.id });
    expect(await identifiers(app)).not.toContain('reset-password:legacytoken2');
  });
});
