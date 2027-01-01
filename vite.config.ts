import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/HostelEnglishPWA/", // Necesario para despliegue en GitHub Pages
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script",
      devOptions: {
        enabled: true,
      },
      includeAssets: [
        "favicon.ico",
        "icons/apple-touch-icon.png",
        "icons/pwa-192x192.png",
        "icons/pwa-512x512.png",
      ],
      manifest: {
        id: "/HostelEnglishPWA/",
        name: "HostelEnglish PWA",
        short_name: "HostelEnglish",
        description: "Aplicación para aprender inglés para hostelería",
        theme_color: "#2c3e50",
        background_color: "#2c3e50",
        display: "standalone",
        orientation: "portrait",
        scope: "/HostelEnglishPWA/",
        start_url: "/HostelEnglishPWA/",
        shortcuts: [
          {
            name: "Roleplay Rápido",
            short_name: "Roleplay",
            description: "Practica una conversación de hostelería al instante",
            url: "/HostelEnglishPWA/#/roleplay",
            icons: [{ src: "icons/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
          },
          {
            name: "Repasos de hoy",
            short_name: "Repaso",
            description: "Repasa las frases que tocan hoy",
            url: "/HostelEnglishPWA/#/flashcards?repaso=hoy",
            icons: [{ src: "icons/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
          },
          {
            name: "Reto de Hoy",
            short_name: "Reto",
            description: "Completa el reto diario de cortesía",
            url: "/HostelEnglishPWA/#/roleplay?reto=cortesia",
            icons: [{ src: "icons/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
          },
        ],
        icons: [
          {
            src: "icons/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "icons/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            // Con margen: Android recorta los bordes.
            src: "icons/maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,mjs,css,html,ico,png,svg,json,webmanifest}"],
        runtimeCaching: [
          {
            urlPattern: /\/data\/.*\.json$/,
            handler: "NetworkFirst",
            options: {
              cacheName: "hostel-json-data",
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 7 * 24 * 60 * 60,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\.(?:mp3|webm|opus)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "hostel-audio",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\.(?:png|svg|ico|jpg|jpeg|webp)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "hostel-images",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 1000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    port: 5173,
    headers: {
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cross-Origin-Opener-Policy": "same-origin",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "same-origin",
      "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()",
    },
  },
});
