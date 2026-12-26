/** fetch for admin pages: when the login has ended, it opens the login page instead of showing an error. */
export async function adminFetch(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (res.status !== 401) return res;
  window.location.href = '/admin/login';
  return new Promise(() => {}); // The page is leaving: keep showing "Loading" until then
}
