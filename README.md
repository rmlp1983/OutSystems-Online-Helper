# OutSystems Online Helper

Ask any OutSystems question and get **documentation, videos, articles and Q&A** from across the web, in one search.

- **Quick answer:** a short summary built from web results, with the sources listed below it
- **Grouped results:** All · Docs · Videos · Articles · Q&A tabs, with counts
- **Light and dark mode:** light by default, with a manual switch that is remembered on your next visit
- **Shareable searches:** every search has its own URL (`/?q=…`), and the back and forward buttons work
- **Accessible:** keyboard-navigable tabs, skip link, visible focus, screen-reader announcements, reduced-motion support
- **Free to run:** uses free tiers only, and caching keeps API usage low

> An independent community tool, not affiliated with or endorsed by OutSystems.

## How it works

```
Browser (React)  ──►  /api/search?q=…  (Vercel Function: keys stay on the server)
                           │  parallel, 8s timeout each, partial failures tolerated
                           ├──► Tavily Search API      → docs, articles, forum threads + quick answer
                           ├──► YouTube Data API v3    → videos
                           └──► Stack Exchange API     → Stack Overflow questions tagged "outsystems"
```

| Source         | Free limit                                  | Key                            |
| -------------- | ------------------------------------------- | ------------------------------ |
| Tavily         | 1,000 credits/month (1 per search)          | Required, free, no credit card |
| YouTube        | 10,000 units/day (100 per search, ~100/day) | Required, free                 |
| Stack Exchange | 300 requests/day per IP (10,000 with a key) | Optional                       |

Each missing or failing source is reported in the response, and the UI shows the results from the sources that did answer.

**Quota protection.** Queries are normalised (trimmed, lower-cased) so equivalent questions share one cache entry. Complete responses are cached by Vercel's CDN for 24 hours (`s-maxage=86400`, `stale-while-revalidate` for 7 days), so a popular question costs one API call per day. There is also an in-memory cache, a per-IP burst limiter (30 requests a minute) and browser-side caching with TanStack Query.

## Tech stack

React 19 · TypeScript (strict) · Vite · TanStack Query · CSS Modules with design tokens · Vercel Functions · Vitest + Testing Library · oxlint · Prettier · GitHub Actions

## Project structure

```
api/search.ts            Vercel Function entry point (thin)
server/                  Server-only code: never bundled into the browser
  handler.ts             HTTP layer: validation, rate limit, cache headers, errors
  searchService.ts       Fan-out to providers, merge, de-duplicate, per-source status
  providers/             tavily.ts, youtube.ts, stackExchange.ts (fetch injected for tests)
  classify.ts            URL → docs | articles | qa | videos
  cache.ts, rateLimit.ts, validation.ts, text.ts, config.ts, errors.ts
shared/search.ts         API contract types shared by server and client
src/
  app/                   App shell and providers
  components/            Shared UI (Header, Footer, EmptyState, ErrorState, ExternalLink)
  features/search/       Search page, hooks, API client, result components
  features/theme/        ThemeProvider, useTheme, ThemeToggle
  styles/                tokens.css (both themes), global.css
public/theme-init.js     Applies the theme before first paint (no flash, CSP-friendly)
```

## Getting started

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env.local   # then paste your keys (optional: Stack Overflow works without any)
npm run dev                  # http://localhost:5173 (the API runs inside the Vite dev server)
```

### Getting the free API keys

1. **Tavily:** sign up at [app.tavily.com](https://app.tavily.com) and copy the API key from the dashboard.
2. **YouTube:** in [Google Cloud Console](https://console.cloud.google.com/), create a project, enable **YouTube Data API v3**, then go to **Credentials → Create credentials → API key**. Recommended: restrict the key to the YouTube Data API v3.
3. **Stack Exchange (optional):** register an app at [stackapps.com](https://stackapps.com/apps/oauth/register) and use its **Key**.

### Scripts

| Script           | What it does                                               |
| ---------------- | ---------------------------------------------------------- |
| `npm run dev`    | Dev server with hot reload and the `/api/search` endpoint  |
| `npm run build`  | Type-check and build to `dist/`                            |
| `npm run check`  | Format check, lint, type-check and tests (what CI runs)    |
| `npm test`       | Run the tests once (`npm run test:watch` to keep watching) |
| `npm run lint`   | oxlint                                                     |
| `npm run format` | Prettier                                                   |

## Deploy to Vercel

1. Sign in at [vercel.com](https://vercel.com) with GitHub.
2. **Add New… → Project → Import** this repository. Vercel detects Vite from `vercel.json`, so keep the defaults.
3. Under **Environment Variables**, add `TAVILY_API_KEY`, `YOUTUBE_API_KEY` and (optionally) `STACKEXCHANGE_KEY` for **Production** and **Preview**.
4. Click **Deploy**.

Every push to `main` deploys to production, and every pull request gets its own preview URL. If you change an environment variable later, redeploy so it takes effect.

`vercel.json` also sets security headers: a strict Content-Security-Policy (no inline scripts or styles, images only from this site and YouTube thumbnails), HSTS, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`. It also sets long-lived caching for hashed assets.

## License

MIT
