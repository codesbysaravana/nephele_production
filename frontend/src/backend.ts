/**
 * Backend selection with a simple circuit breaker.
 *
 * VITE_WS_PRIMARY_URL (optional) is the preferred backend, for example Lightsail.
 * VITE_WS_URL is the always-available backend, for example Render. Both are backend
 * origins (https://host), not /ws/voice. When the primary answers /health within the
 * timeout it is used. Otherwise the fallback is used, after waiting for it to wake up.
 * With no primary set, the fallback is the only backend.
 */
export const HEALTH_TIMEOUT_MS = 2000;
export const WAKE_TIMEOUT_MS = 60000;
const WAKE_THROTTLE_MS = 4 * 60 * 1000;

type Fetcher = typeof fetch;

export function healthUrl(base: string): string {
  const url = new URL(base.trim());
  url.protocol = url.protocol === "wss:" || url.protocol === "https:" ? "https:" : "http:";
  url.pathname = `${url.pathname.replace(/\/$/, "")}/health`;
  url.search = "";
  url.hash = "";
  return url.toString();
}

/** True when the backend answers /health with {"status":"ok"} before the timeout. */
export async function isUp(
  base: string,
  timeoutMs = HEALTH_TIMEOUT_MS,
  fetcher: Fetcher = fetch,
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(healthUrl(base), {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return false;
    const body = await response.json();
    return body?.status === "ok";
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export type Choice = { base: string | undefined; usingFallback: boolean };

/** Choose the backend origin for a call. Waits for the fallback to wake if needed. */
export async function chooseBackend(
  primary: string | undefined,
  fallback: string | undefined,
  fetcher: Fetcher = fetch,
): Promise<Choice> {
  const primaryBase = primary?.trim();
  const fallbackBase = fallback?.trim();
  if (primaryBase && (await isUp(primaryBase, HEALTH_TIMEOUT_MS, fetcher))) {
    return { base: primaryBase, usingFallback: false };
  }
  if (!fallbackBase) return { base: primaryBase, usingFallback: false };
  await isUp(fallbackBase, WAKE_TIMEOUT_MS, fetcher);
  return { base: fallbackBase, usingFallback: true };
}

/**
 * Quietly wake a sleeping fallback. Called on page load and on the first
 * scroll, click, touch or key press, at most once every few minutes.
 * Skipped when the primary is up.
 */
export function startWarmup(
  primary: string | undefined,
  fallback: string | undefined,
  page: Window = window,
  fetcher: Fetcher = fetch,
): () => void {
  const fallbackBase = fallback?.trim();
  if (!fallbackBase) return () => {};
  let primaryUp: Promise<boolean> | undefined = primary?.trim()
    ? isUp(primary, HEALTH_TIMEOUT_MS, fetcher)
    : Promise.resolve(false);
  let last = 0;
  const wake = async () => {
    const now = Date.now();
    if (now - last < WAKE_THROTTLE_MS) return;
    last = now;
    if (await primaryUp) return;
    void isUp(fallbackBase, WAKE_TIMEOUT_MS, fetcher);
  };
  const events = ["pointerdown", "scroll", "keydown", "touchstart"] as const;
  for (const name of events) page.addEventListener(name, wake, { passive: true });
  void wake();
  return () => {
    primaryUp = undefined;
    for (const name of events) page.removeEventListener(name, wake);
  };
}
