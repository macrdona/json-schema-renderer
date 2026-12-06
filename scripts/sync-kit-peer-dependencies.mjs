import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const CORE_PACKAGE_PATH = resolve(SRC_DIR, 'json-schema-renderer-core', 'package.json');
const KIT_PACKAGE_PATH = resolve(SRC_DIR, 'json-schema-renderer-kit', 'package.json');
const CORE_PACKAGE_NAME = '@macrdona/json-schema-renderer-core';
const LOG_PREFIX = '[sync-kit-peer-dependencies]';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

const core = readJson(CORE_PACKAGE_PATH);
const kit = readJson(KIT_PACKAGE_PATH);

if (core.name !== CORE_PACKAGE_NAME) {
  throw new Error(`${LOG_PREFIX} Expected ${CORE_PACKAGE_PATH} to be ${CORE_PACKAGE_NAME}.`);
}

if (!kit.peerDependencies || !(CORE_PACKAGE_NAME in kit.peerDependencies)) {
  throw new Error(`${LOG_PREFIX} Kit has no ${CORE_PACKAGE_NAME} peer dependency to sync.`);
}

const expectedRange = `^${core.version}`;
const currentRange = kit.peerDependencies[CORE_PACKAGE_NAME];

if (currentRange === expectedRange) {
  console.log(`${LOG_PREFIX} Kit peer range already ${expectedRange}.`);
} else {
  kit.peerDependencies[CORE_PACKAGE_NAME] = expectedRange;
  writeFileSync(KIT_PACKAGE_PATH, `${JSON.stringify(kit, null, 2)}\n`);
  console.log(`${LOG_PREFIX} Kit peer range updated: ${currentRange} -> ${expectedRange}.`);
}
