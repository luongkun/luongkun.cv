import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  accountId: '58f5f8cdcc2c2789fa74b097db9d17f8',
  worker: {
    name: 'luongkun-cv',
    compatibilityDate: '2026-12-17',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './worker/index.ts',
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
    env: {
      STATS_KV: bindings.kv({ id: '95fe88bdf6bb4e5dae8a08f6b721b267' }),
      CONTACT_EMAIL: bindings.sendEmail({
        destinationAddress: 'lucifermeta0210@gmail.com',
      }),
    },
    domains: ['luongkun.cv', 'www.luongkun.cv'],
    workersDev: true,
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        invocationLogs: true,
      },
      traces: {
        enabled: true,
      },
    },
  },
});
