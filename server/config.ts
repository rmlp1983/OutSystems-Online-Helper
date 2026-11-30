export interface ServerConfig {
  tavilyApiKey?: string;
  youtubeApiKey?: string;
  /** Optional: Stack Exchange works without a key, with a lower daily quota. */
  stackExchangeKey?: string;
  /** Per-provider timeout in milliseconds. */
  providerTimeoutMs: number;
}

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function getConfig(): ServerConfig {
  return {
    tavilyApiKey: readEnv('TAVILY_API_KEY'),
    youtubeApiKey: readEnv('YOUTUBE_API_KEY'),
    stackExchangeKey: readEnv('STACKEXCHANGE_KEY'),
    providerTimeoutMs: 8000,
  };
}
