import { TruecallerError } from "./errors.js";

export interface HttpOptions {
  timeoutMs: number;
  retries: number;
  fetchFn: typeof fetch;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function request(url: string, init: RequestInit, options: HttpOptions): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= options.retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs);
    try {
      const response = await options.fetchFn(url, { ...init, signal: controller.signal });
      clearTimeout(timer);
      if (response.ok) return response;
      const body = await response.text().catch(() => "");
      const retryAfter = Number(response.headers.get("retry-after")) || undefined;
      const error = new TruecallerError(`Truecaller request failed with ${response.status}`, {
        status: response.status,
        retryAfter,
        body: body.slice(0, 500),
      });
      if ((response.status === 429 || response.status >= 500) && attempt < options.retries) {
        await sleep(Math.min((retryAfter || 2 ** attempt) * 1000, 30000));
        continue;
      }
      throw error;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (error instanceof TruecallerError) throw error;
      if (attempt < options.retries) await sleep(500 * 2 ** attempt);
    }
  }
  throw lastError instanceof Error ? lastError : new TruecallerError("Truecaller request failed");
}
