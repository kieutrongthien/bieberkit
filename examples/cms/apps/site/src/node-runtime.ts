/**
 * cms
 *
 * @file        apps/site/src/node-runtime.ts
 * @description Runs the built site and drains connections after making the health probe unready.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { setTimeout as delay } from 'node:timers/promises';
import { loadSiteServerEnv } from '@bieberkit/core';
import { useNitroApp, useNitroHooks } from 'nitro/app';
import { serve } from 'srvx/node';

const env = loadSiteServerEnv();
const app = useNitroApp();
let draining = false;
const server = serve({
  gracefulShutdown: false,
  port: env.NITRO_PORT,
  ...(env.NITRO_HOST === undefined ? {} : { hostname: env.NITRO_HOST }),
  ...(env.NITRO_UNIX_SOCKET === undefined ? {} : { node: { path: env.NITRO_UNIX_SOCKET } }),
  ...(env.NITRO_SSL_CERT && env.NITRO_SSL_KEY
    ? { tls: { cert: env.NITRO_SSL_CERT, key: env.NITRO_SSL_KEY } }
    : {}),
  fetch(request) {
    if (draining && new URL(request.url).pathname === '/health') {
      const headers = { 'cache-control': 'no-store' };
      if (request.method === 'GET') return Response.json({ status: 'draining' }, { status: 503, headers });
      if (request.method === 'HEAD') return new Response(null, { status: 503, headers });
    }
    return app.fetch(request);
  },
});

async function shutdown(): Promise<void> {
  if (draining) return;
  draining = true;
  await delay(5_000);
  const deadline = new AbortController();
  const listener = server.node?.server;
  // Requests that finish after close() can leave newly idle keep-alive sockets behind.
  const sweep = listener !== undefined && 'closeIdleConnections' in listener
    ? setInterval(() => listener.closeIdleConnections(), 50).unref()
    : undefined;
  let finished = false;
  try {
    const close = server.close().then(() => useNitroHooks().callHook('close'));
    finished = await Promise.race([
      close.then(() => true),
      delay(env.SERVER_SHUTDOWN_TIMEOUT * 1000, false, { signal: deadline.signal }),
    ]);
    if (!finished) console.error('Public site shutdown timed out.');
  } catch (error) {
    console.error('Public site shutdown failed.', error);
  } finally {
    clearInterval(sweep);
    deadline.abort();
  }
  process.exit(finished ? 0 : 1);
}

process.on('SIGTERM', () => void shutdown());
process.on('SIGINT', () => void shutdown());
await server.ready();
