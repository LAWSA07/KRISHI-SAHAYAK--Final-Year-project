import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            manifest: {
                name: "Krishi Sahayak",
                short_name: "Krishi",
                description: "AI for Indian Farmers — crop recommendation, disease detection, smart advisory",
                theme_color: "#065f46",
                background_color: "#0f172a",
                display: "standalone",
                orientation: "portrait",
                scope: "/",
                start_url: "/",
                icons: [
                    { src: "/favicon.svg", type: "image/svg+xml", sizes: "any", purpose: "any maskable" },
                ],
                categories: ["agriculture", "productivity"],
                lang: "en",
                dir: "ltr",
            },
            workbox: {
                globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
                runtimeCaching: [
                    {
                        urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
                        handler: "CacheFirst",
                        options: {
                            cacheName: "google-fonts",
                            expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
                            cacheableResponse: { statuses: [0, 200] },
                        },
                    },
                    {
                        urlPattern: /\/api\/.*/i,
                        handler: "NetworkFirst",
                        options: {
                            cacheName: "api-cache",
                            networkTimeoutSeconds: 10,
                            expiration: { maxEntries: 50, maxAgeSeconds: 60 * 5 },
                            cacheableResponse: { statuses: [0, 200] },
                        },
                    },
                ],
            },
            devOptions: { enabled: true },
        }),
    ],
    server: {
        port: 5173,
        proxy: {
            "/api": { target: "http://127.0.0.1:8000", changeOrigin: true },
        },
    },
});
