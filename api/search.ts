import { handleSearchRequest } from '../server/handler.js';

/** Vercel Function: GET /api/search?q=<question> */
export function GET(request: Request): Promise<Response> {
  return handleSearchRequest(request);
}
