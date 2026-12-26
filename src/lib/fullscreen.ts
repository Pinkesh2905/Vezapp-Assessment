/**
 * Asks for full-screen mode. Resolves to false when the browser refuses or gives no answer within
 * 3 seconds, so the candidate is never stuck waiting. Must be called from a click.
 */
export async function enterFullscreen(): Promise<boolean> {
  const el = document.documentElement as any;
  const request = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (!request) return false;
  try {
    return await Promise.race([
      Promise.resolve(request.call(el)).then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000)),
    ]);
  } catch {
    return false;
  }
}
