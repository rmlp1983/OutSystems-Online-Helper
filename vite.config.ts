import react from '@vitejs/plugin-react';
import type { IncomingMessage } from 'node:http';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import type * as HandlerModule from './server/handler.js';

function toWebRequest(req: IncomingMessage): Request {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(', '));
  }
  return new Request(new URL(req.url ?? '/', 'http://localhost'), {
    method: req.method,
    headers,
  });
}

/**
 * Serves /api/search from the Vite dev server with the same handler the Vercel
 * Function uses, so `npm run dev` works without the Vercel CLI.
 */
function apiDevServer(): Plugin {
  return {
    name: 'osh-api-dev-server',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/search')) return next();
        void (async () => {
          try {
            const { handleSearchRequest } = (await server.ssrLoadModule(
              '/server/handler.ts',
            )) as typeof HandlerModule;
            const response = await handleSearchRequest(toWebRequest(req));
            res.statusCode = response.status;
            response.headers.forEach((value, key) => res.setHeader(key, value));
            res.end(await response.text());
          } catch (error) {
            next(error);
          }
        })();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Make API keys from .env.local available to the dev API (never to the client bundle).
  const serverEnv = loadEnv(mode, process.cwd(), ['TAVILY_', 'YOUTUBE_', 'STACKEXCHANGE_']);
  for (const [key, value] of Object.entries(serverEnv)) process.env[key] ??= value;

  return {
    plugins: [react(), apiDevServer()],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['{src,server,shared,api}/**/*.test.{ts,tsx}'],
      restoreMocks: true,
      unstubGlobals: true,
      css: { modules: { classNameStrategy: 'non-scoped' } },
    },
  };
});
