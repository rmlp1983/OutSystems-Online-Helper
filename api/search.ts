/**
 * Vercel Function entry point for `GET /api/search`.
 *
 * Deliberately thin: all logic lives in `server/handler.ts`, which works on
 * standard Web `Request`/`Response` objects so the same code also runs inside
 * the Vite dev server (see the dev API plugin in `vite.config.ts`).
 *
 * The import ends in `.js` although the source file is `.ts`: this folder is
 * compiled with `module: nodenext` (tsconfig.server.json), and the Vercel Node
 * ESM runtime cannot resolve extensionless relative imports.
 */
import { handleSearchRequest } from '../server/handler.js';

/**
 * Vercel Function: GET /api/search?q=<question>
 *
 * Vercel calls the export named after the HTTP method. The handler still
 * checks the method itself, because the dev server forwards every method.
 *
 * @param request Incoming Web API request.
 * @returns A JSON `SearchResponse`, or an `ApiError` with a 4xx/5xx status.
 */
export function GET(request: Request): Promise<Response> {
  return handleSearchRequest(request);
}
