/**
 * Vite and Vitest configuration.
 *
 * Besides the React plugin, it adds a dev-only plugin that serves
 * `/api/search` from the Vite dev server, and configures the test runner
 * (jsdom by default; server tests opt into Node with a directive).
 * Type-checked by tsconfig.node.json (nodenext), hence the `.js` extension
 * on the type-only import of the server handler.
 */
import react from '@vitejs/plugin-react';
import type { IncomingMessage } from 'node:http';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import type * as HandlerModule from './server/handler.js';

/**
 * Converts a Node `IncomingMessage` (Connect middleware) into a Web `Request`
 * for the framework-agnostic handler. Only the method, URL and headers are
 * copied: the API is GET-only, so the body is never needed. Repeated headers
 * are joined with ", ", as HTTP allows.
 */
function toWebRequest(req: IncomingMessage): Request {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(', '));
  }
  // req.url is only the path and query; the origin is a placeholder.
  return new Request(new URL(req.url ?? '/', 'http://localhost'), {
    method: req.method,
    headers,
  });
}

/**
 * Serves /api/search from the Vite dev server with the same handler the Vercel
 * Function uses, so `npm run dev` works without the Vercel CLI.
 *
 * `apply: 'serve'` limits it to the dev server: `vite build` ignores it, and
 * `vite preview` doesn't serve the API.
 */
function apiDevServer(): Plugin {
  return {
    name: 'osh-api-dev-server',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/search')) return next();
        // Connect middleware can't be async, so run an async IIFE and report
        // failures through next(error).
        void (async () => {
          try {
            // ssrLoadModule compiles the TypeScript server code on demand and
            // picks up edits without restarting the dev server.
            const { handleSearchRequest } = (await server.ssrLoadModule(
              '/server/handler.ts',
            )) as typeof HandlerModule;
            const response = await handleSearchRequest(toWebRequest(req));
            // Copy the Web Response back onto the Node response.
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
  // Only these prefixes are loaded; Vite exposes to client code only VITE_*
  // variables, so the keys can't leak into the bundle. `??=` keeps any value
  // already set in the real environment.
  const serverEnv = loadEnv(mode, process.cwd(), ['TAVILY_', 'YOUTUBE_', 'STACKEXCHANGE_']);
  for (const [key, value] of Object.entries(serverEnv)) process.env[key] ??= value;

  return {
    plugins: [react(), apiDevServer()],
    test: {
      // jsdom by default for UI tests; server tests start with
      // `// @vitest-environment node`.
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['{src,server,shared,api}/**/*.test.{ts,tsx}'],
      // Undo vi.spyOn / vi.stubGlobal (e.g. the stubbed fetch) after each test.
      restoreMocks: true,
      unstubGlobals: true,
      // Keep CSS Module class names as written (e.g. "card"), so tests and
      // debugging see predictable names.
      css: { modules: { classNameStrategy: 'non-scoped' } },
    },
  };
});
