import { defineConfig } from 'cf/config';

export default defineConfig({
  accountId: '58f5f8cdcc2c2789fa74b097db9d17f8',
  worker: {
    name: 'luongkun-cv',
    compatibilityDate: '2026-12-16',
    assets: {
      notFoundHandling: 'single-page-application',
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
