export type ApiCallFn = <T = Record<string, unknown>>(
  url: string,
  method?: 'POST' | 'PATCH' | 'DELETE',
  body?: unknown,
  successMsg?: string
) => Promise<{ ok: boolean; data?: T; error?: string }>;
