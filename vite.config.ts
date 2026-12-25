import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  tanstackStart: { server: { entry: "server" } },
  vite: {
    plugins: [
      VitePWA({
        outDir: "dist/client",
        registerType: "autoUpdate",
        injectRegister: null,
        devOptions: { enabled: false },
        manifest: false,
        includeAssets: ["favicon.svg", "icon-192.png", "icon-512.png", "manifest.webmanifest"],
        workbox: {
          navigateFallback: null,
          globPatterns: ["**/*.{js,css,html,png,webp,svg,woff2,webmanifest}"],
          maximumFileSizeToCacheInBytes: 5000000,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                request.mode === "navigate" && !url.pathname.startsWith("/~oauth"),
              handler: "NetworkFirst",
              options: { networkTimeoutSeconds: 3 },
            },
            {
              urlPattern: ({ url }) =>
                url.origin === self.location.origin &&
                /\/(assets\/.*\.[\w-]+\.(js|css)|__l5e\/assets-v1\/)/.test(url.pathname),
              handler: "CacheFirst",
              options: { cacheName: "lamma-assets" },
            },
          ],
        },
      }),
    ],
  },
});
