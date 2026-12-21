/**
 * blank
 *
 * @file        deploy/image.mjs
 * @description Makes the folder of the image runnable: the config and the migrations see the packages of the server, and the plugins of the project run from their build.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

// Usage: node deploy/image.mjs <the folder of the image>, after pnpm deploy. The Dockerfile runs it.
import { existsSync, readdirSync, readFileSync, renameSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const out = resolve(process.argv[2] ?? '');
const modules = 'apps/server/node_modules';

// The config and the migrations lie at the root of the image, and what they import is installed beside the server.
symlinkSync(modules, join(out, 'node_modules'));

// A plugin of the project exports its source, and Node.js runs no TypeScript from node_modules: here it exports its build, as the
// published package does.
for (const folder of existsSync('plugins') ? readdirSync('plugins') : []) {
  const source = join('plugins', folder, 'package.json');
  if (!existsSync(source)) continue;
  const { name } = JSON.parse(readFileSync(source, 'utf8'));
  const installed = join(out, modules, name, 'package.json');
  if (!existsSync(installed)) continue;
  const manifest = JSON.parse(readFileSync(installed, 'utf8'));
  const published = manifest.publishConfig?.exports;
  if (published === undefined) continue;
  if (!existsSync(join(dirname(installed), 'dist')))
    throw new Error(`${name} is not built. Run its build script before pnpm deploy.`);
  // A new file in the place of the old one, which pnpm may have linked to the source.
  writeFileSync(`${installed}.new`, JSON.stringify({ ...manifest, exports: published }, null, 2));
  renameSync(`${installed}.new`, installed);
}
