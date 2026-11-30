/**
 * Server configuration read from environment variables.
 *
 * This is the only place that reads `process.env`, so API keys stay on the
 * server and never reach the browser bundle. Locally the values come from
 * `.env.local` (loaded by the dev API plugin in `vite.config.ts`); on Vercel
 * they come from the project's Environment Variables.
 */

/** Settings the search service and providers need. Missing keys disable a source. */
export interface ServerConfig {
  /** Tavily API key (`TAVILY_API_KEY`). Without it, web search reports `disabled`. */
  tavilyApiKey?: string;
  /** YouTube Data API v3 key (`YOUTUBE_API_KEY`). Without it, video search reports `disabled`. */
  youtubeApiKey?: string;
  /** Optional: Stack Exchange works without a key, with a lower daily quota. */
  stackExchangeKey?: string;
  /** Per-provider timeout in milliseconds. */
  providerTimeoutMs: number;
}

/** Reads an environment variable, treating unset or blank values as missing. */
function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/**
 * Builds the configuration from the current environment. Called on every
 * search (through the default dependencies of `searchAll`), so it always
 * reflects the current `process.env`.
 *
 * @returns Config with optional API keys and an 8-second provider timeout.
 */
export function getConfig(): ServerConfig {
  return {
    tavilyApiKey: readEnv('TAVILY_API_KEY'),
    youtubeApiKey: readEnv('YOUTUBE_API_KEY'),
    stackExchangeKey: readEnv('STACKEXCHANGE_KEY'),
    providerTimeoutMs: 8000,
  };
}
