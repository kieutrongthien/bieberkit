/**
 * cms
 *
 * @file        apps/site/src/server.ts
 * @description Streams localized content without sending the Start client to the browser.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { createSsrStreamResponse, defineHandlerCallback, getSsrStatus } from '@tanstack/react-router/ssr/server';
import { createServerEntry, createStartHandler, defaultStreamHandler, StartServer } from '@tanstack/react-start/server';
import { renderFailedDocument } from './maintenance.server.tsx';
import { consentEnabled } from './optional-scripts.ts';
import { withSiteCache } from './site-cache.server.ts';

const render = defineHandlerCallback(async (context) => {
  const { router, request, responseHeaders } = context;
  const matches = router.state.matches;
  const leaf = matches.at(-1);
  if (consentEnabled || leaf?.staticData.documentOnly !== true) return defaultStreamHandler(context);

  const manifest = router.ssr?.manifest;
  if (manifest !== undefined) {
    // Keep CSS for the matched routes without modifying the shared asset manifest.
    const routes = Object.fromEntries(matches.map(({ routeId }) => [
      routeId, { ...manifest.routes[routeId], preloads: [] },
    ]));
    router.ssr = { manifest: { ...manifest, routes } };
  }

  let failure: { cause: unknown } | undefined;
  const body = await renderToReadableStream(createElement(StartServer, { router }), {
    signal: request.signal,
    nonce: router.options.ssr?.nonce,
    onError: (cause) => { failure = { cause }; },
  });
  const data: unknown = leaf.loaderData;
  const hasSections = typeof data === 'object' && data !== null && 'sections' in data && data.sections !== undefined;
  // Static pages can finish before writing the response. An article sends the shell while its sections load.
  if (!hasSections) await body.allReady;
  if (failure !== undefined) {
    await body.cancel();
    throw failure.cause;
  }
  const reader = body.getReader();
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const chunk = await reader.read();
        if (!chunk.done) {
          controller.enqueue(chunk.value);
          return;
        }
        router.serverSsr?.setRenderFinished();
        controller.close();
      } catch (error) {
        controller.error(error);
      }
      router.serverSsr?.cleanup();
    },
    cancel(reason: unknown) {
      router.serverSsr?.cleanup();
      return reader.cancel(reason);
    },
  });
  return createSsrStreamResponse(router, new Response(stream, {
    headers: responseHeaders,
    status: getSsrStatus(router),
  }));
});

const fetch = createStartHandler(async (context) => {
  try {
    return await render(context);
  } catch (error) {
    const { request, responseHeaders } = context;
    request.signal.throwIfAborted();
    console.error('Error rendering site document:', error);
    return renderFailedDocument(request, responseHeaders);
  }
});

export default createServerEntry({
  fetch: (request, options) => withSiteCache(request, () => fetch(request, options)),
});
