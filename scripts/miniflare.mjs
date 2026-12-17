import { Miniflare } from 'miniflare';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export async function localWorker({ storage, resource, owner, port, host, deviceKey, setupUrl }) {
  const entry = 'dist/server/index.js';
  return new Miniflare({
    host,
    port,
    resourcePersistencePath: resolve(storage),
    logRequests: false,
    enableDevRegistry: false,
    telemetry: { enabled: false },
    workers: [{
      config: {
        name: 'lwiki',
        compatibilityDate: '2025-11-25',
        manifest: {
          mainModule: entry,
          modulesRoot: process.cwd(),
          modules: { [entry]: { type: 'esm', contents: await readFile(entry, 'utf8') } },
        },
        env: {
          DB: { type: 'd1', id: resource },
          BUCKET: { type: 'r2', name: resource },
          ...(owner ? { LWIKI_DEV_OWNER: { type: 'text', value: owner } } : {}),
          ...(deviceKey ? { LWIKI_LOCAL_DEVICE_KEY: { type: 'text', value: deviceKey } } : {}),
          ...(setupUrl ? { LWIKI_LOCAL_SETUP_URL: { type: 'text', value: setupUrl } } : {}),
        },
      },
    }],
  });
}
