export async function setupOffline(onReady: () => void, imageUrl: string, extraImages: readonly string[] = []) {
  if (!("serviceWorker" in navigator)) return;
  const host = location.hostname.toLowerCase();
  const preview =
    (/\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host) &&
      /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(host.split(".")[0] ?? "")) ||
    /^project--.+-dev\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host) ||
    ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(
      (d) => host === d || host.endsWith("." + d),
    );
  if (
    !import.meta.env.PROD ||
    window.self !== window.top ||
    preview ||
    new URLSearchParams(location.search).get("sw") === "off"
  ) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((r) =>
          [r.active, r.waiting, r.installing].some(
            (w) => w && new URL(w.scriptURL).pathname === "/sw.js",
          ),
        )
        .map((r) => r.unregister()),
    );
    return;
  }
  try {
    await navigator.serviceWorker.register("/sw.js");
    const registration = await navigator.serviceWorker.ready;
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    if (!(await cache.match(location.pathname))) await cache.add(location.pathname);
    const media = await caches.open("lamma-assets");
    await Promise.all([imageUrl, ...extraImages].map(async (url) => {
      if (!(await media.match(url))) await media.add(url);
    }));
    onReady();
  } catch {
    /* Online play remains available if the browser disallows caching. */
  }
}
